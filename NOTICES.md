# Credits and scope

Rivet Studio is an independent project for people who make short performances with StackChan. The [MIT license](LICENSE) applies to the original work in this repository, to the extent the contributors own those rights. Retain the notice when redistributing the software or substantial portions. Third-party terms remain in force for their respective components.

## What ships

| Material | Origin and reuse |
| --- | --- |
| Editor, compiler, receiver source and project tools | Rivet Studio contributors developed the editor, RS2 encoder and player, and project tools. The project [MIT license](LICENSE) covers our contributions. See [firmware sources and adaptations](firmware/NOTICES.md#sources-and-adaptations) and [editor design references](studio/THIRD_PARTY_NOTICES.md#design-references) for upstream work. |
| Script, timing, expressions, action cues and example projects | Original scripts, translations and direction, prepared with AI assistance. The sample project files contain the same rendered dialogue as the player. |
| Rivet and Almond | We selected and prepared [three face plates and five mouth references](studio/media/rivet) from our earlier AI-assisted Rivet artwork. Almond is drawn by the editor's own Canvas code. |
| Mikan, Pulse, Ink, Sora, Moon, Sprout, Pebble and Tide | Eight fictional portraits made for Studio using OpenAI image generation. Source assets for this release are the eight WebP files in `studio/media/faces`. The covers and animated previews use the same characters and Studio's animation controls. |
| Synthetic dialogue | Eight designed voices read the supplied scripts. [Production notes](docs/voices.md) and [asset hashes](docs/voice-inventory.csv) document the 720 rendered files. The project grants the same MIT permissions for its rights in these performances. No exclusive ownership of a voice, an identity or model output is claimed. |
| Player dependencies | The firmware build uses separately installed libraries and tooling. See the [build guide](firmware/README.md), [pinned versions](firmware/dependencies.json) and [notices](firmware/NOTICES.md). The release contains source and attribution, with no compiled firmware, upstream SDK or flashing utility bundled. |

You may film, edit and share your own scenes made with the supplied characters and dialogue. You are responsible for permission to reuse any picture, voice, music, brand or identifiable person you add. Check the contents of saved projects before sharing. These terms do not grant trademark rights or imply an endorsement from a person, a manufacturer or a model provider.

## Acknowledgments

- Shinya Ishikawa and the [Stack-chan community](https://github.com/stack-chan/stack-chan) shared the original robot. [M5Stack StackChan](https://github.com/m5stack/StackChan) provides the K151 hardware platform and firmware references. See [Yeq6X, M5Stack and ftservo credits](firmware/NOTICES.md#sources-and-adaptations) for the specific files we reused or adapted.
- [Chrome Web Serial](https://developer.chrome.com/docs/capabilities/serial) provides user-selected USB access. The optional [USB adapter](device/board_link.py#L129-L134) imports Espressif’s separately installed [esptool 5.3.1](https://pypi.org/project/esptool/5.3.1/) Python package ([GPL-2.0-or-later](https://github.com/espressif/esptool/blob/v5.3.1/LICENSE)). The Studio downloads exclude esptool.
- We made the voices using the [MLX Community conversions](docs/voices.md#production-credits-and-reuse) of [Qwen3-TTS](https://github.com/QwenLM/Qwen3-TTS) with [MLX Audio](https://github.com/Neywa-Labs/mlx-audio). Studio ships rendered clips. Model weights, synthesis code, original design references and speaker profiles are excluded.
- [OpenAI Codex](https://openai.com/codex/) assisted with implementation, testing, debugging and documentation. We used OpenAI tools for [image generation](https://openai.com/policies/terms-of-use/). Generated assets may not be unique. Other contributors' terms and rights are unaffected.
- [Playwright](https://playwright.dev/) is a development-only browser test tool. The editor ZIP includes no browser, test runtime or external model.

Source contents and license boundaries are described here for this release candidate. If you package a firmware binary separately, review the complete linked dependencies, corresponding-source and relinking obligations for that build before distribution.
