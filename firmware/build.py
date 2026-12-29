"""Compile an RS2 app offline using pinned, already installed tools. No upload."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parent
sys.path.insert(0, str(ROOT))
from check import SLOT, TABLE_SHA, need, self_test, sha, source_sha256

LOCK = json.loads((ROOT / "dependencies.json").read_text(encoding="utf-8"))
WRAPS = ("nvs_open", "esp_partition_erase_range", "esp_partition_write", "esp_partition_write_raw",
         "esp_core_dump_write")
NAME = "Director-RS2-app.bin"


def data_directory():
    if sys.platform == "darwin":
        return Path.home() / "Library/Arduino15"
    if os.name == "nt":
        return Path(os.environ.get("LOCALAPPDATA", Path.home() / "AppData/Local")) / "Arduino15"
    return Path.home() / ".arduino15"


def fingerprint(folder):
    """Hash all files in each published Arduino library, using portable relative paths."""
    digest = hashlib.sha256()
    need(folder.is_dir() and not folder.is_symlink(), f"Missing library directory {folder.name}")
    for path in sorted(folder.rglob("*"), key=lambda f: f.relative_to(folder).parts):
        need(not path.is_symlink(), "Unexpected symlink in library")
        if path.is_dir() or path.name == ".DS_Store":
            continue
        need(path.is_file(), "Unexpected library entry")
        digest.update(path.relative_to(folder).as_posix().encode() + b"\0")
        digest.update(hashlib.sha256(path.read_bytes()).digest())
    return digest.hexdigest()


def dependencies(data, libs):
    spec = LOCK["core"]
    pkg = data / "packages/esp32"
    core = pkg / "hardware/esp32" / spec["version"]
    need(core.is_dir(), f'Install {spec["package"]}@{spec["version"]} first')
    version = json.loads((core / "package.json").read_text(encoding="utf-8"))["version"]
    need(version == spec["version"], "Wrong ESP32 core version")
    tools = spec["target_tools"]
    for name, version in tools.items():
        need((pkg / "tools" / name / version).is_dir(), f"Missing tool {name}@{version}")
    for name, entry in LOCK["libraries"].items():
        path = libs / name
        need(fingerprint(path) == entry["tree_sha256"], f"Library files differ for {name}")
    nm = pkg / "tools/esp-x32" / tools["esp-x32"] / "bin/xtensa-esp-elf-nm"
    return nm.with_suffix(".exe") if os.name == "nt" else nm


def verify_output(build, nm, prefixes, arduino, libs):
    binary = build / "Director.ino.bin"
    data = binary.read_bytes()
    table = (build / "Director.ino.partitions.bin").read_bytes()
    need(sha(table.ljust(4096, b"\xff")) == TABLE_SHA, "Compiled partition layout differs")
    used = {d.name for d in (build / "libraries").iterdir() if d.is_dir()}
    need(used == set(LOCK["libraries"]), f"Unexpected linked library set {sorted(used)}")
    commands = json.loads((build / "compile_commands.json").read_text(encoding="utf-8"))
    inputs = {Path(row["file"]).resolve(): row["arguments"] for row in commands}
    core_path = arduino / "packages/esp32/hardware/esp32" / LOCK["core"]["version"]
    need(core_path / "cores/esp32/esp32-hal-misc.c" in inputs, "Wrong ESP32 core selected")
    for name in LOCK["libraries"]:
        cpp = libs / name / "src" / (name + ".cpp")
        need(cpp in inputs and "-DM5GFX_AUTODETECT_TEST_CORES3_NO_CAMERA" in inputs[cpp],
             f"Wrong {name} source or missing board guard")
    symbols = subprocess.check_output([str(nm), "-C", str(build / "Director.ino.elf")],
                                      text=True, errors="replace")
    names = {line.split()[-1] for line in symbols.splitlines() if line.strip()}
    for fn in WRAPS:
        need("__wrap_" + fn in names, f"Missing preservation wrapper for {fn}")
        if fn != "nvs_open":
            need(fn not in names, f"Unwrapped flash API still linked: {fn}")
    need("verifyRollbackLater" in names, "Missing OTA deferral")
    need(not re.search(r"esp_camera_|gc0308|camera_id\(|\bMic_Class::(begin|record|.*[Tt]ask|_setup)"
                       r"|i2s_channel_read\(|esp_wifi_init\b", symbols), "Unexpected capture or Wi-Fi API")
    need(not any(str(path).encode() in data or path.as_posix().encode() in data
                 for path, _ in prefixes), "Local path present in app")
    need(b"v" + LOCK["core"]["idf"].encode() + b"\0" in data, "Unexpected ESP-IDF version")
    need(b"RS2 SKIP 2 LOWER_LIMIT" in data, "Missing pitch-floor reporting")
    self_test(data)
    return data


def build_app(args):
    out, work, libs, data = (p.expanduser().resolve() for p in (args.out, args.work, args.libs, args.data))
    for target in (out, work):
        need(ROOT != target and ROOT not in target.parents, "Keep outputs and work outside firmware sources")
    sources = source_sha256()
    nm = dependencies(data, libs)
    out.mkdir(parents=True, exist_ok=True)
    work.mkdir(parents=True, exist_ok=True)
    app_path, receipt = out / NAME, out / Path(NAME).with_suffix(".json")
    need(not app_path.exists() and not receipt.exists(), "Choose a new --out directory for each build")
    # An isolated sketchbook prevents unrelated user libraries from changing resolution.
    ws = Path(tempfile.mkdtemp(prefix="rs2-", dir=work))
    for name in ("downloads", "user", "tmp", "cache", "build"):
        (ws / name).mkdir()
    config = {"directories": {"data": str(data), "downloads": str(ws / "downloads"), "user": str(ws / "user")},
              "build_cache": {"path": str(ws / "cache")}, "updater": {"enable_notification": False}}
    config_path = ws / "config.yaml"
    config_path.write_text(json.dumps(config), encoding="utf-8")
    cli = [args.cli, "--config-file", str(config_path)]
    env = {k: v for k, v in os.environ.items() if not k.startswith("ARDUINO_")}
    env.update(TMPDIR=str(ws / "tmp"), TMP=str(ws / "tmp"), TEMP=str(ws / "tmp"),
               SOURCE_DATE_EPOCH="1704067200", TZ="UTC")
    version = json.loads(subprocess.check_output(cli + ["version", "--json"], env=env))["VersionString"]
    need(version == LOCK["arduino_cli"], f'Expected Arduino CLI {LOCK["arduino_cli"]}, found {version}')
    prefixes = [(Path.home(), "home"), (data, "core"), (ROOT, "firmware"), (libs, "libraries"), (ws, "work")]
    flags = "-g0 " + " ".join(f'"-ffile-prefix-map={p}={alias}"' for p, alias in prefixes)
    wraps = " ".join(f"-Wl,--wrap={fn}" for fn in WRAPS)
    settings = {"compiler.c.extra_flags": flags,
                "compiler.cpp.extra_flags": "-DM5GFX_AUTODETECT_TEST_CORES3_NO_CAMERA " + flags,
                "compiler.S.extra_flags": flags,
                "compiler.c.elf.extra_flags": "-Wl,--strip-debug " + wraps,
                "upload.maximum_size": str(SLOT)}
    command = cli + ["compile", "--jobs", str(args.jobs), "--fqbn", LOCK["fqbn"],
                     "--build-path", str(ws / "build")]
    for name in LOCK["libraries"]:
        command += ["--library", str(libs / name)]
    for key, value in settings.items():
        command += ["--build-property", f"{key}={value}"]
    command.append(str(ROOT / "Director"))
    print("Building RS2 for K151 with local dependencies. No upload.", flush=True)
    subprocess.run(command, check=True, env=env, cwd=ws)
    app = verify_output(ws / "build", nm, prefixes, data, libs)
    need(sources == source_sha256(), "Firmware sources changed during compilation")
    record = {"name": NAME, "size": len(app), "sha256": sha(app), "image_sha256": app[-32:].hex(),
              "fqbn": LOCK["fqbn"], "libraries": {n: v["version"] for n, v in LOCK["libraries"].items()},
              "core": LOCK["core"]["version"], "cli": version, "sdk": LOCK["core"]["idf"],
              "source_sha256": sources}
    with app_path.open("xb") as output:
        output.write(app)
    with receipt.open("x", encoding="utf-8", newline="\n") as output:
        json.dump(record, output, indent=2, sort_keys=True)
        output.write("\n")
    print("PASS", NAME, len(app), sha(app))
    print("Private local build only. No physical or licensing verification implied.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--libs", type=Path, required=True, help="Parent of the three pinned M5 libraries")
    parser.add_argument("--work", type=Path, required=True, help="Disposable build directory")
    parser.add_argument("--out", type=Path, required=True, help="Folder for the checked app and receipt")
    parser.add_argument("--cli", default="arduino-cli", help="CLI executable name or absolute path")
    parser.add_argument("--data", type=Path, default=data_directory(), help="Arduino data directory")
    parser.add_argument("--jobs", type=int, default=4)
    args = parser.parse_args()
    if args.jobs < 1:
        parser.error("--jobs must be positive")
    build_app(args)


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, subprocess.CalledProcessError, KeyError) as exc:
        raise SystemExit(f"STOP: {exc}") from None
