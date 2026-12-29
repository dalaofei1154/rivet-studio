# From a preset to your own take

[First scene](../README.md) · [Timing and filming](filming.md) · [Starter projects](../examples/README.md) · [Hardware](hardware.md)

## Your first drawing

1. Click **Hands Off the Hair** to hear the rhythm. Choose **Use your image** on the home screen or **Open editor → Import image**. For a practice file, save [Sprout](../studio/media/faces/sprout.webp) locally.
2. Pick a front-facing PNG, JPEG or WebP up to 6 MiB. Aim for open eyes and a closed mouth. A 4∶3 crop with the whole face visible works well. Drag to center the image and fit the three boxes to both eyes and the mouth.
3. Click **Test blink**. If the fringe moves with an eyelid, use **Protect** to paint over it. The protected area shows in cyan. Choose **Use character → Play all** to hear the original lines with your new face. Use **Adjust face** to revisit the fit.
4. Choose **Save**, then **Open** the downloaded `.rivet.json` in this edition and play it back. Check that your drawing and voice track survived. The project stays editable. Record a separate video if you want a film.

**For a second script**, use the editor’s **Scene** selector. Try **The Coronation** with the same face. The editor keeps your imported cast and adjustments when it replaces the script. Choosing a home card starts with the suggested cast. Save first.

## Direct another take

1. Try a new face in **Character library**. Keep the original voice for the first comparison, then switch just the voice. The editor has five more scripts, including **Point & Dodge** and **The Last Bite**.
2. Select a line. Pick a moment on its waveform, add a change and move the eyes before the head. Add a light to emphasize the next word. Play the line, then use **Play all**. The mouth follows the audio's volume. Head movement on the screen is a visual guide.
3. Save your take before changing a preset, voice or language. Those controls can reload the supplied script and timing. **Save** downloads a `.rivet.json` file. **Open** restores a project saved by this edition. Check the file actually downloaded before closing the tab.

**Solo or together?** You can film the automatic scene exactly as it plays. For a two-person take, act in the gap. In the editor a human line can also hold playback in **Duet** until you press Space. USB playback follows fixed timing. To control the pauses yourself on a robot, load and start one line at a time. Studio has no live conversation model.

**Full screen** puts the preview on the stage. Click the stage or press Space to play from the start. Click the stage again to retake. Press Escape to leave. A phone or a separate screen recorder makes the video. Studio does not start a camera. Save an SRT from the editor menu if you need captions. Extra time spent waiting for an actor is not measured.

![Character library, stage and cue controls in Studio](media/editor.png)

## Change what it says

Edit a preset line to mute its original reading. Choose **Record** and grant microphone access, or use **Import audio**. Once you supply your own recording, editing the caption keeps that recording. Short, dry WAVs work well. A backing track can move the mouth even when the character is silent. The eight included voices come with the built-in dialogue only.

**Privacy.** The supplied performance plays locally without a microphone. The recorder requests access only when started. A saved project may contain the original imported picture, its metadata, custom dialogue and recordings. Review what you share. No account, analytics service or remote voice API is needed.

## Quick fixes

| Symptom | Try this |
| --- | --- |
| Nothing happens on opening | Wait for the five cards. Start with a click so your browser can play audio. Open the extracted HTML directly in current desktop Chrome. |
| New words are silent | Record or import the new take. Switching a preset back can replace your edits. |
| Eyes or bangs move oddly | Reframe the face. Check the blink and protected areas. Try a simpler drawing or a built-in character. |
| No sound from a recording | Pick a quiet place or import a WAV. Check browser permission if you choose to record. |
| Project won't reopen | Use the matching version and original JSON file. An HTML page, a raw audio file, a ZIP or an older project format cannot substitute for a saved show. |
| USB control unavailable | Stay in desktop preview and check the [separate hardware requirements](hardware.md). |

**Project limits.** Up to 80 lines and 8 imported characters per project. Audio decoding, browser memory, embedded data size and the optional player's byte limit can impose lower practical limits. A long desktop script can be filmed in smaller takes.
