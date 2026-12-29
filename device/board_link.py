"""One explicit local USB connection. Only imported on a device subcommand."""
from contextlib import contextmanager, redirect_stderr, redirect_stdout
import hashlib
import os
from pathlib import Path
import re
import sys
import time

from transaction import BLOCK, SIZE, SLOT, SLOTS, need, select


def port_ok(port, platform):
    if platform == "darwin":
        return bool(re.fullmatch(r"/dev/cu\.usbmodem[A-Za-z0-9._-]+", port))
    if platform == "win32":
        return bool(re.fullmatch(r"COM[1-9][0-9]{0,3}", port))
    return platform.startswith("linux") and bool(re.fullmatch(r"/dev/ttyACM[0-9]+", port))


class Link:
    def __init__(self, rom, tool, notify):
        self.rom = rom
        self.tool = tool
        self.notify = notify
        self.port = rom._port
        self.io = None
        self.dirty = False
        self.manual = False
        self.board = None

    def enter(self, manual=False):
        need(self.io is None and not self.dirty, "No reset during an uncertain write")
        self.manual = manual
        rom = type(self.rom)(self.port, baud=115200)
        need(rom.uses_usb_jtag_serial(), "Unsupported USB connection")
        rom.connect(mode="no-reset" if manual else "usb-reset", attempts=1, warnings=False)
        need(not rom.sync_stub_detected and not rom.IS_STUB and rom.CHIP_NAME == "ESP32-S3"
             and rom.get_chip_id() == 9, "Expected an ESP32-S3 ROM connection")
        need(not rom.secure_download_mode and not rom.get_secure_boot_enabled()
             and not rom.get_flash_encryption_enabled() and not rom.stub_is_disabled,
             "Protected flash or boot configuration. No changes permitted")
        board = bytes(rom.read_mac())
        need(len(board) == 6 and board not in (bytes(6), b"\xff" * 6), "No chip identity")
        need(self.board in (None, board), "Board changed during maintenance")
        self.board = board
        self.io = rom
        self.tool.attach_flash(rom)
        need((rom.flash_id() >> 16) & 255 == 24, "Expected 16 MiB flash")
        rom.flash_set_parameters(SIZE)
        self.io = rom.run_stub()
        need(self.io.IS_STUB and self.io._port is self.port
             and bytes(self.io.read_mac()) == board, "Flasher identity changed")
        return board

    def read(self, offset, count):
        need(0 <= offset < SIZE and 0 < count <= SIZE - offset, "Invalid read span")
        data = self.io.read_flash(offset, count)
        need(len(data) == count, "Short flash read")
        return data

    def snapshot(self):
        self.notify("Reading and checking all 16 MiB. Keep USB connected.")
        unit = 1024 * 1024
        data = b"".join(self.read(i, unit) for i in range(0, SIZE, unit))
        select(data)
        self.match(self.board, data)
        return data

    def match(self, board, data):
        need(self.io.IS_STUB and self.io._port is self.port and self.port.is_open
             and bytes(self.io.read_mac()) == board == self.board, "Board changed")
        # The chip's protocol exposes MD5 for a second independent comparison.
        need(len(data) == SIZE and self.io.flash_md5sum(0, SIZE).lower() ==
             hashlib.md5(data, usedforsecurity=False).hexdigest(), "Flash changed or read failed")
        need(self.read(0x8000, 4096) == data[0x8000:0x9000]
             and self.read(0xD000, 8192) == data[0xD000:0xF000], "Layout or selector changed")

    def write(self, offset, data):
        need(self.io.IS_STUB and self.io.FLASH_WRITE_SIZE == BLOCK and
             offset in SLOTS and 0 < len(data) <= SLOT and len(data) % BLOCK == 0,
             "Unexpected target, flash block size or span")
        need(bytes(self.io.read_mac()) == self.board, "Wrong board before writing")
        # esptool 5.3.1 otherwise reopens a disconnected port and retries automatically.
        self.io.WRITE_FLASH_ATTEMPTS = 1
        self.notify("Writing just the app region. Keep USB connected until readback finishes.")
        self.dirty = True
        self.tool.write_flash(self.io, [(offset, data)], no_compress=True, no_progress=True)

    def reset(self):
        self.port.reset_input_buffer()
        self.io.hard_reset()
        self.io = None
        self.dirty = False

    def stock_log(self):
        self.notify("Checking a fresh stock boot for 28 seconds. Leave the robot idle.")
        self.port.timeout = 0.2
        log = bytearray()
        until = time.monotonic() + 28
        while time.monotonic() < until:
            log.extend(self.port.read(2048))
            need(len(log) <= 512 * 1024, "Unexpected volume of stock boot output")
        return bytes(log)

    def probe(self):
        self.notify("Waiting for an idle RS2 response.")
        self.port.timeout = 0.35
        self.port.reset_input_buffer()
        until = time.monotonic() + 15
        while time.monotonic() < until:
            self.port.write(b"RS2 PROBE\n")
            window = time.monotonic() + 1
            while time.monotonic() < window:
                line = self.port.read_until(b"\n", 256).strip()
                if line.startswith(b"RS2 "):
                    return line
        raise ValueError("No RS2 response. Flash contents and successful boot are separate checks")


@contextmanager
def connect(port, notify):
    need(port_ok(port, sys.platform), "Specify the local USB port for this operating system")
    if os.name == "posix":
        path = Path(port)
        need(not path.is_symlink() and path.is_char_device(), "Choose a direct USB device port")
    # Suppress tool output, which may contain raw serial details and private paths.
    with open(os.devnull, "w") as quiet, redirect_stdout(quiet), redirect_stderr(quiet):
        import esptool
        from esptool.targets.esp32s3 import ESP32S3ROM
        need(esptool.__version__ == "5.3.1", "Use the esptool version in device/requirements.txt")
        with ESP32S3ROM(port, baud=115200) as rom:
            need(rom.uses_usb_jtag_serial(), "Choose the native Espressif USB Serial/JTAG port")
            link = Link(rom, esptool, notify)
            try:
                yield link
            finally:
                if link.dirty:
                    notify("Write or verification interrupted. Keep power connected. See recovery instructions.")
                elif link.io and not link.manual:
                    # A cancelled preflight can safely leave the ROM. Never reboot a partial write.
                    link.reset()
