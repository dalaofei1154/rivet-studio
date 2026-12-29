"""Read-only checks of distributed assets, editable scenes and an optional standalone build."""
import argparse
import base64
from collections import Counter
import csv
from hashlib import sha256
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
FEATURED = {"hair": "mikan", "access": "pulse", "crown": "ink", "portrait": "sora", "night": "moon"}
LANGS = ("en", "zh", "ja")


def need(ok, what):
    if not ok:
        raise ValueError(str(what))


def read(p):
    return json.loads((ROOT / p).read_text(encoding="utf-8"))


def digest(data):
    return sha256(data).hexdigest()


def check(page=None):
    spec = read("studio/media/program.json")
    scenes = {s["id"]: s for s in spec["scenes"]}
    voices = {v["id"] for v in spec["voices"]}
    cast = read("studio/media/cast.json")
    faces = {f["id"]: f for f in cast["faces"]}
    need(len(voices) == 8 and len(faces) == 8 and len(scenes) == 10, "Unexpected cast or scene count")
    need(all(faces[f]["voice"] == scenes[s]["pick"] for s, f in FEATURED.items()), "Featured cast changed")
    images = [item["file"] for item in cast["faces"]] + list(cast["art"].values())
    need(len(images) == len(set(images)), "Duplicate portrait")
    for p in images:
        path = ROOT / "studio" / p
        need(not path.is_symlink() and (ROOT / "studio/media") in path.resolve().parents, "Portrait path")
        need(path.is_file() and path.stat().st_size > 100, p)
    with (ROOT / "docs/voice-inventory.csv").open(encoding="utf-8", newline="") as stream:
        rows = list(csv.DictReader(stream))
    expected = {f"studio/media/audio/{voice}/{scene}/{lang}/{i:02d}.flac": (voice, scene, lang, str(i))
                for scene, s in scenes.items() for lang in LANGS for voice in voices
                for i in range(1, len(s["lines"]) + 1)}
    found = {p.relative_to(ROOT).as_posix() for p in (ROOT / "studio/media/audio").rglob("*") if p.is_file()}
    need(len(expected) == len(rows) == 720 and set(expected) == found, "Audio count or layout")
    manifest = read("studio/media/audio.json")
    listed = {"studio/" + row["file"]: row for row in manifest}
    need(len(listed) == len(manifest) == 720 and set(listed) == found, "Build inventory")
    audio = {}
    for row in rows:
        fn = row["file"]
        need(fn in expected and fn not in audio, fn)
        need(expected[fn] == tuple(row[key] for key in ("voice", "scene", "lang", "line")), fn)
        path = ROOT / fn
        need(not path.is_symlink() and (ROOT / "studio/media/audio") in path.resolve().parents, fn)
        data = path.read_bytes()
        need(data.startswith(b"fLaC") and len(data) == int(row["bytes"]), fn)
        need(digest(data) == row["sha256"] == listed[fn]["sha256"], fn)
        need(int(row["frames"]) == listed[fn]["frames"], fn)
        audio[fn] = row["sha256"]
    print("Verified 8 voices x 3 languages x 30 lines. All 720 audio files match both inventories.")
    for scene, face in FEATURED.items():
        spec = scenes[scene]
        for lang in LANGS:
            fn = f"examples/{lang}/{scene}.rivet.json"
            w = read(fn)
            need(w["kind"] == "RivetDirector" and w["version"] == 2 and w["actor"] == face, fn)
            need(w["actors"] == [] and w["show"] == dict(scene=scene, voice=spec["pick"], lang=lang), fn)
            need(len(w["lines"]) == len(spec["lines"]), fn)
            need(w["lines"][spec["after"] - 1]["tail"] == spec["gap"], f"Cue gap in {fn}")
            for i, line in enumerate(w["lines"], 1):
                need(line["text"] == line["spoken"] == spec["lines"][i - 1][lang], fn)
                typ, enc = line["key"].split(",", 1)
                need(typ == "data:audio/flac;base64" and line["source"] == "audio", fn)
                f = "studio/media/audio/{}/{}/{}/{:02d}.flac".format(spec["pick"], scene, lang, i)
                need(audio[f] == digest(base64.b64decode(enc, validate=True)), f)
    print("Verified 15 starter projects with the expected cast, lines, recordings and cue gaps.")
    if page is not None:
        raw = page.read_bytes()
        clips = re.findall(rb"data:audio/flac;base64,([a-zA-Z0-9+/=]+)", raw)
        totals = Counter(digest(base64.b64decode(c, validate=True)) for c in clips)
        need(totals == Counter(audio.values()) and raw.count(b"data:audio/") == 720, "Embedded audio differs")
        need(not re.search(rb'<(?:script|img|link|audio|iframe)\b[^>]*\b(?:src|href)\s*=\s*["\'](?:https?:)?//', raw, re.I),
             "Linked dependency in offline HTML")
        print("Standalone HTML includes exactly the verified clips. SHA-256", digest(raw))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--html", type=Path)
    try:
        check(parser.parse_args().html)
    except (OSError, KeyError, ValueError) as error:
        raise SystemExit(f"Check failed: {error}") from None
