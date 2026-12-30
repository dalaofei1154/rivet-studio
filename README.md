# Rivet Studio

[简体中文](README.zh-CN.md) · [日本語](README.ja.md) · [Setup and offline ZIP](docs/download.md) · [Filming cues](docs/filming.md) · [Acknowledgments](#acknowledgments)

**Turn your own character into a talking robot.** Start with a drawing. Give it a voice, a blink and a perfectly timed change of heart. Try it in desktop Chrome without a robot or an account.

[Try it in your browser](https://dalaofei1154.github.io/rivet-studio/) · [Download the offline edition](https://github.com/dalaofei1154/rivet-studio/releases/tag/v0.4.0-rc.4) · [Tell us how it went](https://github.com/dalaofei1154/rivet-studio/issues/new?template=first-take.md)

**[▶ Watch the 90-second tutorial](https://dalaofei1154.github.io/rivet-studio/watch/en.html)** · Japanese narration · English subtitles · [Chinese subtitles](https://dalaofei1154.github.io/rivet-studio/watch/zh.html)

[Try the gestures from the film](docs/hardware.md#choosing-the-motion) with the experimental [RS2 D4.1 player](firmware/README.md). Select **Head movements → Performance** when loading a take. Updating the editor alone leaves the firmware unchanged.

[Using Codex or Claude Code? Start here](docs/agent.md)

![Mikan in the desktop preview of Hands Off the Hair](docs/media/hair-en.gif)

## Cast your first scene

For offline use, extract **Rivet-Studio-0.4.0-rc.4.zip** and open **Studio.html**, or [build it from source](docs/download.md).

1. Choose **English** and click **Hands Off the Hair**. After “I just got it done,” you have **1.6 seconds** to pat the air twice. Wait for “Okay, one more pat.”
2. Choose **Use your image** on the home screen, or **Open editor → Import image**. Use a front-facing PNG, JPEG or WebP up to 6 MiB, with eyes open and mouth closed.
3. Fit the three guides over the eyes and mouth. Choose **Test blink → Use character → Play all**. Your drawing now plays the same part with the original voice.
4. **Save** downloads an editable `.rivet.json`. For your second take, switch **Scene** to **The Coronation** in the editor. Hold a paper crown over the same character. Home cards bring back the suggested cast.

To film, choose **Full screen**, start your own camera and press Space. Studio plays a timed script. It does not detect hands or take photos. The live chat demo uses separate software.

## Five scenes to film

| Scene | Your part | Watch for |
| --- | --- | --- |
| [Hands Off the Hair](examples/en/hair.rivet.json) | Pat the air | A sudden change of heart |
| [Access Granted](examples/en/access.rivet.json) | Point toward the red light | Who works for whom? |
| [The Coronation](examples/en/crown.rivet.json) | Hold up a paper crown | A very specific royal pardon |
| [Who Blinked?](examples/en/portrait.rivet.json) | Pose on “one” | The guilty wink |
| [One Last Light](examples/en/night.rivet.json) | Dim a desk lamp | A small light stays on for you |

Film a solo take or step into the pause. The links above open editable project files. [All 15 starters](examples/README.md) come in three languages.

## Make it yours

![The five scene cards on the start screen](docs/media/studio.png)

Open the editor to try **10 scenes, 10 characters and 8 voices**. Every voice covers every built-in script in Mandarin Chinese, English and Japanese. Change the face, adjust a glance, add a nod, or time a light to the last word.

- **Try a sample.** Save [Sprout](studio/media/faces/sprout.webp) to your computer and import it like your own drawing.
- **Change a line.** Record yourself or import a sound file. The 720 built-in speech clips cover the supplied dialogue. Typing new words pauses the old take.
- **Keep a project.** Save a `.rivet.json` and reopen it in this version. Imported pictures and recordings can travel inside that file.

[Editor guide](docs/editor.md) · [Voice credits and inventory](docs/voices.md) · [What we tested](docs/verification.md)

## Play on a robot

**Experimental · M5Stack StackChan K151.** We filmed both scenes on one modified unit with D4.1. The stock installer, recovery and physical touch stop remain unverified. [Test details](docs/verification.md)

Start with **Connect → This line → Preflight** to check encoding locally. Read the [hardware guide](docs/hardware.md) before connecting. Physical playback requires compatible RS2 firmware, built and installed separately. Studio never flashes the board. The desktop ZIP contains no firmware binary.

## Build from source

From the repository root, with Python 3.9+ and no third-party Python packages for the editor.

```sh
python3 -B studio/build.py --output build/Studio.html
```

On Windows use `py -3 -B studio/build.py --output build/Studio.html`. Open the generated file in Chrome. All editor assets are in this repository.

[Studio source](studio/README.md) · [Player source](firmware/README.md) · [Device tools](device/README.md) · [Contributing](CONTRIBUTING.md) · [Release notes](CHANGELOG.md)

## Why we’re sharing this

Rivet Studio grew out of a small part of our Rivet robot framework. We used it to time expressions and movements to dialogue. To let others try it, we added a way to bring in your own drawing, ready-to-play scenes and a browser preview.

This is our first public version. Some things will still feel rough. When you tried your own character, what made you smile? Where did you get stuck? [Tell us in a sentence or two](https://github.com/dalaofei1154/rivet-studio/issues/new?template=first-take.md). We’ll keep updating Studio as we learn from your feedback.

## Acknowledgments

Thank you to Shinya Ishikawa and the [Stack-chan community](https://github.com/stack-chan/stack-chan) for sharing the original robot, and to [M5Stack](https://github.com/m5stack/StackChan) for the K151 hardware and firmware.

- **Inside the robot.** Yeq6X built a four-legged walking base called [StackChan Strider](https://github.com/Yeq6X/stackchan-strider). We reused its flash partition table. We also adapted M5Stack’s amplifier logic and extended ftservo’s driver in the M5Stack board package. [See the three files and what we changed](firmware/NOTICES.md#sources-and-adaptations).
- **On screen.** We studied [IKI](https://github.com/zeikar/iki), [StackChan Face Editor](https://github.com/zziying/stackchan-face-editor) and [Kawaii Home Studio](https://github.com/yossitv/kawaii-home-studio) to learn how to animate a drawing, edit a face and time a gesture. [All seven design references and their creators](studio/THIRD_PARTY_NOTICES.md#design-references).
- **Behind the voices.** Thanks to the Qwen team, MLX Community and MLX Audio contributors for the tools we used to [make the eight voices](docs/voices.md#production-credits-and-reuse). Our [credits](NOTICES.md) also cover the artwork and production tools.

**Built with [OpenAI Codex](https://openai.com/codex/).** Codex helped us write the editor and firmware, debug the robot and prepare these guides. One example came from filming at our desk. The first take played, but the next one wouldn’t start. With Codex, we traced the problem to the way the player checked the robot’s starting pose.

## License and credits

[MIT](LICENSE) covers the project's original code and the rights we can grant in the included scenes and character assets. See [asset credits and third-party terms](NOTICES.md) for generated art, synthetic voices and firmware dependencies. This is an independent project for StackChan owners.
