"""Optional offline test of the installed esptool writer with a RAM-only fake chip."""
import argparse
from contextlib import redirect_stderr, redirect_stdout
import hashlib
import io
from pathlib import Path
import sys
import tempfile
import types
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parent))
from transaction import Archive, BLOCK, SLOTS, need, read_build, run, stage
from board_link import Link
from rehearsal import boot_lines, mock_flash, mock_image, probe_line


def forbidden(*args, **kwargs):
    raise AssertionError("No serial enumeration or device access in this test")


class FakeChip:
    IS_STUB = True
    secure_download_mode = False
    CHIP_NAME = "ESP32-S3"
    IMAGE_CHIP_ID = 9
    BOOTLOADER_FLASH_OFFSET = 0
    FLASH_SECTOR_SIZE = 4096
    FLASH_ENCRYPTED_WRITE_ALIGN = 16

    def __init__(self, data, block_size):
        self._port = types.SimpleNamespace(is_open=True)
        self.FLASH_WRITE_SIZE = block_size
        self.data = bytearray(data)
        self.targets = []

    def read_mac(self):
        return bytes(range(6))

    def read_flash(self, address, count):
        return bytes(self.data[address:address + count])

    def get_secure_boot_enabled(self):
        return False

    get_secure_boot_v1_enabled = get_secure_boot_enabled
    get_flash_encryption_enabled = get_secure_boot_enabled
    get_encrypted_download_disabled = get_secure_boot_enabled

    def flash_id(self, cache=True):
        return 0x1840EF

    def get_chip_revision(self):
        return 2

    def get_major_chip_version(self):
        return 0

    def flash_set_parameters(self, size):
        need(size == len(self.data), "Wrong flash size")

    def flash_begin(self, size, address, encrypted_write=False):
        need(not encrypted_write and size % BLOCK == 0 and address in SLOTS, "Unexpected write")
        self.targets.append((address, size))
        self.base = address
        self.data[address:address + size] = b"\xff" * size

    def flash_block(self, block, seq, encrypted=False):
        need(not encrypted and len(block) == BLOCK, "Unexpected data block")
        offset = self.base + seq * BLOCK
        self.data[offset:offset + BLOCK] = block

    def flash_finish(self, reboot, timeout):
        need(not reboot, "Unexpected reboot")

    def flash_md5sum(self, addr, size):
        return hashlib.md5(self.data[addr:addr + size], usedforsecurity=False).hexdigest()


class SimulatedLink(Link):
    """Substitute only the ROM connection, reboot and app replies."""
    def __init__(self, chip, tool, original, app):
        super().__init__(chip, tool, lambda *_: None)
        self.original = original
        self.app = app

    def enter(self, manual=False):
        self.io = self.rom
        self.board = self.io.read_mac()
        return self.board

    def reset(self):
        self.io = None
        self.dirty = False

    def stock_log(self):
        return boot_lines(self.original)

    def probe(self):
        return probe_line(self.original, self.app, self.board)


def exercise(app):
    import esptool
    from esptool.targets.esp32s3 import ESP32S3StubLoader
    need(esptool.__version__ == "5.3.1", "Install device/requirements.txt")
    for idx in (0, 1):
        original = mock_flash(idx, app, stock_size=4 * 1024 * 1024)
        old, span, expected = stage(original, app)
        fake = FakeChip(original, ESP32S3StubLoader.FLASH_WRITE_SIZE)
        link = SimulatedLink(fake, esptool, old, app)
        with tempfile.TemporaryDirectory() as tmp, redirect_stdout(io.StringIO()), redirect_stderr(io.StringIO()):
            root = Path(tmp) / "fixture"
            confirm = lambda *_: None
            key = run(link, root, "install", confirm, confirm, app=app)
            need(bytes(fake.data) == expected and fake.WRITE_FLASH_ATTEMPTS == 1, "Wrong flash result")
            need(Archive(root, key).audit()[1] == "installed", "Missing install record")
            run(link, root, "restore", confirm, confirm, backup_id=key)
            need(bytes(fake.data) == original and fake.WRITE_FLASH_ATTEMPTS == 1, "Wrong restore result")
            need(Archive(root, key).audit()[1] == "restored", "Missing restore record")
        need(fake.targets == [(old.start, span)] * 2, "Unexpected write sequence")
        print("PASS esptool", esptool.__version__, "RAM-only simulated slot", idx, "bytes", span)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--build", type=Path, help="Use your locally checked RS2 binary")
    folder = parser.parse_args().build
    import serial
    import serial.tools
    ports = types.ModuleType("serial.tools.list_ports")
    ports.comports = ports.grep = forbidden
    with patch.dict(sys.modules, {"serial.tools.list_ports": ports}), \
            patch.object(serial.tools, "list_ports", ports, create=True), \
            patch.object(serial, "Serial", forbidden), patch.object(serial, "serial_for_url", forbidden):
        exercise(read_build(folder) if folder else mock_image(False))
