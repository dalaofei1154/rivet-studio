# Recover an interrupted K151 application write

Use this only after an interrupted install or rollback. A board that completed installation and still responds should use [normal restore](README.md#go-back-to-your-original-app). Quit Studio and other USB clients first.

1. Keep the original backup folder intact. On the original computer, run `python -IB device/k151.py history` and `python -IB device/k151.py audit --id ID`. Use the original installation ID, even if a later snapshot exists. Eligible stages are `installing`, `install-readback`, `restoring` and `restore-readback`.
2. Once the writing process has stopped, use [M5Stack's download mode](https://docs.m5stack.com/en/StackChan/). Keep the USB data cable connected. Hold RST beside the microSD slot for about three seconds and release when the green indicator lights. Check the port again.
3. Run the command below with that exact port and original ID. On PowerShell substitute `& $python` for `python` as in the [setup steps](README.md#set-up-once).

```sh
python -IB device/k151.py recover --port PORT --id ID
```

Type `RECOVER` only if the ID is correct. The tool makes an additional private snapshot. It writes the original app region only if needed. Keep power connected until the command ends. Check the stock startup result and your usual functions.

If a check fails, preserve the files and stop. Seek [vendor guidance](https://docs.m5stack.com/en/StackChan/) before changing anything else. A factory reinstallation is a separate operation and can lose configuration. Share only the stage and a sanitized error. Keep flash files, serial logs and IDs private.

## What is checked

- The host uses one manually selected native USB Serial/JTAG port and the [esptool Python API](https://docs.espressif.com/projects/esptool/en/latest/esp32s3/esptool/scripting.html). It refuses protected devices. It reads the eFuse base MAC locally, stores a salted digest for matching and disables automatic write retries. No raw identifier or boot log is saved.
- The [M5Stack layout](https://github.com/m5stack/StackChan/blob/94856a77876255ceee36f2a7ffae40f572eeb1f2/firmware/partitions.csv) must match the entire reference sector. The selector must contain an unambiguous, confirmed application. [ESP-IDF can boot a fallback](https://docs.espressif.com/projects/esp-idf/en/latest/esp32s3/api-reference/system/ota.html), so installation also checks a fresh boot offset, project, version, ELF digest prefix, app startup and live stock markers. It rejects contradictory OTA messages. Normal restore checks an idle RS2 reply for the running app's slot, embedded image digest and chip identity.
- The installer changes only the beginning of the selected app, rounded up to the 16 KiB write block. It leaves the bootloader, partition table, OTA selector, second app and data partitions alone. Sector replacement is in place and can be interrupted. The installer checks the full flash against the intended result before rebooting.
- Recovery starts directly in ROM download mode because a damaged application may have no runtime response. It requires the matching transaction, chip, layout and unchanged selector. Each affected 256-byte page must match its original or staged contents, or be fully erased. Partial pages with unknown bytes stop recovery. Remaining flash must match the archive except for current NVS and crash logs, which are preserved.
- Passing readback establishes byte equality before reboot. A separate check looks for a working application. Neither check establishes physical behavior, motor safety, sound quality or the success of a particular scene.

## Reproduce the offline checks

Run `python3 -IB device/test_device.py` with the standard library. The tests use simulated chips and temporary files. With the optional USB dependency installed, run `python -IB device/test_adapter.py --build ../build/firmware` to exercise the actual esptool writer against an in-memory chip. The test blocks serial discovery and opening ports. Omit `--build` to use a synthetic app. No third-party flasher, stub or firmware binary is bundled in this directory. [esptool](https://pypi.org/project/esptool/5.3.1/) is distributed separately under GPL-2.0-or-later.
