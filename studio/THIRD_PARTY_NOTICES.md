# Editor dependencies and credits

The Studio bundle uses project JavaScript, HTML, CSS, original interface drawings, portraits and rendered speech. It contains no third-party JavaScript package, remote font, speech engine, model weights or browser executable. The [project license](../LICENSE) is reproduced in the generated HTML. Check [NOTICES.md](../NOTICES.md) in the source distribution or CREDITS.txt in the desktop ZIP for the scope of asset permissions. Your own recordings, artwork and collaborators' work keep their own terms.

## What you need

| Stage | Dependencies | What is distributed |
| --- | --- | --- |
| Open the HTML | Desktop Chrome with Canvas, Web Audio and FLAC decoding. Optional MediaRecorder for recording and Web Serial for K151. | The browser provides these APIs. No plug-in is needed. |
| Build | Python 3.9+ standard library. No pip packages. | The build script reads this directory and emits one file. Python is installed separately. |
| Browser tests | Tested with Node.js 24, [Playwright 1.62.1](https://github.com/microsoft/playwright) ([Apache-2.0](https://github.com/microsoft/playwright/blob/main/LICENSE)) and locally installed Chrome. | The test scripts are source only. Install the test tools separately. |
| Hardware option | A compatible receiver. See [firmware notices](../firmware/NOTICES.md). | The editor contains the host-side RS2 encoder. Firmware and device tools are separate. |

## Artwork and dialogue

- We prepared Rivet’s three face plates and five mouth references from our earlier AI-assisted character artwork. Almond is drawn with Canvas. Eight additional fictional portraits were created with OpenAI image generation for this project and converted to WebP using [sharp](https://github.com/lovell/sharp). The editor ships the images and does not require sharp.
- [The dialogue credits](../docs/voices.md) cover Qwen3-TTS, MLX Audio, pronunciation checks and the 720 synthetic clips. [The inventory](../docs/voice-inventory.csv) lists audio file hashes and decoded PCM hashes.
- [SoundFile](https://github.com/bastibe/python-soundfile) 0.14.0 and [libsndfile](https://github.com/libsndfile/libsndfile) 1.2.2 encoded the production files. The browser decodes the [FLAC format](https://xiph.org/flac/license.html). The software used to produce those files is outside the build and is not redistributed here.

## Design references

Thank you to the creators who shared how they bring a character to life. We studied the following projects while designing the editor and timing performances. The editor uses its own implementation and includes none of their source files or sample characters.

| Project and creator | What we studied |
| --- | --- |
| [IKI](https://github.com/zeikar/iki) by zeikar | How to animate a character from one still image. |
| [StackChan Face Editor](https://github.com/zziying/stackchan-face-editor) by zziying | How to let people adjust individual facial features. |
| [M5Stack-Avatar](https://github.com/stack-chan/m5stack-avatar) by Shinya Ishikawa | How to control the eyes and mouth independently. |
| [M5Stack-Avatar-collection](https://github.com/mongonta0716/M5Stack-Avatar-collection) by Takao Akaki (mongonta0716) | How to assemble a face from layers of bitmap artwork. |
| [lvgl_kawaii_face](https://github.com/0015/lvgl_kawaii_face) by Eric Nam (0015) | How to transition between expressions. |
| [Kawaii Home Studio](https://github.com/yossitv/kawaii-home-studio) by yossitv | How to arrange movements and expressions over time. |
| [Dance](https://github.com/m5stack/StackChan/blob/94856a77876255ceee36f2a7ffae40f572eeb1f2/firmware/main/apps/app_dance/app_dance.cpp#L93-L115) by M5Stack | How to coordinate expressions, movement and lighting on StackChan. Studio uses its own RS2 format for playback. |

Shinya Ishikawa and the [Stack-chan community](https://github.com/stack-chan/stack-chan) created the original robot. [M5Stack](https://github.com/m5stack/StackChan) provides the K151 platform. Our [firmware credits](../firmware/NOTICES.md#sources-and-adaptations) describe the code and configuration we used on the robot. Project names identify sources and compatibility without implying affiliation.
