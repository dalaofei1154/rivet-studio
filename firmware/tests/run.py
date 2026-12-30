"""Host-only tests of the RS2 receiver. All device and clock APIs are substituted."""
import argparse
import os
from pathlib import Path
import shutil
import struct
import subprocess
import tempfile

HERE = Path(__file__).resolve().parent
SOURCE = HERE.parent / "Director"


def clip(count, actions=()):
    """An original silent fixture: first frame in two spans, then one pixel per frame."""
    schedule = dict(actions)
    data = bytearray(struct.pack("<IHH", 0x32535652, count, bool(schedule)))
    for i in range(count):
        data += struct.pack("<BBBBI", 15, 30, 45, schedule.get(i, 0), 2 if not i else 1)
        if not i:
            for start in (0, 38400):
                data += struct.pack("<IH", start, 38400) + bytes(38400 * 2)
        else:
            data += struct.pack("<IHH", i, 1, i)
    return data + bytes(count * 3200)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--work", type=Path, help="Parent for temporary files")
    parser.add_argument("--cxx", default=os.environ.get("CXX", "c++"), help="Clang or GCC C++17 driver")
    parser.add_argument("--sanitize", action="store_true", help="Enable compiler ASan and UBSan")
    parser.add_argument("clips", type=Path, nargs="*", help="Additional RS2 payloads encoded by Studio")
    args = parser.parse_args()
    if args.work:
        args.work.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="rs2-host-", dir=args.work) as temp:
        work = Path(temp).resolve()
        # Copy the real production sources verbatim. Only external platform headers are stubbed.
        for entry in ("director.cpp", "format.h", "motor.h", "amp.h", "preserve.cpp"):
            shutil.copyfile(SOURCE / entry, work / entry)
        for entry in ("Arduino.h", "M5Unified.hpp", "M5StackChan.h", "nvs.h", "esp_mac.h",
                      "esp_ota_ops.h", "esp_partition.h", "esp_core_dump.h", "esp_attr.h",
                      "drivers/PY32IOExpander/PY32IOExpander.hpp", "burst_bus.h"):
            stub = work / entry
            stub.parent.mkdir(parents=True, exist_ok=True)
            stub.write_text("// Host stub with interfaces in tests/loop.cpp\n", encoding="utf-8")
        builtins = []
        for name, data in {
            "first": clip(30, [(0, 3)]),
            "still": clip(1),
            "all": clip(120, [(i * 20, i + 1) for i in range(6)]),
            "limit": clip(400, [(382, 5)]),
            "fish": clip(64, [(2, 6), (34, 5)]),
            "emphasis": clip(64, [(14, 6), (45, 5)]),
        }.items():
            file = work / (name + ".rs2")
            file.write_bytes(data)
            builtins.append(file)
        binary = work / ("host.exe" if os.name == "nt" else "host")
        cmd = [args.cxx, "-std=c++17", "-Wall", "-Wextra", "-Werror",
               "-DM5GFX_AUTODETECT_TEST_CORES3_NO_CAMERA", "-DPY32IOEXPANDER_STATUS_API=1",
               "-I", str(work), str(HERE / "loop.cpp"), "-o", str(binary)]
        if args.sanitize:
            cmd += ["-fsanitize=address,undefined", "-fno-omit-frame-pointer", "-fno-sanitize-recover=all"]
        env = dict(os.environ, TMPDIR=str(work), TEMP=str(work), TMP=str(work))
        subprocess.run(cmd, check=True, env=env)
        clips = [p.resolve() for p in args.clips]
        if any(not p.is_file() or not 8 <= p.stat().st_size <= 4 * 1024 * 1024 for p in clips):
            raise SystemExit("Invalid RS2 file or size")
        subprocess.run([str(binary), *map(str, builtins + clips)], check=True, env=env)
        print(f"Passed {len(builtins)} generated clips and {len(clips)} additional clips. No device accessed.")


if __name__ == "__main__":
    main()
