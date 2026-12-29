"""K151 app-only transactions. No serial imports, port discovery or device defaults."""
from dataclasses import dataclass
import json
import os
from pathlib import Path
import re
import secrets
import stat
import sys

HERE = Path(__file__).resolve().parent
FIRMWARE = HERE.parent / "firmware"
sys.path.insert(0, str(FIRMWARE))
from check import SLOT, SLOTS, image, layout, need, sha, source_sha256, verify_app

SIZE = 16 * 1024 * 1024
BLOCK = 16 * 1024  # ESP32-S3 stub write block, also sector aligned
NAME = "Director-RS2-app"
STOCK = ("1.6.0", "1.6.2")
PENDING = ("installing", "install-readback", "restoring", "restore-readback")


def select(data):
    need(len(data) == SIZE, "Expected a full 16 MiB read")
    return layout(data[0x8000:0x9000], data[0xD000:0xF000])


def read_file(path, limit, *, private=False):
    s = path.lstat()
    need(stat.S_ISREG(s.st_mode) and s.st_size <= limit, "Missing or unsafe local file")
    if private:
        check_private(path, s)
    data = path.read_bytes()
    need(len(data) == s.st_size, "File changed during read")
    return data


def read_build(folder):
    data = verify_app(read_file(folder / (NAME + ".bin"), SLOT))
    receipt = json.loads(read_file(folder / (NAME + ".json"), 128 * 1024))
    need(isinstance(receipt, dict) and receipt.get("name") == NAME + ".bin"
         and receipt.get("size") == len(data) and receipt.get("sha256") == sha(data)
         and receipt.get("image_sha256") == data[-32:].hex(), "Build receipt mismatch")
    lock = json.loads((FIRMWARE / "dependencies.json").read_bytes())
    versions = {name: entry["version"] for name, entry in lock["libraries"].items()}
    need(receipt.get("fqbn") == lock["fqbn"] and receipt.get("cli") == lock["arduino_cli"]
         and receipt.get("core") == lock["core"]["version"] and receipt.get("sdk") == lock["core"]["idf"]
         and receipt.get("libraries") == versions, "Wrong firmware target or build tools")
    need(receipt.get("source_sha256") == source_sha256(), "Rebuild from these firmware sources")
    return data


@dataclass(frozen=True)
class Stock:
    index: int
    sequence: int
    version: str
    elf: str

    @property
    def start(self):
        return SLOTS[self.index]


def identify(index, sequence, first):
    # ESP-IDF's fixed application descriptor starts after the first segment header.
    need(len(first) >= 288 and first[0] == 0xE9 and first[12:14] == b"\x09\0"
         and first[32:36] == b"\x32\x54\xcd\xab", "Missing ESP32-S3 app descriptor")
    name = first[80:112].split(b"\0")[0]
    version = first[48:80].split(b"\0")[0]
    elf = first[176:208]
    need(name == b"stack-chan" and version in [v.encode() for v in STOCK]
         and elf not in (bytes(32), b"\xff" * 32), "Unsupported stock app or version")
    return Stock(index, sequence, version.decode("ascii"), elf.hex())


def stock(data):
    idx, seq = select(data)
    start = SLOTS[idx]
    return identify(idx, seq, image(data[start:start + SLOT]))


def assess_boot(lines, expected):
    """Require one boot, a matching IDF descriptor and a live app marker."""
    text = re.sub(rb"\x1b\[[0-9;]*m", b"", lines).lower()
    need(not re.search(rb"panic|guru meditation|abort\(\)|no bootable app|brownout|rebooting", text),
         "Stock boot reported a fault")
    offsets = re.findall(rb"loaded app from partition at offset 0x([0-9a-f]+)", text)
    projects = re.findall(rb"project name:[ \t]*(\S+)", text)
    versions = re.findall(rb"app version:[ \t]*(\S+)", text)
    hashes = re.findall(rb"elf file sha256:[ \t]*([0-9a-f]+)", text)
    need(len(offsets) == 1 and int(offsets[0], 16) == expected.start
         and projects == [b"stack-chan"] and versions == [expected.version.encode()]
         and len(hashes) == 1 and 8 <= len(hashes[0]) <= 64
         and expected.elf.encode().startswith(hashes[0]), "Stock boot identity or slot unconfirmed")
    records = re.findall(rb"ota confirm check: partition=([^,\s]+), state=(\d+)", text)
    if b"ota confirm check" in text:
        need(records == [(f"ota_{expected.index}".encode(), b"2")], "Stock OTA status disagrees")
    need(text.count(b"calling app_main") == 1, "No unambiguous app start")
    boot, live = text.split(b"calling app_main")
    need(b"loaded app from partition at offset" in boot and b"elf file sha256:" in boot
         and (b"ota confirm check" in live or b"launcher" in live or b"home page" in live),
         "No running stock app marker")


def assess_probe(line, expected, app, board):
    response = re.fullmatch(rb"RS2 K151 V1 IDLE ([0-9a-f]{8}) ([0-9a-f]{12}) ([0-9a-f]{64})", line)
    need(response and int(response[1], 16) == expected.start and
         response[2] == board.hex().encode() and response[3] == app[-32:].hex().encode(),
         "RS2 did not confirm idle state, board, running slot and app digest")


def replace(data, offset, region):
    need(offset in SLOTS and 0 < len(region) <= SLOT and len(region) % BLOCK == 0,
         "Refusing an unaligned or non-app target")
    return data[:offset] + region + data[offset + len(region):]


def stage(before, app):
    old = stock(before)
    verify_app(app)
    previous = before[old.start:old.start + 40]
    # SPI mode, capacity, target, revision, descriptor and secure version must match.
    need(all(previous[i:j] == app[i:j] for i, j in ((2, 4), (8, 24), (32, 40))),
         "Incompatible app target or header")
    span = (len(app) + BLOCK - 1) // BLOCK * BLOCK
    after = replace(before, old.start, app.ljust(span, b"\xff"))
    need(image(after[old.start:old.start + SLOT]) == app and
         replace(after, old.start, before[old.start:old.start + span]) == before,
         "App-only round trip failed")
    return old, span, after


def rollback(before, app, current, emergency):
    old, span, after = stage(before, app)
    start, stop = old.start, old.start + span
    need(select(current) == (old.index, old.sequence), "OTA selection changed")
    # Keep current NVS and crash data. Every other byte outside this write must match.
    for left, right in ((0, 0x9000), (0xD000, start), (stop, 0xE00000), (0xE10000, SIZE)):
        need(current[left:right] == before[left:right], "Unrelated flash contents changed")
    if emergency:
        for pos in range(start, stop, 256):
            page = slice(pos, pos + 256)
            need(current[page] in (before[page], after[page], b"\xff" * 256),
                 "Unknown bytes in the interrupted app. Stop and seek recovery help")
    else:
        need(current[start:stop] == after[start:stop], "This is not the archived RS2 install")
    return old, span, replace(current, start, before[start:stop])


def check_private(path, info=None):
    s = info or path.lstat()
    need(not path.is_symlink() and (not stat.S_ISREG(s.st_mode) or s.st_nlink == 1),
         "Unsafe backup path")
    if os.name == "posix":
        need(s.st_uid == os.getuid() and not (s.st_mode & 0o077), "Backup must be private")
    if os.name == "nt":
        need(not (s.st_file_attributes & stat.FILE_ATTRIBUTE_REPARSE_POINT), "Unsafe backup path")


def sync_dir(path):
    if os.name == "posix":
        fd = os.open(path, os.O_RDONLY)
        try:
            os.fsync(fd)
        finally:
            os.close(fd)


def store(path, data, *, update=False):
    target = path.with_suffix("." + secrets.token_hex(6) + ".part") if update else path
    with os.fdopen(os.open(target, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600), "wb") as f:
        f.write(data)
        f.flush()
        os.fsync(f.fileno())
    if update:
        os.replace(target, path)
    sync_dir(path.parent)
    need(read_file(path, len(data), private=True) == data, "Local backup verification failed")


def encode(record):
    return json.dumps(record, sort_keys=True, separators=(",", ":")).encode("ascii")


def binding(board, backup_id):
    need(len(board) == 6 and board not in (bytes(6), b"\xff" * 6), "Invalid chip identity")
    return sha(bytes.fromhex(backup_id) + board)


class Archive:
    """Private, per-transaction records. Digests detect mix-ups, not hostile tampering."""
    def __init__(self, root, backup_id):
        need(re.fullmatch("[0-9a-f]{16}", backup_id), "Use the 16-character backup ID")
        self.id = backup_id
        self.folder = root / backup_id

    @classmethod
    def create(cls, root, board, before, app=None):
        select(before)
        root.mkdir(mode=0o700, exist_ok=True)
        check_private(root)
        archive = cls(root, secrets.token_hex(8))
        archive.folder.mkdir(mode=0o700)
        sync_dir(root)
        check_private(archive.folder)
        store(archive.folder / ".gitignore", b"*\n")
        store(archive.folder / "before.bin", before)
        if app is not None:
            store(archive.folder / "rs2.bin", app)
        record = dict(format=1, id=archive.id, board=binding(board, archive.id),
                      before=sha(before), rs2=sha(app) if app is not None else None)
        store(archive.folder / "record.json", encode(record))
        archive.set_state("backup", record)
        archive.audit(board)
        return archive

    def set_state(self, phase, record):
        state = dict(record=sha(encode([record, phase])), phase=phase)
        store(self.folder / "state.json", encode(state), update=True)

    def audit(self, board=None):
        check_private(self.folder.parent)
        check_private(self.folder)

        def read(name, limit):
            return read_file(self.folder / name, limit, private=True)

        record = json.loads(read("record.json", 4096))
        state = json.loads(read("state.json", 4096))
        need(isinstance(record, dict) and record.get("format") == 1 and record.get("id") == self.id
             and isinstance(state, dict) and state.get("record") == sha(encode([record, state.get("phase")]))
             and state.get("phase") in ("backup", "installed", "restored", *PENDING), "Bad archive record")
        if board is not None:
            need(record.get("board") == binding(board, self.id), "Backup belongs to another board")
        data = read("before.bin", SIZE)
        need(sha(data) == record.get("before"), "Backup checksum failed")
        select(data)
        app = None
        if record.get("rs2") is not None:
            app = read("rs2.bin", SLOT)
            need(sha(app) == record["rs2"], "Private RS2 image changed")
            stage(data, app)
        return record, state["phase"], data, app

    def for_restore(self, emergency):
        record, phase, before, app = self.audit()
        allowed = PENDING if emergency else ("installed", "install-readback")
        need(app is not None and phase in allowed, "This backup cannot be used in that mode")
        return record, phase, before, app


def apply(link, archive, board, current, expected, old, span, app, direction, confirm):
    """Every caller reaches the same one-span writer after a fresh verified snapshot."""
    record, phase, before, saved = archive.audit(board)
    need(saved == app, "Archived app mismatch")
    need(0 < span <= SLOT and span % BLOCK == 0 and old.start in SLOTS, "Unsafe app span")
    region = expected[old.start:old.start + span]
    need(replace(current, old.start, region) == expected, "Non-app changes refused")
    installing = direction == "install"
    if installing:
        need(current == before and phase == "backup", "Stale backup")
    confirm(direction, archive.id)
    # Rehash the on-disk archive after the user prompt, then check the still-open device.
    need(archive.audit(board) == (record, phase, before, app), "Archive changed")
    link.match(board, current)
    if current != expected:
        archive.set_state("installing" if installing else "restoring", record)
        link.write(old.start, region)
    need(link.snapshot() == expected, "Full flash readback differs. Keep the backup")
    link.match(board, expected)
    archive.set_state("install-readback" if installing else "restore-readback", record)
    link.reset()
    if installing:
        assess_probe(link.probe(), old, app, board)
    else:
        assess_boot(link.stock_log(), old)
    archive.set_state("installed" if installing else "restored", record)


def run(link, root, action, confirm, inform, *, app=None, backup_id=None):
    """The hardware and synthetic adapters share this entire transaction."""
    need(action in ("backup", "install", "restore", "recover"), "Unknown device operation")
    if action in ("restore", "recover"):
        archive = Archive(root, backup_id)
        emergency = action == "recover"
        record, phase, before, app = archive.for_restore(emergency)
        old = stock(before)
        if not emergency:
            proof = link.probe()
            match = re.fullmatch(rb"RS2 K151 V1 IDLE [0-9a-f]{8} ([0-9a-f]{12}) [0-9a-f]{64}", proof)
            need(match, "No idle RS2 response")
            board = bytes.fromhex(match[1].decode())
            need(binding(board, backup_id) == record["board"], "RS2 belongs to another board")
            assess_probe(proof, old, app, board)
        board = link.enter(manual=emergency)
        need(binding(board, backup_id) == record["board"], "Backup belongs to another board")
        current = link.snapshot()
        old, span, expected = rollback(before, app, current, emergency)
        need(archive.audit(board) == (record, phase, before, app), "Archive changed")
        copy = Archive.create(root, board, current)
        inform("Pre-restore snapshot", copy.id)
    else:
        board = link.enter()
        if action == "install":
            verify_app(app)
            idx, seq = layout(link.read(0x8000, 4096), link.read(0xD000, 8192))
            start = SLOTS[idx]
            header = link.read(start, 4096)
            prior = identify(idx, seq, header)
            link.reset()
            assess_boot(link.stock_log(), prior)
            need(link.enter() == board, "Device changed after stock boot")
        current = link.snapshot()
        if action == "install":
            old, span, expected = stage(current, app)
            need(old == prior and current[start:start + len(header)] == header,
                 "Running app changed after stock boot")
        archive = Archive.create(root, board, current, app)
        inform("Verified full backup", archive.id)
        if action == "backup":
            link.reset()
            return archive.id
    apply(link, archive, board, current, expected, old, span, app, action, confirm)
    return archive.id
