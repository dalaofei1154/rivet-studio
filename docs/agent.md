# Use Rivet Studio with Codex or Claude Code

[日本語](agent.ja.md) · [简体中文](agent.zh-CN.md) · [Studio](../README.md)

Open the **source repository** in your coding assistant. The offline ZIP is enough to make a film. You need the source to change how the player works. Pick one task below and paste the prompt.

## 1. Make a talking character on a computer

> Build Studio locally and verify the result. Help me start a blank project, drop in my drawing, check both eyes and the mouth, and add my audio. Set a blue head shake at the start and a smiling amber nod halfway through. Save a copy and reopen it to verify both cues. Stay offline and leave USB alone.

From the repository root, with Python 3 installed, run the following commands. On Windows substitute `py -3` for `python3`.

```sh
python3 -B studio/build.py --output build/Studio.html
python3 -B tools/check.py --html build/Studio.html
```

Open **build/Studio.html** in desktop Chrome. A typed line needs a recording for lip movement. One line can contain several sentences and keyframes. For a three-line example open [the Japanese hair scene](../examples/ja/hair.rivet.json). Choose the whole work to include all three lines. Keep saved projects private if they contain personal art or recordings. [Editor guide](editor.md)

## 2. Play on a K151

> Read docs/hardware.md, firmware/README.md and device/README.md. Run only the offline checks below. Identify the information you still need from me, the supported installation path and how to restore my original application. Do not connect to or reset hardware.

```sh
python3 -IB device/k151.py
python3 -IB firmware/check.py
python3 -IB firmware/tests/run.py
```

The last test needs a C++ compiler. These are simulations. They cannot confirm the condition of your board.

| Current setup | Next step |
| --- | --- |
| Compatible RS2 already installed | [Try one line](../firmware/README.md#first-take) with movement off. Preflight, select your own USB device, load, then start. Load again for each take. Switching scenes needs no firmware change. |
| Stock K151 | The [experimental installer](../device/README.md) targets stock `stack-chan` 1.6.0 or 1.6.2 with 16 MiB flash, the reference partition layout and live checks. [Build the player from source](../firmware/README.md) and verify the build receipt first. The browser cannot flash it. |
| Custom firmware, different model or uncertain setup | Keep the installed application. Follow the integration path below. |

Before an attended install, confirm stable power, the exact port and how to return. The installer verifies a fresh backup before asking for `INSTALL`. Keep the entire private backup folder and its 16-character ID. To restore, stop the show, disconnect Studio, then follow [history → audit → restore](../device/README.md#go-back-to-your-original-app) with that ID. Verify a normal boot. If checks fail, stop and keep the backup. Never publish a dump or overwrite the whole flash with an app image. [What was tested on hardware](verification.md)

## 3. Keep your robot's existing brain

> Inspect my robot's source and the Studio renderer. Identify the display format, available memory, frame timing and audio callbacks. Propose the smallest display-only adapter. Demonstrate a blink, a smile and mouth movement in a simulator. Keep my chat loop intact and leave servos, USB and firmware untouched. Tell me what remains device-specific.

Start with [the component detector](../studio/src/locate.js) and [the portrait renderer](../studio/src/actors.js). Check the two eye boxes and mouth box manually. [The timeline](../studio/src/story.js) samples expressions, blinking and the recorded audio envelope. [The encoder](../studio/src/rs2.js) renders a 320 × 240 RGB565 frame every 100 ms and packages audio and cues for [RS2](../firmware/PROTOCOL.md).

For a fixed performance, adapt the rendered frames to your display first. For live chat, drive the mouth from your robot's speech and map its emotions to the renderer. A saved .rivet.json is an editor project. It cannot by itself replace your robot's display driver or respond to live speech. Verify orientation, colors, memory use and continued chat before adding lights or motion.
