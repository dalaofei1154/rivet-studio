"""Synthetic K151 fixtures. No real dump, port or filesystem writes."""
import hashlib
import struct
import zlib

from check import SLOTS, need, reference_table
from transaction import SIZE, assess_boot, assess_probe, rollback, stage


def mock_image(is_stock, template=None, version=b"1.6.0", stock_size=65536):
    # One deliberately non-executable segment containing a test app descriptor.
    header = bytearray(24 if template is None else template[:24])
    header[0:2] = b"\xe9\x01"
    header[12:14] = b"\x09\0"
    header[23] = 1
    meta = bytearray(256)
    meta[:4] = b"\x32\x54\xcd\xab"
    if template:
        meta[4:8] = template[36:40]
    version, name = (version, b"stack-chan") if is_stock else (b"1.0", b"test")
    meta[16:16 + len(version)] = version
    meta[48:48 + len(name)] = name
    meta[144:176] = hashlib.sha256(name).digest()
    payload = bytes(meta) + (b"Stock fixture" if is_stock else b"RS2 K151 V1 IDLE \0RS2 PROBE")
    payload = payload.ljust(stock_size if is_stock else 24576, b"\xab" if is_stock else b"\xcd")
    checksum = 0xEF
    for byte in payload:
        checksum ^= byte
    body = bytes(header) + struct.pack("<II", 0, len(payload)) + payload + bytes(15) + bytes([checksum])
    return body + hashlib.sha256(body).digest()


def mock_flash(index=0, template=None, stock_size=65536):
    seq = 3 + index
    ota = struct.pack("<I20xII", seq, 2, zlib.crc32(struct.pack("<I", seq), 0xFFFFFFFF))
    data = bytearray(b"\x55") * SIZE
    data[0x8000:0x9000] = reference_table()
    data[0xD000:0xF000] = ota.ljust(8192, b"\xff")
    stock = mock_image(True, template, b"1.6.2" if index else b"1.6.0", stock_size)
    start = SLOTS[index]
    data[start:start + len(stock)] = stock
    return bytes(data)


def boot_lines(old):
    return (f"Loaded app from partition at offset {old.start:#x}\n"
            f"Project name:     stack-chan\nApp version:      {old.version}\n"
            f"ELF file SHA256:  {old.elf[:16]}...\nCalling app_main\n"
            f"ota confirm check: partition=ota_{old.index}, state=2\n").encode()


def probe_line(old, app, board):
    return f"RS2 K151 V1 IDLE {old.start:08x} {board.hex()} {app[-32:].hex()}".encode()


def rehearse(app=None):
    app = app or mock_image(False)
    board = bytes(range(6))
    for index in (0, 1):
        before = mock_flash(index, app)
        old, span, after = stage(before, app)
        need(old.index == index and before != after, "Wrong simulated target")
        assess_boot(boot_lines(old), old)
        assess_probe(probe_line(old, app, board), old, app, board)
        need(rollback(before, app, after, False) == (old, span, before), "Rollback failed")
        damaged = bytearray(after)
        damaged[old.start:old.start + 4096] = b"\xff" * 4096
        need(rollback(before, app, bytes(damaged), True)[2] == before, "Interrupted restore failed")
        try:
            rollback(before, app, bytes(damaged), False)
        except ValueError:
            pass
        else:
            raise ValueError("Incomplete app accepted for normal restore")
