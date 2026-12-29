# Firmware source and dependency notices

The [project MIT license](../LICENSE) covers the original Rivet Studio code. The source package contains the RS2 player, a build driver, offline verification and test substitutes. It includes no stock firmware, flash backup, calibration values from a real board, speech library or third-party development kit.

## Sources and adaptations

Thank you to the authors who made it possible to build the RS2 player for the K151. These three files show how their work is used.

- **Flash layout.** [Director/partitions.csv](Director/partitions.csv) retains the header and all seven data rows from [StackChan Strider v1.1.0](https://github.com/Yeq6X/stackchan-strider/blob/c3116d3d40cdab4b42cc4666efba65e46b2d21b7/firmware/partitions_stackchan.csv#L3-L10) by Yeq6X. We rewrote the first two comments for the RS2 build and offline checks. The player uses the table as a reference only. The walking mechanism and its controller are outside this release. Keep [Yeq6X’s MIT notice](notices/StackChan-Strider.txt) with the table.
- **Amplifier check.** [Director/amp.h](Director/amp.h) adapts the AW88298 sample-rate table and index calculation from [M5Unified 0.3.1](https://github.com/m5stack/M5Unified/blob/fb20bf98cf73416bf15e004cd4b2237972900f7d/src/M5Unified.inl#L641-L652). M5Unified writes the amplifier configuration. RS2 reads back four registers to check it before playback. [M5Stack’s MIT notice](notices/M5Unified.txt).
- **Servo reads.** [Director/burst_bus.h](Director/burst_bus.h) extends `SCSCL` from FTServo_Arduino as shipped in [M5Stack StackChan-BSP 1.1.1](https://github.com/m5stack/StackChan-BSP/blob/fb5e9f5697803ca64e45fe7ad8eaea3e4100f766/src/drivers/FTServo_Arduino/src/SCSerial.cpp#L118-L155). Our subclass overrides the two-argument `readSCS` method to read buffered bytes in batches. The board library still handles packet framing, validation and writes. See the MIT notices for [ftservo](notices/FTServo_Arduino.txt) and [M5Stack](notices/M5StackChan.txt).

We also consulted [M5Stack’s servo configuration](https://github.com/m5stack/StackChan/blob/94856a77876255ceee36f2a7ffae40f572eeb1f2/firmware/main/hal/hal_servo.cpp#L335-L353) for the serial settings, axis IDs and calibration keys. [RS2](Director/motor.h#L116-L130) reads and checks the board’s stored calibration. See [design references](../studio/THIRD_PARTY_NOTICES.md#design-references) for M5Stack’s Dance app and other performance tools.

## External build inputs

The libraries are installed separately. [dependencies.json](dependencies.json) pins versions and the checksums of the published Arduino library archives and unpacked trees. The file-tree digest sorts path components in case-sensitive order and hashes each relative POSIX path, a zero byte and the raw SHA-256 digest of the file. It excludes Finder metadata.

| Dependency | Use | Terms and attribution |
| --- | --- | --- |
| [M5StackChan 1.1.1](https://github.com/m5stack/StackChan-BSP/tree/1.1.1) | Board definitions, I/O expander and servo transport | [MIT, M5Stack](notices/M5StackChan.txt), [MIT, ftservo](notices/FTServo_Arduino.txt), [MIT, Forairaaaaa](notices/UITK.txt) |
| [M5Unified 0.3.1](https://github.com/m5stack/M5Unified) | Display, touch, internal I²C and speaker | [MIT, M5Stack](notices/M5Unified.txt) |
| [M5GFX 0.3.1](https://github.com/m5stack/M5GFX) | StackChan detection, RGB565 display and built-in font | [MIT, M5Stack](notices/M5GFX.txt), [Adafruit font notice](notices/Adafruit-glcdfont.txt), [MIT, Matthew Rodusek](notices/Result.txt) |
| [Arduino-ESP32 3.3.11](https://github.com/espressif/arduino-esp32/releases/tag/3.3.11) | ESP32-S3 core, hardware USB CDC and runtime | The core package declares LGPL-2.1-or-later. See the [Arduino-ESP32 license](https://github.com/espressif/arduino-esp32/blob/master/LICENSE.md). |
| [ESP-IDF 5.5.5](https://github.com/espressif/esp-idf/tree/v5.5.5) and linked components | ESP32-S3 support, FreeRTOS, partition, device and flash APIs | See [Espressif's license](https://github.com/espressif/esp-idf/blob/v5.5.5/LICENSE) and the individual component notices. Some components and prebuilt libraries have distinct terms. |
| [Arduino CLI 1.6.0](https://github.com/arduino/arduino-cli), Espressif Xtensa tools 2601 and esptool 5.3.1 | Separate local build tools | Follow the terms of each upstream tool. These executables are not included. |

## Before sharing a binary

This is a source-only distribution. A locally compiled application links additional code and data. The notices above identify direct dependencies and selected nested components. They are not a complete redistribution bundle for the linked application.

Before distributing a linked image, review the final linker map and exact toolchain packages, preserve applicable notices and license texts, check third-party binary terms, and provide the corresponding library sources and relinking materials required by the applicable [LGPL 2.1 provisions](https://spdx.org/licenses/LGPL-2.1-only.html). Review the actual distribution method before shipping. Keep the build folder, compiled application, merged image and all device backups out of a source or desktop release.
