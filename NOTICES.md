# Credits and scope

Rivet Studio is an independent project for people who make short performances with StackChan. The [MIT license](LICENSE) applies to the original work in this repository, to the extent the contributors own those rights. Retain the notice when redistributing the software or substantial portions. Third-party terms remain in force for their respective components.

## What ships

| Material | Origin and reuse |
| --- | --- |
| Editor, compiler, receiver source and project tools | Original Rivet Studio work. See [MIT](LICENSE). The editor runs in a browser and embeds the media in its build. |
| Script, timing, expressions, action cues and example projects | Original scripts, translations and direction, prepared with AI assistance. The sample project files contain the same rendered dialogue as the player. |
| Rivet and Almond | Rivet uses the project's own selected face drawings and mouth cutouts in `studio/media/rivet`. Almond is drawn by the editor's own Canvas code. |
| Mikan, Pulse, Ink, Sora, Moon, Sprout, Pebble and Tide | Eight fictional portraits made for Studio using OpenAI image generation. Source assets for this release are the eight WebP files in `studio/media/faces`. The covers and animated previews use the same characters and Studio's animation controls. |
| Synthetic dialogue | Eight designed voices read the supplied scripts. [Production notes](docs/voices.md) and [asset hashes](docs/voice-inventory.csv) document the 720 rendered files. The project grants the same MIT permissions for its rights in these performances. No exclusive ownership of a voice, an identity or model output is claimed. |
| Player dependencies | The firmware build uses separately installed libraries and tooling. See the [build guide](firmware/README.md), [pinned versions](firmware/dependencies.json) and [notices](firmware/NOTICES.md). The release contains source and attribution, with no compiled firmware, upstream SDK or flashing utility bundled. |

You may film, edit and share your own scenes made with the supplied characters and dialogue. You are responsible for permission to reuse any picture, voice, music, brand or identifiable person you add. Check the contents of saved projects before sharing. These terms do not grant trademark rights or imply an endorsement from a person, a manufacturer or a model provider.

## Acknowledgments

- [Stack-chan](https://github.com/stack-chan/stack-chan) and [M5Stack StackChan](https://github.com/m5stack/StackChan) made the physical character and ecosystem possible. The experimental hardware target is the K151.
- [Chrome Web Serial](https://developer.chrome.com/docs/capabilities/serial) provides user-selected USB access. The optional device tool needs [esptool](https://github.com/espressif/esptool) installed separately. See [its license](https://github.com/espressif/esptool/blob/master/LICENSE).
- [Qwen3-TTS](https://github.com/QwenLM/Qwen3-TTS) and [MLX Audio](https://github.com/Neywa-Labs/mlx-audio) were used to prepare the voices. Studio ships rendered clips. Model weights, synthesis code, original design references and speaker profiles are excluded.
- OpenAI tools assisted with code, writing and [original image generation](https://openai.com/policies/terms-of-use/). Generated assets may not be unique. Other contributors' terms and rights are unaffected.
- [Playwright](https://playwright.dev/) is a development-only browser test tool. The editor ZIP includes no browser, test runtime or external model.

Source contents and license boundaries are described here for this release candidate. If you package a firmware binary separately, review the complete linked dependencies, corresponding-source and relinking obligations for that build before distribution.
