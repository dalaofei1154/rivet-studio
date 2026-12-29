# Rivet Studio · offline editor

**Try a scene** with the [download guide](../docs/download.md) or build the same single HTML file below. Playback uses desktop Chrome, the local file and your speakers. You can unplug the network. You do not need a board, an account, an AI model or a server.

## Get a first take

1. Open **Studio.html**. Choose **English**, **中文** or **日本語**. Click any of the five picture cards. A click starts playback with dialogue. The hint tells you what to do during the pause. The character follows a script and cannot see your hand.
2. Click **Play again** to rehearse. Choose **Open editor** for the full ten scenes. Use **Character library** to change the face while keeping the lines and audio. Leave the suggested voice unchecked if you want the current voice. The speech language selector in the editor works independently of the menus.
3. Try **Import image** with a straight-on, open-eyed face. Use a PNG, JPEG or WebP up to 6 MiB. Check both eyes and the mouth in the guides. Crop a full-body drawing to the head. Paint protection over hair that moves when the character blinks. Use **Adjust face** if the automatic fit misses.
4. Save a copy before replacing the script. Changing the voice or language reloads a preset. Editing a preset line mutes its old reading. Use **Import audio** or **Record** for your own dialogue. Recording asks for microphone access. If it is unavailable, import a local clip. No text-to-speech service is included.
5. Click **Full screen**, then click the stage or press Space for a clean take. Escape returns to the editor. Film with a separate camera. **Save** downloads a `.rivet.json` project. Use **Open** in the same version to restore it. A project can contain your drawings and voice recordings. Review it before sharing.

**中文**　首页选「中文」，点任意剧卡听完整表演。进入导演台后可导入图片、校正五官和配音。拍摄时点「全屏拍摄」，用空格重拍。动作提示按剧本计时。

**日本語**　「日本語」を選び、カードを押すと音声付きで再生します。「編集する」で画像を追加し、顔や声を調整できます。「全画面」でスペースを押すと再演します。合図は台本のタイミングで出ます。

## Build from source

From the repository root with Python 3.9 or newer, using only the standard library:

```sh
python3 -B studio/build.py --output build/Studio.html
python3 -B tools/check.py --html build/Studio.html
```

On Windows use `py -3` in place of `python3`. The first command needs only this directory. The second also checks the repository inventory and the 15 editable starter projects. Move the HTML alone to test offline use. Keep generated HTML in your build or release directory.

## Change a scene

| File | What it controls |
| --- | --- |
| [program.json](media/program.json) | Scene IDs, recommended voices, dialogue and the human cue. `after` counts lines from 1 and `gap` is in seconds. |
| [shots.js](src/shots.js) and [theater.js](src/theater.js) | Expression, gaze, motor and light timing relative to the decoded speech. Toast and Bite are in the latter. |
| [home.js](src/home.js), [home.html](src/home.html), [home.css](src/home.css) | Featured roles, cards and preview. |
| [labels.json](src/labels.json), [phrases.json](src/phrases.json), [locales.js](src/locales.js) | Names, hints and interface translations. Imported dialogue stays as written. |
| [cast.json](media/cast.json), [cast.js](src/cast.js), [locate.js](src/locate.js), [actors.js](src/actors.js), [rig.js](src/rig.js) | Eight picture roles share the import pipeline. Rivet uses layers. Almond uses Canvas drawing. The library leaves eight custom slots available. |
| [story.js](src/story.js), [editor.js](src/editor.js), [record.js](src/record.js) | Project checks, timeline, undo history, playback, imports and recording. |
| [rs2.js](src/rs2.js) and [receipts.js](src/receipts.js) | Offline frame encoding, opt-in serial transfer and response checks. |

To change a built-in line, update its translations and matching recordings. The file pattern is `media/audio/{voice}/{scene}/{lang}/01.flac`. Keep the two-digit, one-based line number. Use mono 24 kHz, 16-bit FLAC. Update frame count, file SHA-256 and signed little-endian PCM SHA-256 in [audio.json](media/audio.json). Update the [inventory](../docs/voice-inventory.csv) and affected examples. The compiler checks the fixed release inventory and the file hashes. Review changed cue timings in all three languages. [Audio production notes](../docs/voices.md)

A local fragment such as `#scene=access&voice=relay&lang=ja&face=pulse` opens a specific cast in the editor. Opening a link starts neither playback nor a connection.

## Optional K151 preview

Choose **Connect → Whole scene → Preflight** to encode locally. Preflight sends nothing. A take must fit 40 seconds and 4 MiB. Leave 2 seconds between head cues and 1.8 seconds after the last cue. If the take is too large, try one line. Device playback requires the matching [RS2 receiver](../firmware/README.md) and a browser with Web Serial. Selecting the port, loading and starting are separate steps. Head motion starts unchecked.

When the receiver reports a lower-limit skip, the picture and audio may continue. Studio lists the number of skipped downward tilts separately from issued movements and partial segments. Detected gaps and inconsistent totals leave the result unverified. V1 cannot distinguish every missing step from a valid short nod. Even complete [protocol receipts](../firmware/PROTOCOL.md) cannot confirm what the camera captured.

## Browser tests

Use a development machine with Node.js, Playwright and desktop Chrome. For an isolated test install from the repository root, run the following in a POSIX shell. Only the optional package install needs network access.

```sh
npm install --prefix studio/test-results --no-save --no-package-lock --ignore-scripts playwright@1.62.1
export NODE_PATH="$PWD/studio/test-results/node_modules"
node studio/tests/run.cjs build/Studio.html studio/test-results/run all
node studio/tests/retake.cjs build/Studio.html
```

The test copies the HTML, runs Chrome offline with muted output and blocks real device access. Modes include `cast` for the ten roles, `matrix` for all 240 combinations, `serial` for an in-memory RS2 receiver, `smoke` for the 15 cards and editing, and `play` for a longer desktop run that waits for every card to finish and restart. The default `all` combines cast, matrix, serial and smoke. Use a disposable output directory for screenshots, test saves and JSON results. These tests cannot assess performance quality or physical movement.

See [dependencies and credits](THIRD_PARTY_NOTICES.md) and the [project notices](../NOTICES.md).
