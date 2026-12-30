# Play a scene on a K151

**Want to film right now?** [Try the hair scene on your screen](../docs/filming.md). You can change the face, rehearse and record it with a phone without installing firmware.

**Already running the matching RS2 player?** Skip the installer. In desktop Chrome or Edge, open the Studio editor. Choose **Connect** and start with **This line**. Leave **Head movements** off. Run **Preflight**, then choose **Select USB device** and pick your K151. Choose **Load → Start show**. Stay on that tab. Test **Stop** and the robot's touch stop before trying **Whole scene**. Load again for another take.

## Existing installations

D4.1 is a separate player build. The website and desktop ZIP never update a robot. If you already have D2, you can keep using the original small movements. To switch a supported stock installation, keep your original installer and private backup, follow its restore instructions first, verify normal stock startup, then start a new installation with the D4.1 sources. Do not install over a previous RS2 app. For a custom setup use its own recovery path. If your backup or setup is uncertain, stay with the existing player and use preview.

旧版可继续用原来的小动作。原厂机按原安装记录恢复并确认正常后，才可以重新评估安装。定制机请沿用自己的恢复方式，不要覆盖原备份。

旧版では従来の小さな動作を使えます。出荷時のアプリを元の手順で復元し、起動を確認してから新規導入を検討してください。カスタム機では専用の復元手順を使い、バックアップを上書きしないでください。

## Before replacing the stock app

This is an **experimental, local installer**. Its checks have run on simulated flash. Stock installation, USB timing and recovery still need a physical trial. [Playback on one modified unit](../docs/verification.md) used a separate setup. Replacing the active application suspends normal StackChan features until you restore it. Losing power during a write can leave the robot unable to boot. Use a board you can recover.

The supported starting point is an [M5Stack StackChan K151](https://docs.m5stack.com/en/StackChan/) running the stock `stack-chan` application **1.6.0 or 1.6.2**, with 16 MiB flash on the [reference partition layout](../firmware/Director/partitions.csv). The board must also pass live checks. A matching version alone is insufficient. Keep other firmware, protected boards and unknown layouts on desktop preview.

1. Use your own computer and a private local account. Leave free space for at least two 16 MiB snapshots. Keep backups off shared or synced drives.
2. Close Studio's USB connection and every serial monitor. Use a reliable data cable at the base. Keep the robot idle, upright and clear of obstacles. A reboot may move it or reconnect its normal services.
3. Identify the port that appears when you plug it in. On macOS use the new `cu.usbmodem…` entry under `/dev`. On Windows check Device Manager → Ports for the new COM number. Replace `PORT` in the commands with the complete local port name. The tool never chooses a port for you.

## Set up once

Run commands from the source folder containing `device` and `firmware`. The first command works without a board or extra packages.

```sh
python3 -IB device/k151.py
```

For hardware, [build the player from source](../firmware/README.md). Use the directory containing the matching binary and JSON receipt in place of `../build/firmware`. Only use a build you trust. A matching receipt checks integrity and source versions. It cannot establish who produced the files.

New installs accept one [offline-tested application](k151.py). Two clean builds from different source folders on the same Mac produced the same 570,864-byte file with SHA-256 `5859bdba3b3f4d6bbdfb42583f4baff4d637b9cf2d9f96c7313eb88f5a226986`. We have not reproduced it on Windows. If your digest differs, verify the pinned tools, library versions and line endings. With a different valid build, `check --build` still rehearses offline, then exits with an error. Stop there and check the build inputs. A successful offline check does not validate your board. Changing builds does not prevent restoring your original verified installation.

Install the optional [esptool 5.3.1](https://pypi.org/project/esptool/5.3.1/) dependency with Python 3.10 or newer. These setup commands use the package index. Device operations run locally.

**macOS Terminal**

```sh
python3 -m venv "$HOME/.rivet-usb"
source "$HOME/.rivet-usb/bin/activate"
python -m pip install -r device/requirements.txt
```

**Windows PowerShell**

```powershell
py -3 -m venv "$env:USERPROFILE\.rivet-usb"
$python = "$env:USERPROFILE\.rivet-usb\Scripts\python.exe"
& $python -m pip install -r device/requirements.txt
```

On Windows, use `py -3` for the first offline command and replace `python` below with `& $python`. The Windows port format is covered by tests. The hardware workflow still needs a Windows trial.

## Install once

Check the build and rehearse a rollback offline. Then run the installer.

```sh
python -IB device/k151.py check --build ../build/firmware
python -IB device/k151.py install --port PORT --build ../build/firmware
```

The second command resets the board and watches a fresh stock boot for 28 seconds. It checks the chip again, reads and verifies the full flash, then saves a private backup. **Keep the 16-character backup ID.** Press Enter to cancel or type `INSTALL` to replace the application. Leave USB connected. Wait for both flash readback and idle startup confirmation. Then use the Studio steps above.

If you only want a snapshot, run `python -IB device/k151.py backup --port PORT`. This also resets the board. It requests no flash write. The installer always makes its own fresh backup.

## Go back to your original app

Stop playback and disconnect Studio. Run these commands with the ID printed during installation. The first two work offline.

```sh
python -IB device/k151.py history
python -IB device/k151.py audit --id ID
python -IB device/k151.py restore --port PORT --id ID
```

Type `RESTORE` when prompted. The tool confirms the running RS2 app, takes a fresh snapshot, restores the original app region and checks a stock boot. Verify your normal functions afterward.

**Keep the entire private folder** `~/.rivet-studio-k151/ID` or `%USERPROFILE%\.rivet-studio-k151\ID`. Its unencrypted flash image may contain network and account credentials. Never post it with an issue. The snapshot covers controller flash only. It excludes the microSD card, servo memory and cloud data.

## If something stops

- **No write started.** Check the cable, idle state, port and firmware version. Missing runtime evidence or a different layout blocks installation. Keep using desktop preview if checks fail.
- **Write interrupted or startup unconfirmed.** Keep power connected. Use `history` and `audit` on the original installation ID. If the state is `install-readback` and RS2 starts, try normal restore. For a recorded interruption, follow [the recovery procedure](recovery.md).
- **No valid backup, different board or unexpected flash changes.** Stop. Consult [M5Stack's official recovery guidance](https://docs.m5stack.com/en/StackChan/). A factory reinstallation may lose local settings. Never use another owner's backup.
