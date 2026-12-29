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

- Rivet uses three face plates and five mouth references from the project's own art. Almond is drawn with Canvas. Eight additional fictional portraits were created with OpenAI image generation for this project and are supplied as WebP files.
- [The dialogue credits](../docs/voices.md) cover Qwen3-TTS, MLX Audio, pronunciation checks and the 720 synthetic clips. [The inventory](../docs/voice-inventory.csv) lists audio file hashes and decoded PCM hashes.
- [SoundFile](https://github.com/bastibe/python-soundfile) 0.14.0 and [libsndfile](https://github.com/libsndfile/libsndfile) 1.2.2 encoded the production files. The browser decodes the [FLAC format](https://xiph.org/flac/license.html). The software used to produce those files is outside the build and is not redistributed here.

## Related projects

[IKI](https://github.com/zeikar/iki), [StackChan Face Editor](https://github.com/zziying/stackchan-face-editor) and [Kawaii Home Studio](https://github.com/yossitv/kawaii-home-studio) informed our research on animating a still image, editable facial features and scene direction. The editor uses its own implementation and does not include their code or sample characters. [Stack-chan](https://github.com/stack-chan/stack-chan) and [M5Stack](https://github.com/m5stack/StackChan) provide the hardware context. Their names identify compatibility and do not imply affiliation.
