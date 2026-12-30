# Rivet Studio · verification scope

## Small-motion regression and follow-up

On the same custom unit D2 later aborted playback on a stationary first leg (8 frames) and a stationary return after two short legs (15 frames). Both faults are covered by host tests with simulated readings. The exact frame of a stop varies with motor timing. A D3 retake with the added shell removed played the complete clip. The operator observed both a shake and a nod. The video showed that both gestures were subtle and came early.

D4 added independent amplitude controls but rejected the first shake of a 64-frame take. In a replay with the exact encoded clip, a measured pitch one tick below the software floor passed preflight, then failed the horizontal cue at frame 14. Changing only the starting pitch by one tick allowed the same clip to finish. D4.1 applies the same measurement tolerance to both checks. Commanded pitch targets still respect the original floor. Simulated turn endpoints, including 128°, do not establish real-world travel. The custom installation path does not validate the stock installer.


**D4.1 field result** — We filmed the custom rice scene and the three-line hair preset on the same modified K151 without an added shell. The shake and nod were visible in the first take. The shots use adjusted cues and Studio audio. The app built from these sources matched the filmed build byte for byte. The original application was restored using a separate private procedure. This test establishes neither precise travel nor stock restoration.

**Offline release checks** — A replay of the encoded rice scene at yaw −7 and pitch −1 ticks finished all 64 frames with both gestures in the host simulator. The tests cover repeated takes, low-motion stalls, load faults, stop handling, timing, and simulated app restoration in both slots. Chrome tests use simulated USB. An older player without custom angles can cancel the load and return to idle without a GO command.

The results below include earlier candidate tests. The physical run used a diagnostic page. It did not exercise the new home-screen image shortcut or the public installation tools.

## Four consecutive takes on one modified K151

The operator used desktop Chrome and the D2 revision of the RS2 player. Starting yaw was 25 to 30 encoder ticks from the reference, outside the older player’s start window. All four takes reached the end. The operator confirmed picture and sound.

| Take | Frames reported | Motion feedback |
| --- | ---: | --- |
| 1 | 86 | Up and back. One downward cue skipped. |
| 2 | 94 | Up and back. One downward cue skipped. |
| 3 | 57 | All three segments of a shake fell short. One downward cue skipped. |
| 4 | 94 | Nod and upward tilt both returned. No skipped or short segments. |

Footage of the fourth take, **Access Granted** in Japanese, showed a red-to-blue lighting change and two similar upward movements. The encoder reported a rise of 13 ticks each time. The take began where the previous shake left the head. It did not test repeated shakes or a separate downward cue. A completed show can include limited movement.

This run used a custom installation path. It establishes neither stock-device recovery nor live conversation, gesture recognition or everyday companion behavior.

## Desktop

The editor was built on an Apple silicon Mac running macOS and exercised in a clean, offline desktop Chrome profile. The browser tests mute speaker output and block real USB and microphone access. A playable audio buffer confirms decoded samples. It cannot tell you whether the delivery sounds natural.

| Check | Scope |
| --- | --- |
| Package | Python standard-library build and an offline HTML file opened from disk. No separate runtime, voice server or network request for playback. |
| Media | All 720 source FLAC files and their embedded counterparts were checked by hash. Decoding each source returned the original mono PCM. |
| Featured shows | Five scenes in three languages, including the actor and voice, a timed gap, replay, editing and offline encoding. Each starter project can be checked against its preset. |
| Full catalog | The browser tests cover all 10 scripts × 8 voices × 3 languages. The cast tests check the ten built-in faces separately. These counts refer to presets and encoding. |
| Editing | Image import, line replacement, save and reopen, full-screen retake, preflight and simulated serial responses. |
| Layout | Desktop viewport checks include 1280 × 720, 1366 × 768 and 1440 × 900. Previewing a viewport on one computer cannot validate another OS. |

## Player and installation tools

The K151 receiver compiled from source with the [pinned toolchain](../firmware/dependencies.json). The offline installer verifies the exact D4.1 build digest. A passing simulation with a different digest fails the release check. The player’s C++ loop ran with simulated USB, clock, display, amplifier, motor and touch interfaces. A browser-generated stationary line and all 15 featured shows were exercised. The lower-stop checks verify that unavailable downward motion is counted separately. The installation tool's transaction tests use synthetic flash with a header modeled on the player image and simulated startup messages. They verify both slots in that model. A stock header or boot log may differ even on a named version.

A separate [receipt check](../firmware/PROTOCOL.md#receipts) deleted the first movement report from each of 60 simulated takes with movement. The browser rejected 48. In 12 takes of **Access Granted**, the remaining nod report also fit a valid single-leg nod. This test deliberately removed reports. We have no measured USB loss rate. Watch the actual gesture when reviewing a take.

## Retakes

The host loop tests repeat 20 takes per side without resetting the simulated pose. They check offsets at the limit, values just outside the limit and changes after GO. The browser retake test uses an in-memory serial port. It checks the three most recent take summaries, the idle handshake after an early POSE rejection and failures that must close the port. It checks that the browser never starts a second take on its own.

## Still needs a person

- A MacBook, a Windows PC and optional Edge testing on those systems. The same browser file is intended for both platforms. Only the Mac desktop Chrome run is reported here.
- Naturalness and pronunciation of the recordings, microphone prompts, speaker volume and camera exposure.
- Stock K151 installation and restoration using the supplied tools, touch stop, repeated shakes, downward travel, measured USB timing, brightness and audio / picture synchrony.
- Whether someone can film a take they like without coaching.

## Reproduce the checks

From the repository root on macOS, using a clean build directory

```sh
python3 -B studio/build.py --output build/Studio.html
python3 -B tools/check.py --html build/Studio.html
python3 -B tools/package.py --out dist
python3 -IB firmware/check.py
python3 -IB device/k151.py
python3 -IB device/test_device.py
```

For Windows, use `py -3` in place of `python3`. See the [browser tests](../studio/README.md), [receiver tests](../firmware/README.md) and [hardware boundaries](hardware.md) for optional dependencies. None of the checks above needs a robot.
