"""Build the static, self-contained website. No host account or network needed."""
import argparse
from pathlib import Path
from subprocess import run
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]


def once(text, before, after):
    if text.count(before) != 1:
        raise ValueError(f"Unexpected template for {before!r}")
    return text.replace(before, after)


def website(page):
    """Keep the same in-browser editor, media, CSP and license as the offline file."""
    replacements = (
        ("See CREDITS.txt in the distribution", "See CREDITS.txt in this directory"),
        ("Offline preview.", "Playback runs in your browser."),
        ("离线预演，", "在浏览器内预演，"),
        ("オフライン再生。", "ブラウザー内で再生します。"),
        ('"本地试演":["Offline","オフライン"]', '"本地试演":["Local preview","ローカル再生"]'),
        ("Loading the cast and voices…", "Loading the cast and voices (40 MB)…"),
    )
    for before, after in replacements:
        page = once(page, before, after)
    credits = (ROOT / "tools/CREDITS.txt").read_text(encoding="utf-8")
    return {
        "index.html": page.encode("utf-8"),
        "LICENSE": (ROOT / "LICENSE").read_bytes(),
        "CREDITS.txt": once(credits, "Desktop edition", "Web preview").encode("utf-8"),
    }


def build(folder):
    out = folder.expanduser()
    if out.is_symlink() or (out.exists() and (not out.is_dir() or any(out.iterdir()))):
        raise SystemExit("Choose a new or empty directory for the website.")
    out.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=out.parent) as tmp:
        page = Path(tmp) / "Studio.html"
        run([sys.executable, "-IB", str(ROOT / "studio/build.py"), "--output", str(page)], check=True)
        run([sys.executable, "-IB", str(ROOT / "tools/check.py"), "--html", str(page)], check=True)
        for name, data in website(page.read_text(encoding="utf-8")).items():
            with (out / name).open("xb") as f:
                f.write(data)
            print(name, len(data), "bytes")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, default=ROOT / "build/site")
    build(parser.parse_args().out)
