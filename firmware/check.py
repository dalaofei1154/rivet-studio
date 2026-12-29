"""Offline RS2 image and K151 layout checks. No serial, device or network access."""
import argparse
import csv
import hashlib
import json
from pathlib import Path
import struct
import zlib

SLOT = 0x4F0000
SLOTS = (0x20000, 0x510000)
TABLE_SHA = "70860a23158ec0a1a26d5670f5fac4e54657364f01013736e385647f14b87ade"
SKETCH = {"Director.ino", "amp.h", "burst_bus.h", "director.cpp", "format.h",
          "motor.h", "partitions.csv", "preserve.cpp"}


def need(condition, message):
    if not condition:
        raise ValueError(message)


def sha(data):
    return hashlib.sha256(data).hexdigest()


def source_sha256():
    """Cover the entire allowed Arduino sketch and every input to the build driver."""
    root = Path(__file__).resolve().parent
    sketch = root / "Director"
    need(not sketch.is_symlink() and {p.name for p in sketch.iterdir() if p.name != ".DS_Store"} == SKETCH,
         "Unexpected or missing firmware files")
    paths = [sketch / s for s in sorted(SKETCH)]
    paths += [root / s for s in ("build.py", "check.py", "dependencies.json")]
    need(all(p.is_file() and not p.is_symlink() for p in paths), "Firmware must use ordinary files")
    return {p.relative_to(root).as_posix(): sha(p.read_bytes()) for p in paths}


def layout(table, ota):
    """Return the *configured* index and sequence, never proof of the running app."""
    need(len(table) == 4096 and sha(table) == TABLE_SHA, "Unsupported partition table")
    need(len(ota) == 8192, "Wrong OTA selection size")
    records = []
    for pos in (0, 4096):
        raw = ota[pos:pos + 32]
        if raw == b"\xff" * 32:
            continue
        seq, state, crc = struct.unpack("<I20xII", raw)
        need(zlib.crc32(raw[:4], 0xFFFFFFFF) == crc and 0 < seq < 0xFFFFFFFF,
             "Invalid OTA selection record")
        if state in (3, 4):  # Invalid or aborted app
            continue
        need(state == 2, "Boot record is not confirmed valid")
        records.append(seq)
    need(records and len(records) == len(set(records)), "No unambiguous confirmed OTA selection")
    seq = max(records)
    return (seq - 1) % 2, seq


def image(slot):
    """Extract a self-checked ESP32-S3 app from the beginning of a slot."""
    need(56 <= len(slot) <= SLOT and slot[0] == 0xE9 and slot[12:14] == b"\x09\0"
         and slot[23] == 1 and 1 <= slot[1] <= 16, "Expected a hashed ESP32-S3 app")
    cursor, checksum = 24, 0xEF
    for _ in range(slot[1]):
        need(cursor + 8 <= len(slot), "Truncated segment header")
        length = struct.unpack_from("<I", slot, cursor + 4)[0]
        start = cursor + 8
        cursor = start + length
        need(cursor <= len(slot) and length % 4 == 0, "Invalid segment length")
        for byte in memoryview(slot)[start:cursor]:
            checksum ^= byte
    end = (cursor + 16) & ~15
    need(end + 32 <= len(slot) and slot[end - 1] == checksum, "Invalid image checksum")
    need(hashlib.sha256(slot[:end]).digest() == slot[end:end + 32], "Invalid appended SHA-256")
    return slot[:end + 32]


def verify_app(app_bytes):
    """Structural check only. An image digest does not authenticate a publisher."""
    need(image(app_bytes) == app_bytes, "Expected the exact app only, without trailing data")
    need(app_bytes[32:36] == b"\x32\x54\xcd\xab", "Missing ESP application descriptor")
    need(all(key in app_bytes for key in (b"RS2 K151 V1", b"RS2 PROBE", b"RS2 K151 V1 IDLE ")),
         "Missing RS2 maintenance protocol markers")
    return app_bytes


def reference_table():
    """Reproduce the partition sector from the CSV without any device data."""
    types = {"data": 1, "app": 0}
    subtypes = {"nvs": 2, "ota": 0, "phy": 1, "ota_0": 16, "ota_1": 17,
                "spiffs": 130, "coredump": 3}
    raw = bytearray()
    with (Path(__file__).parent / "Director/partitions.csv").open(encoding="utf-8") as source:
        for row in csv.reader(line for line in source if line.strip() and not line.startswith("#")):
            name, typ, sub, offset, size = (item.strip() for item in row)
            raw += struct.pack("<HBBII16sI", 0x50AA, types[typ], subtypes[sub], int(offset, 0),
                               int(size, 0), name.encode("ascii"), 0)
    # Required legacy partition format checksum. Independently pin the full sector with SHA-256.
    checksum = hashlib.md5(raw, usedforsecurity=False).digest()
    raw += b"\xeb\xeb" + b"\xff" * 14 + checksum
    return bytes(raw).ljust(4096, b"\xff")


def self_test(app=None):
    """Exercise both selectors, failures and a sector-aligned rollback on synthetic bytes."""
    table = reference_table()
    erased = b"\xff" * 4096

    def record(seq, state=2):
        checksum = zlib.crc32(struct.pack("<I", seq), 0xFFFFFFFF)
        return struct.pack("<I20xII", seq, state, checksum).ljust(4096, b"\xff")

    def reject(fn, *args):
        try:
            fn(*args)
        except ValueError:
            return
        raise ValueError("A negative test unexpectedly passed")

    for idx in range(2):
        seq = idx + 1
        selection = record(seq) + erased
        need(layout(table, selection) == (idx, seq), "Wrong OTA index")
        need(layout(table, record(seq) + record(seq + 1, 4)) == (idx, seq), "Aborted app selected")
        reject(layout, erased, selection)
        reject(layout, table, selection[:-1])
        reject(layout, table, record(seq) * 2)
        reject(layout, table, record(seq, 1) + erased)
        reject(layout, table, bytes([selection[0] ^ 1]) + selection[1:])
    reject(layout, table, erased * 2)
    need(layout(table, record(3) + record(4)) == (1, 4), "Wrong latest OTA record")
    if app is not None:
        verify_app(app)
        for bad in (app[:-1], app + b"\0", app[:-1] + bytes([app[-1] ^ 1]),
                    app[:40] + bytes([app[40] ^ 1]) + app[41:]):
            reject(verify_app, bad)
        size = (len(app) + 16383) & ~16383  # Four 4 KiB sectors per maintenance block.
        padded = app.ljust(size, b"\xff")
        # Never use a real dump in a test. Mark every sector differently.
        original = b"".join(struct.pack("<I", n) * 1024 for n in range(4096))
        for start in SLOTS:
            trial = bytearray(original)
            trial[start:start + size] = padded
            need(image(trial[start:start + SLOT]) == app, "Bad staged app")
            need(trial[:start] == original[:start] and trial[start + size:] == original[start + size:],
                 "Other sectors changed")
            trial[start:start + size] = original[start:start + size]
            need(trial == original, "Rollback differs from original")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--app", type=Path, help="Check a locally built RS2 application")
    parser.add_argument("--receipt", type=Path, help="Compare against a trusted local build receipt")
    parser.add_argument("--sha256", help="Optional independent whole-file SHA-256")
    args = parser.parse_args()
    if not args.app and (args.receipt or args.sha256):
        parser.error("--receipt and --sha256 require --app")
    data = None
    if args.app:
        need(args.app.is_file() and args.app.stat().st_size <= SLOT, "Wrong application file or size")
        data = args.app.read_bytes()
        if args.sha256:
            need(sha(data) == args.sha256.lower(), "Whole-file SHA-256 mismatch")
        if args.receipt:
            record = json.loads(args.receipt.read_text(encoding="utf-8"))
            need(isinstance(record, dict) and record.get("name") == args.app.name
                 and record.get("size") == len(data) and record.get("sha256") == sha(data)
                 and record.get("image_sha256") == data[-32:].hex()
                 and record.get("source_sha256") == source_sha256(), "Build receipt or sources differ")
    self_test(data)
    print("PASS K151 CSV, confirmed OTA selection and rejection cases (synthetic data)")
    if data is not None:
        print("PASS RS2 app, corruption checks and simulated sector restore in both slots")
        print("Bytes", len(data), "SHA-256", sha(data))
    print("No device accessed. This does not establish installability or recovery on hardware.")


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, KeyError) as exc:
        raise SystemExit(f"STOP: {exc}") from None
