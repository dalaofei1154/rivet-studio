# RS2 USB protocol

[Studio encoder](../studio/src/rs2.js) · [Receiver](Director/director.cpp) · [Payload validator](Director/format.h) · [Servo guards](Director/motor.h)

The browser opens the user-selected USB serial port at 115200 baud. Text lines use ASCII and a newline. Outside a binary upload the receiver ignores carriage returns. The USB vendor filter and handshake establish compatibility only. They do not authenticate a device or client. Use one trusted host at a time.

## One take

| Host | Receiver | Meaning |
| --- | --- | --- |
| `RS2 HELLO` | `RS2 K151 V1` | Idle player passed startup checks. |
| `RS2 LOAD <bytes> <crc32-hex>` | `RS2 ACK 0` | Buffer allocated. No playback yet. |
| Up to 2,048 raw bytes | `RS2 ACK <cumulative-bytes>` | Send one block, then wait for the matching cumulative count. Only the last block may be short. |
| Last block | `RS2 READY <frames> <planned-cues>` | CRC-32 and the complete payload passed. No extra ACK follows. |
| `RS2 GO` | `RS2 PLAYING` | Start requested, pose and audio checks completed. |
| `RS2 PING` | No acknowledgement | Studio sends these about every 290 ms during playback. |
| `RS2 STOP` | `RS2 STOPPED <frames> <issued> <partial>` | Cancel a prepared or active show. Check the hardware. |

During upload all incoming bytes belong to the announced binary payload. Do not insert text commands. Cancel by ceasing transmission or touching the display. Inactivity during upload expires after 2.5 seconds. A prepared clip expires after 120 seconds. A playing clip stops after 1.2 seconds without a heartbeat, subject to the current I/O call completing. Touch, disconnect and browser stop are software safeguards. Their physical latency has not been measured. No take is automatically replayed.

### Optional motion profiles in D4.1

After the last block, the player announces `RS2 CHECK D3` and `RS2 CHECK D4` before READY. These are capability markers, not proof of a specific patch version. The payload and original GO are unchanged. Use exactly one start command per explicit user request.

- `RS2 GO` uses local 5° gestures. With D3 support, `RS2 GO HOME` adds pre-roll yaw centering and `RS2 GO WIDE` adds a 7° shake and 12° turn.
- With D4 support, `RS2 GO ACT <turn> <shake> <nod>` takes integer degrees in that order (5–128, 5–30 per side, 5–20). Up and down stay at 5°. The player checks calibration and time for each cue, including return. For ACT, allow ceil(distance × 1300 / 160) ms plus 700 ms for a shake or 600 ms otherwise. Distance is floor(degrees × 16 / 5) ticks multiplied by four for a shake or two otherwise. The payload minimum times still apply.
- HOME, WIDE and ACT only center for horizontal cues. A deviation of 9–48 ticks allows one correction. A smaller deviation needs no pre-roll. A larger one fails the pose check. `RS2 CHECK HOME <start> <goal> <rest> <reason>` reports absolute ticks before START. If the correction falls short, the player can suspend horizontal movement. Wait for PLAYING before sending heartbeats.
- If ACT is unavailable, cancel the prepared clip with STOP. Verify STOPPED and an idle HELLO before accepting a new load. Do not send GO automatically. PROFILE, TIMING and ALIGN indicate invalid parameters, insufficient time or a failed alignment.

### Payload

All integers are little-endian. CRC-32 is the usual reflected CRC-32 used by Python's `zlib.crc32`, over the entire payload. The first eight bytes contain the four ASCII bytes `RVS2`, a 16-bit frame count from 1 to 400, and a 16-bit motion flag of 0 or 1. The total payload is at most 4 MiB.

Each frame starts with three LED channel bytes in the range 0–152, one gesture byte and a 32-bit span count. Gesture codes are 0 for no cue, 1 for up, 2 for down, 3 for left, 4 for right, 5 for nod and 6 for shake. All nonzero codes require the motion flag. There must be at least 20 frames between cues and 18 frames from the last cue to the end, counting the cue frame.

Each span has a 32-bit pixel offset, a 16-bit nonzero pixel count and that many RGB565 pixels. At most 12,000 ordered, non-overlapping spans are allowed per frame. Offsets refer to a 320 × 240 row-major screen. The first frame covers all 76,800 pixels. Subsequent frames only change the listed pixels. The audio tail is 1,600 signed little-endian 16-bit mono samples for every frame.

### Receipts

An updated player may emit an informational `RS2 CHECK` line between GO and the normal response. Wait for PLAYING or the final error. Older V1 players omit these lines.

- `RS2 CHECK START <x> <y> <ref>` reports yaw and pitch offsets and a yaw return reference, in encoder ticks relative to the calibrated working origin. For the original GO, the yaw start limit is ±32 ticks. The return reference stays within ±24 and the absolute yaw targets stay within ±40. The first yaw step is limited to 16 ticks for a 5-degree cue. A fresh yaw reading outside the start limit at a yaw cue also cancels the take. A START line alone does not confirm playback.
- `RS2 CHECK CAL`, `RS2 CHECK TOUCH_BEFORE`, `RS2 CHECK TOUCH_AFTER` and `RS2 CHECK OFFSET <x> <y>` describe pre-play failures.
- `RS2 CHECK ARM <fault> <axis> ...` includes two groups of ten raw fields, yaw first and pitch second. Each group contains reason, communication result, register, movement flag, velocity, torque, voltage, temperature, peak load and status. Unavailable readings may be −1.
- Only an exact `RS2 ERROR POSE 0 0 0` while waiting for PLAYING permits Studio to discard the load and request HELLO on the existing connection. The user can load again after the idle reply. No GO is retried. A missing or inconsistent idle reply closes the connection.

- `RS2 STEP <operation> <start> <rest> <reason> <peak-load>` reports one leg of a gesture. Operation is the wire gesture code minus one. Start and rest use raw servo ticks. Reasons 1, 2 and 9 mean reached, partial and early reversal respectively. Reason 3 counts as partial only after a verified stationary low-effort release. In that case later cues on the affected axis report `RS2 SKIP <gesture> AXIS_REST`. Unverified releases and other faults end the take. One gesture can have multiple legs.
- `RS2 SKIP 2 LOWER_LIMIT` reports a downward cue with fewer than two ticks left at a valid pitch floor. It has no STEP. Unhealthy, moving or out-of-range axes are never treated as a successful skip.
- `RS2 DONE <frames> <issued> <partial> [<skips>]` counts actual gesture starts and partial legs separately. The last field appears only when nonzero. Compare issued plus skips with the planned count, and also count the individual skip reports. The frame count is a software receipt. Check the actual movement, brightness and audio alignment in the recording.
- `RS2 ERROR <reason>` may include counters. POSE, RANGE, MOTION, FEEDBACK and POWER require inspection before retrying. Try a new load without motion only when the hardware is safe and idle. AMP, AUDIO and SHORT_AUDIO indicate playback problems. DATA, UPLOAD, EXPIRED, MEMORY, LATE, TIMEOUT, HEARTBEAT and INCOMPLETE mean no complete take was confirmed. BUSY, PROBE and STATE indicate a failed query or an unexpected command.

**A limit of V1 feedback.** A nod can legitimately have one or two legs. STEP contains no leg number or total. If the first STEP of a two-leg nod is lost, the remaining STEP may look like a complete one-leg nod. DONE counts gesture starts, so it cannot resolve that ambiguity. Use the recording to check the actual gesture. See the [offline tests](../docs/verification.md).

### Maintenance only

A separate, explicit `RS2 PROBE` while idle returns `RS2 K151 V1 IDLE <address> <device-id> <image-digest>`. Fields are lowercase hex with 8, 12 and 64 digits. The address comes from [the running partition](https://docs.espressif.com/projects/esp-idf/en/stable/esp32s3/api-reference/system/ota.html), which can differ from the configured startup selection. The unique device ID is the factory base MAC. Treat the reply as private and never post it in a bug report. Studio's normal handshake does not request the ID.

The [partition API](https://docs.espressif.com/projects/esp-idf/en/stable/esp32s3/api-reference/storage/partition.html) verifies and returns the embedded image digest, the last 32 bytes of the built app. The local receipt records this as `image_sha256`. Its `sha256` field covers the whole file, including that digest. No command changes calibration, selects a boot partition or installs a firmware image.
