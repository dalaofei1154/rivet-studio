# Firmware source and dependency notices

The [project MIT license](../LICENSE) covers the original Rivet Studio code. The source package contains the RS2 player, a build driver, offline verification and test substitutes. It includes no stock firmware, flash backup, calibration values from a real board, speech library or third-party development kit.

The [reference partition CSV](Director/partitions.csv) follows the layout used in [StackChan Strider](https://github.com/Yeq6X/stackchan-strider). The comments were rewritten for this application. Keep [Yeq6X's MIT notice](notices/StackChan-Strider.txt) with it.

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
