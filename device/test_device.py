"""Offline integration and failure tests. Never instantiates a physical serial port."""
import json
from pathlib import Path
import sys
import tempfile
import unittest
from unittest.mock import Mock, patch

sys.path.insert(0, str(Path(__file__).resolve().parent))
from transaction import (Archive, FIRMWARE, NAME, SIZE, SLOTS, assess_boot, assess_probe, read_build,
                         rollback, run, select, sha, source_sha256, stage, stock)
from board_link import Link, port_ok
from rehearsal import boot_lines, mock_flash, mock_image, probe_line
import k151


class MemoryBoard:
    def __init__(self, index=0):
        self.board = bytes(range(6))
        self.data = mock_flash(index)
        self.original = stock(self.data)
        self.app = mock_image(False)
        self.boot = boot_lines(self.original)
        self.reply = probe_line(self.original, self.app, self.board)
        self.mode = "running"
        self.writes = []
        self.fault = None
        self.enters = 0

    def enter(self, manual=False):
        self.enters += 1
        self.mode = "rom"
        if self.fault == "swap" and self.enters > 1:
            return bytes(range(1, 7))
        return self.board

    def read(self, start, length):
        return self.data[start:start + length]

    def snapshot(self):
        select(self.data)
        return self.data

    def match(self, board, data):
        if board != self.board or data != self.data:
            raise ValueError("Simulated mid-transaction change")

    def write(self, start, data):
        if self.mode != "rom":
            raise AssertionError("Wrong write mode")
        self.writes.append((start, len(data)))
        if self.fault == "lost-power":
            self.data = self.data[:start] + data[:4096] + b"\xff" * 4096 + self.data[start + 8192:]
            raise OSError("Simulated loss of power")
        self.data = self.data[:start] + data + self.data[start + len(data):]
        if self.fault == "unrelated":
            self.flip(SIZE - 1)

    def flip(self, offset):
        data = bytearray(self.data)
        data[offset] ^= 1
        self.data = bytes(data)

    def probe(self):
        return self.reply

    def reset(self):
        self.mode = "running"

    def stock_log(self):
        return self.boot


class Transactions(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name) / "private"
        self.b = MemoryBoard()
        self.events = []
        self.confirm = Mock()

    def execute(self, action, key=None):
        app = self.b.app if action == "install" else None
        return run(self.b, self.root, action, self.confirm, lambda msg, item: self.events.append(item),
                   app=app, backup_id=key)

    def test_both_slots_and_restore_exact(self):
        for index in (0, 1):
            self.b = MemoryBoard(index)
            before = self.b.data
            key = self.execute("install")
            archive = Archive(self.root, key)
            self.assertEqual(archive.audit()[1:3], ("installed", before))
            self.assertEqual(self.execute("restore", key), key)
            self.assertEqual(self.b.data, before)
            self.assertEqual(self.b.writes, [(SLOTS[index], 32768)] * 2)
            self.assertEqual(archive.audit()[1], "restored")
            with self.assertRaises(ValueError):
                self.execute("restore", key)

    def test_standalone_backup_is_not_an_update(self):
        key = self.execute("backup")
        self.assertEqual(Archive(self.root, key).audit()[2], self.b.data)
        self.assertEqual(self.b.writes, [])
        self.confirm.assert_not_called()
        for action in ("restore", "recover"):
            with self.assertRaises(ValueError):
                self.execute(action, key)

    def test_local_history_and_record_integrity(self):
        key = self.execute("install")
        archive = Archive(self.root, key)
        state = archive.folder / "state.json"
        with patch.object(k151, "tell") as output:
            k151.history(self.root)
            self.assertEqual(output.call_args.args[1:], (key, "installed"))
            state.write_bytes(state.read_bytes().replace(b'"installed"', b'"installing"'))
            k151.history(self.root)
            self.assertEqual(output.call_args.args[1:], (key, "incomplete or changed"))
        with self.assertRaises(ValueError):
            self.execute("recover", key)
        self.assertEqual(len(self.b.writes), 1)

    def test_matching_build_receipt_and_changed_inputs(self):
        lock = json.loads((FIRMWARE / "dependencies.json").read_bytes())
        app = self.b.app
        receipt = dict(name=NAME + ".bin", size=len(app), sha256=sha(app), image_sha256=app[-32:].hex(),
                       source_sha256=source_sha256(), fqbn=lock["fqbn"], cli=lock["arduino_cli"],
                       core=lock["core"]["version"], sdk=lock["core"]["idf"],
                       libraries={k: v["version"] for k, v in lock["libraries"].items()})
        folder = self.root.parent
        (folder / (NAME + ".bin")).write_bytes(app)
        meta = folder / (NAME + ".json")
        meta.write_text(json.dumps(receipt))
        self.assertEqual(read_build(folder), app)
        for field in receipt:
            meta.write_text(json.dumps({**receipt, field: None}))
            with self.assertRaises(ValueError):
                read_build(folder)

    def test_unmatched_candidate_stops_before_any_port_access(self):
        with patch.object(k151, "read_build", return_value=self.b.app), patch.object(k151, "tell"), \
                patch("board_link.connect", side_effect=AssertionError("USB must stay closed")):
            with self.assertRaisesRegex(ValueError, "Different build"):
                k151.main(["install", "--port", "dummy", "--build", "synthetic"])

    def test_check_with_unpinned_build_cannot_pass_release_gate(self):
        with patch.object(k151, "read_build", return_value=self.b.app), patch.object(k151, "tell"), \
                patch("rehearsal.rehearse") as offline, \
                patch("board_link.connect", side_effect=AssertionError("USB must stay closed")):
            with self.assertRaisesRegex(ValueError, "Different build"):
                k151.main(["check", "--build", "synthetic"])
            offline.assert_called_once_with(self.b.app)

    def test_check_with_pinned_build_passes_without_usb(self):
        with patch.object(k151, "read_build", return_value=self.b.app), patch.object(k151, "tell"), \
                patch.object(k151, "INSTALL_SHA256", sha(self.b.app)), \
                patch("board_link.connect", side_effect=AssertionError("USB must stay closed")):
            k151.main(["check", "--build", "synthetic"])

    def test_no_interactive_terminal_no_device(self):
        with patch.object(sys.stdin, "isatty", return_value=False), \
                patch("board_link.connect", side_effect=AssertionError("USB must stay closed")):
            with self.assertRaises(ValueError):
                k151.main(["backup", "--port", "dummy"])

    def test_preflight_rejects_unsupported_version(self):
        data = bytearray(self.b.data)
        start = self.b.original.start
        app = mock_image(True, version=b"9.9.9")
        data[start:start + len(app)] = app
        self.b.data = bytes(data)
        with self.assertRaises(ValueError):
            self.execute("install")
        self.assertEqual(self.b.writes, [])

    def test_keep_updated_nvs_and_crash_logs(self):
        before = self.b.data
        key = self.execute("install")
        self.b.flip(0x9020)
        self.b.flip(0xE00034)
        self.execute("restore", key)
        self.b.flip(0x9020)
        self.b.flip(0xE00034)
        self.assertEqual(before, self.b.data)

    def test_bad_selection_or_layout(self):
        for addr in (0x8000, 0xD000, 0xD018, 0xD01C):
            self.b.flip(addr)
            with self.assertRaises(ValueError):
                self.execute("install")
            self.b.flip(addr)
        self.assertEqual(self.b.writes, [])

    def test_missing_or_contradictory_boot_proof(self):
        old = self.b.original
        msg = self.b.boot
        for fault in (b"", msg * 2, msg + b"Guru Meditation", msg.replace(b"ota_0", b"ota_1"),
                      msg.replace(b"0x20000", b"0x510000"), msg.replace(b"1.6.0", b"1.7.0"),
                      msg.replace(old.elf[:16].encode(), b"fafafafa"), msg.replace(b"state=2", b"state=1")):
            with self.assertRaises(ValueError):
                assess_boot(fault, old)
        self.b.boot = b""
        with self.assertRaises(ValueError):
            self.execute("install")
        self.assertEqual(self.b.writes, [])

    def test_bad_images(self):
        before = self.b.data
        app = self.b.app
        for bad in (app + b"x", app[:-1], mock_image(True), app[:100] + b"\x01" + app[101:]):
            with self.assertRaises(ValueError):
                stage(before, bad)
        self.b.flip(self.b.original.start + 1024)
        with self.assertRaises(ValueError):
            self.execute("install")
        self.assertEqual(self.b.writes, [])

    def test_refuse_changed_chip_after_boot(self):
        self.b.fault = "swap"
        with self.assertRaises(ValueError):
            self.execute("install")
        self.assertEqual(self.b.writes, [])

    def test_cancel_and_stale_archive(self):
        self.confirm.side_effect = ValueError("cancel")
        with self.assertRaises(ValueError):
            self.execute("install")
        with self.assertRaises(ValueError):
            self.execute("recover", self.events[0])
        self.assertEqual(self.b.writes, [])

    def test_flash_changed_during_confirmation(self):
        self.confirm.side_effect = lambda *_: self.b.flip(0x9020)
        with self.assertRaises(ValueError):
            self.execute("install")
        self.assertEqual(self.b.writes, [])

    def test_local_backup_corruption_before_write(self):
        def damage(_, key):
            (self.root / key / "before.bin").write_bytes(b"wrong")
        self.confirm.side_effect = damage
        with self.assertRaises(ValueError):
            self.execute("install")
        self.assertEqual(self.b.writes, [])

    def test_wrong_probe_identity_and_firmware(self):
        proof, old = self.b.reply, self.b.original
        for invalid in (b"RS2 ERROR BUSY", proof + b"X", proof.replace(b"00020000", b"00510000"),
                        probe_line(old, self.b.app, bytes(range(2, 8))),
                        probe_line(old, b"x" * 32, self.b.board)):
            with self.assertRaises(ValueError):
                assess_probe(invalid, old, self.b.app, self.b.board)
        key = self.execute("install")
        self.b.reply = b"RS2 ERROR BUSY"
        with self.assertRaises(ValueError):
            self.execute("restore", key)
        self.assertEqual(len(self.b.writes), 1)

    def test_wrong_live_chip_even_after_good_probe(self):
        key = self.execute("install")
        self.b.board = bytes(range(1, 7))
        with self.assertRaises(ValueError):
            self.execute("restore", key)
        self.assertEqual(len(self.b.writes), 1)

    def test_partial_write_needs_transaction_and_same_board(self):
        before = self.b.data
        self.b.fault = "lost-power"
        with self.assertRaises(OSError):
            self.execute("install")
        key = self.events[0]
        self.b.fault = None
        self.assertEqual(Archive(self.root, key).audit()[1], "installing")
        with self.assertRaises(ValueError):
            self.execute("restore", key)
        self.b.board = bytes(range(2, 8))
        with self.assertRaises(ValueError):
            self.execute("recover", key)
        self.b.board = bytes(range(6))
        self.b.flip(self.b.original.start + 48)
        with self.assertRaises(ValueError):
            self.execute("recover", key)
        self.b.flip(self.b.original.start + 48)
        self.execute("recover", key)
        self.assertEqual(self.b.data, before)
        self.assertEqual(len(self.b.writes), 2)

    def test_interrupted_rollback(self):
        before = self.b.data
        key = self.execute("install")
        self.b.fault = "lost-power"
        with self.assertRaises(OSError):
            self.execute("restore", key)
        self.assertEqual(Archive(self.root, key).audit()[1], "restoring")
        self.b.fault = None
        self.execute("recover", key)
        self.assertEqual(before, self.b.data)

    def test_boot_failure_separate_from_readback(self):
        before = self.b.data
        self.b.reply = b""
        with self.assertRaises(ValueError):
            self.execute("install")
        key = self.events[0]
        self.assertEqual(Archive(self.root, key).audit()[1], "install-readback")
        self.execute("recover", key)
        self.assertEqual(before, self.b.data)

    def test_readback_failure_prohibits_unrelated_recovery(self):
        self.b.fault = "unrelated"
        with self.assertRaises(ValueError):
            self.execute("install")
        key = self.events[0]
        self.assertEqual(self.b.mode, "rom")
        with self.assertRaises(ValueError):
            self.execute("recover", key)
        self.assertEqual(len(self.b.writes), 1)

    def test_only_app_range_can_change(self):
        before = self.b.data
        self.execute("install")
        for at in (0, 0x8000, 0xE008, SLOTS[1], 0xA00000, SIZE - 1):
            self.b.flip(at)
            with self.assertRaises(ValueError):
                rollback(before, self.b.app, self.b.data, True)
            self.b.flip(at)

    def test_invalid_local_backup_path(self):
        for key in ("", "../foo", "x" * 16, "0" * 17):
            with self.assertRaises(ValueError):
                Archive(self.root, key)


class Transport(unittest.TestCase):
    def test_explicit_port_only(self):
        for platform, good in (("darwin", "/dev/cu.usbmodemTEST"), ("win32", "COM17"), ("linux", "/dev/ttyACM1")):
            self.assertTrue(port_ok(good, platform))
            for bad in ("", "auto", "COM0", "socket://localhost", "loop://", "../x", good + "/a"):
                self.assertFalse(port_ok(bad, platform))

    def test_writer_limits_and_no_automatic_reconnect(self):
        link = Link(Mock(), Mock(), Mock())
        link.io = Mock(IS_STUB=True, FLASH_WRITE_SIZE=16384)
        link.board = bytes(range(6))
        link.io.read_mac.return_value = link.board
        data = bytes(16384)
        for address, region in ((0, data), (0xD000, data), (SLOTS[0], b"x"), (SLOTS[1], b"")):
            with self.assertRaises(ValueError):
                link.write(address, region)
        link.tool.write_flash.assert_not_called()
        link.write(SLOTS[0], data)
        self.assertTrue(link.dirty)
        self.assertEqual(link.io.WRITE_FLASH_ATTEMPTS, 1)
        link.tool.write_flash.assert_called_once_with(link.io, [(SLOTS[0], data)],
                                                      no_compress=True, no_progress=True)

    def test_refuse_protected_or_wrong_hardware(self):
        class FakeROM:
            def __init__(self, port, baud):
                self._port, self.CHIP_NAME = port, "ESP32-S3"
                self.IS_STUB = self.sync_stub_detected = False
                self.secure_download_mode = self.stub_is_disabled = False
                self.uses_usb_jtag_serial = lambda: True
                self.connect = Mock()
                self.get_chip_id = lambda: 9
                self.get_secure_boot_enabled = lambda: False
                self.get_flash_encryption_enabled = lambda: False
                self.read_mac = lambda: bytes(range(6))
                self.flash_id = lambda: 24 << 16
                self.flash_set_parameters = Mock()
                setattr(self, field, value)

        for field, value in (("get_chip_id", lambda: 1), ("sync_stub_detected", True),
                             ("uses_usb_jtag_serial", lambda: False), ("secure_download_mode", True),
                             ("stub_is_disabled", True), ("get_secure_boot_enabled", lambda: True),
                             ("get_flash_encryption_enabled", lambda: True), ("flash_id", lambda: 23 << 16)):
            link = Link(FakeROM(Mock(), 115200), Mock(), Mock())
            with self.assertRaises(ValueError):
                link.enter()
            link.tool.write_flash.assert_not_called()


if __name__ == "__main__":
    unittest.main()
