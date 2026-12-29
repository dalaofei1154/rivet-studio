"""Build the desktop ZIP locally. No Git, serial, installed package or network operations."""
import argparse
from hashlib import sha256
from pathlib import Path
from subprocess import run
import sys
import tempfile
import zipfile

ROOT = Path(__file__).resolve().parents[1]
V = (ROOT / "VERSION").read_text(encoding="utf-8").strip()
NAME = "Rivet-Studio-" + V


def entry(z, name, raw):
    info = zipfile.ZipInfo(NAME + "/" + name, (2026, 1, 1, 0, 0, 0))
    info.create_system = 3
    info.external_attr = 0o100644 << 16
    z.writestr(info, raw, compress_type=zipfile.ZIP_DEFLATED, compresslevel=9)


def package(dest):
    dest = dest.expanduser().resolve()
    dest.mkdir(parents=True, exist_ok=True)
    archive = dest / (NAME + ".zip")
    if archive.exists():
        raise SystemExit("Choose a new output directory to preserve the earlier ZIP")
    with tempfile.TemporaryDirectory(dir=dest) as temp:
        page = Path(temp) / "Studio.html"
        run([sys.executable, "-IB", str(ROOT / "studio/build.py"), "--output", str(page)], check=True)
        run([sys.executable, "-IB", str(ROOT / "tools/check.py"), "--html", str(page)], check=True)
        with zipfile.ZipFile(Path(temp) / archive.name, "x") as z:
            entry(z, "Studio.html", page.read_bytes())
            for src in ("tools/START-HERE.txt", "LICENSE", "tools/CREDITS.txt"):
                entry(z, Path(src).name, (ROOT / src).read_bytes())
            for lang in ("en", "zh", "ja"):
                for scene in ("hair", "access", "crown", "portrait", "night"):
                    path = "examples/" + lang + "/" + scene + ".rivet.json"
                    entry(z, path, (ROOT / path).read_bytes())
        with zipfile.ZipFile(Path(temp) / archive.name) as z:
            if len(z.infolist()) != 19 or z.testzip() is not None:
                raise SystemExit("ZIP validation failed")
        (Path(temp) / archive.name).rename(archive)
    print(sha256(archive.read_bytes()).hexdigest(), "", archive.name)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, default=ROOT / "dist")
    package(parser.parse_args().out)
