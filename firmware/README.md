# RS2 player for M5Stack StackChan K151

**You can make your first film without installing anything on the robot.** Open Studio on a computer and [film the screen](../docs/filming.md). This folder is for people who want to build the optional USB player.

| Your starting point | Next step |
| --- | --- |
| No robot, another model or a custom application | Stay in desktop preview. [Check compatibility](../docs/hardware.md). |
| An RS2 player already running on a K151 | Go to [First take](#first-take). No firmware update required for a basic rehearsal. |
| A stock K151 and a way to recover it | Read the [device guide](../device/README.md) before making a build. The installer checks a narrow set of stock versions and layouts. |

**Experimental.** The source was compiled on macOS and tested with simulated peripherals. We filmed [two scenes on one modified K151](../docs/verification.md) with D4.1 using a separate installation path. Stock installation and recovery, touch stop and the limits of physical travel and timing still need a supervised trial. The player replaces the running application. Its regular features are unavailable until you restore that application.

## First take

1. Put the robot on a stable surface with room for the head and cable. Use a USB **data** cable. Quit any other program using that serial port.
2. In the editor in desktop Chrome or Edge, select **Connect → This line**. Leave **Head movements** unchecked. Click **Preflight**. This checks the encoding locally.
3. Click **Select USB device**. Select your own K151 and wait for the RS2 handshake. If it fails, disconnect and check the installed application.
4. **Load** puts the take in temporary memory. Keep the tab visible. **Start show** starts it. Check the picture, sound and lights. Test **Stop** and a tap on the robot's screen in separate takes. Check that it actually stops. Reload for each take.
5. Try a whole scene with motion off. If you later enable movement, clear hands and props away from the pivot. A downward cue may be skipped when the head is already at the lower limit. Never force the head into position.

The browser cannot install this player. A stock Dance application and the older FILM1 protocol cannot accept RS2 clips.

## Build without a robot

Run all commands from the repository root, the folder containing `firmware` and `device`. Leave USB disconnected. Use Python 3.9+ for the build and checks. Hardware maintenance separately requires Python 3.10+. Windows examples use PowerShell. Windows compilation and hardware behavior have not been tested.

### 1. Check the source

Only Python is needed for the first command. The optional second command compiles the actual playback loop against a fake clock, screen, speaker, touch sensor and servo bus. It requires a C++17 compiler such as Clang or GCC.

```sh
python3 -IB firmware/check.py
python3 -IB firmware/tests/run.py
```

On Windows use `py -3` in place of `python3`. Pass `--cxx g++` if that is the name of your C++ compiler. The first command checks the reference partition layout and synthetic startup records. It reads no board backup. To test extra clips, append their local `.rs2` paths to the second command. Clang and GCC users with sanitizer support can add `--sanitize`.

### 2. Prepare dependencies once

Skip this step if you already have the exact [pinned versions](dependencies.json). Otherwise install [Arduino CLI](https://docs.arduino.cc/arduino-cli/installation/) **1.6.0** and use the commands below. This is the online step. The ESP32 platform includes large development tools. These commands use the CLI's standard data folder and sketchbook. If you already use different versions for another project, keep that setup and use a separate CLI environment. The commands refuse to overwrite other versions.

```sh
arduino-cli version
arduino-cli core update-index --additional-urls https://espressif.github.io/arduino-esp32/package_esp32_index.json
arduino-cli core install esp32:esp32@3.3.11 --no-overwrite --additional-urls https://espressif.github.io/arduino-esp32/package_esp32_index.json
arduino-cli lib update-index
arduino-cli lib install --no-deps --no-overwrite M5StackChan@1.1.1 M5Unified@0.3.1 M5GFX@0.3.1
```

The build uses the three M5 libraries above. IR and NFC examples have additional dependencies which the player does not use. To prepare offline, take those three official ZIPs and their SHA-256 values from [dependencies.json](dependencies.json), verify them, and extract them under one folder. Name the immediate subfolders `M5StackChan`, `M5Unified` and `M5GFX`, each with its own `library.properties`. The ESP32 platform and CLI must already be installed. Avoid Git checkouts with different line endings. The builder verifies the complete library file trees.

### 3. Compile offline

Use the directory that contains the three library folders as `--libs`. The examples use the default sketchbook. `arduino-cli config dump` shows the configured `directories.user` and `directories.data` locations. For a separate platform installation, add `--data` and its data directory. Use a new output folder for a new build.

**macOS Terminal**

```sh
python3 -IB firmware/build.py --libs "$HOME/Documents/Arduino/libraries" --work ../build/rs2-work --out ../build/firmware
python3 -IB firmware/check.py --app ../build/firmware/Director-RS2-app.bin --receipt ../build/firmware/Director-RS2-app.json
python3 -IB device/k151.py check --build ../build/firmware
```

**Windows PowerShell**

```powershell
$libs = Join-Path ([Environment]::GetFolderPath('MyDocuments')) 'Arduino\libraries'
py -3 -IB firmware/build.py --libs $libs --work ../build/rs2-work --out ../build/firmware
py -3 -IB firmware/check.py --app ../build/firmware/Director-RS2-app.bin --receipt ../build/firmware/Director-RS2-app.json
py -3 -IB device/k151.py check --build ../build/firmware
```

The build exports just the app and its JSON receipt. The receipt records the exact source hashes, tool versions, full-file hash and embedded image digest. A matching receipt cannot prove who supplied it.

**Expected result for this release** — 570,864 bytes and whole-file SHA-256 `5859bdba3b3f4d6bbdfb42583f4baff4d637b9cf2d9f96c7313eb88f5a226986`. Two clean builds in different folders on the same Mac produced identical files. If your digest differs, the device tool allows an offline rehearsal only and reports a failed release check. Check your tool versions and library files. Do not change the installer's expected digest to get past this check.

The last command rehearses both application slots with generated flash contents. It uses no real device and opens no port. The intermediate `rs2-work` folder is disposable. Arduino may generate a bootloader, partition table and merged image there. **Do not use these intermediate files on a robot.**

## Installation and recovery boundary

**Never write the app to address zero, erase the whole flash, or use the Arduino IDE Upload button.** Standard uploading can replace the bootloader, partition map or startup selector. NVS contains calibration specific to one unit.

Use the [separate device guide](../device/README.md) for the precise supported stock versions, backup, explicit confirmation and return path. Keep your own verified full backup and its ID private. Losing power during a write can prevent startup. Stop on an uncertain board identity, changed partition map, missing backup or unconfirmed running application. Never borrow another unit's calibration or backup.

If you need to return to stock, use the matching installation record and its documented restore path. Interrupted writes need the separate recovery procedure. A normal reset, closing the browser or loading a different scene cannot restore the previous app.

## Playback and diagnostics

- Each show is limited to **40 seconds or 4 MiB**, whichever comes first. The browser packs a 320 × 240 RGB565 image at 10 frames per second, lights, optional head cues and 16 kHz mono PCM16 audio. Use a shorter take if it exceeds either limit.
- Head movement is optional. The D4.1 player supports [per-take amplitudes](../docs/hardware.md#choosing-the-motion). A legacy GO uses the local starting reference. The centering profiles use the yaw origin read from this unit and allow one pre-roll adjustment for yaw cues, only after Start. Cues are at least 2 seconds apart with 1.8 seconds left after the last one. Torque is limited to the smaller of the existing limit and 55%. Larger cues require extra time for the return. The actual angle can fall short of the target.
- With both axes healthy, stationary and in range, a downward cue within one tick of the pitch floor is skipped. The picture, lights and audio continue. The player sends `RS2 SKIP 2 LOWER_LIMIT` without a servo command or a movement receipt. Other range errors, bad feedback, missing calibration for movement, a touch stop and a missing heartbeat still interrupt a show.
- A show uses only temporary memory. The last displayed frame can remain visible. The application has no recording, camera, Wi-Fi or cloud feature. Use trusted local USB software. The serial protocol is unencrypted and unauthenticated.
- Check [wire protocol and fault handling](PROTOCOL.md) for timing and receipts, [dependency notices](NOTICES.md) for reuse conditions and [the build driver](build.py) for the required flags. This source package includes no distributable board image.
