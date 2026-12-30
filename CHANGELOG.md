# Release notes

## 0.4.0-rc.4 · RS2 D4.1

- Add optional yaw centering on Start and independent shake, nod and turn amplitudes for the current performance. Check the time needed for both the move and the return.
- Handle stationary low-effort segments separately from severe faults. Report incomplete movement even when the take finishes.
- Use the same two-tick pitch reading tolerance before playback and when executing gestures. Keep pitch targets within the calibrated range.
- Rebuild the RS2 application for these changes. D2 users can continue with legacy cues. The browser does not install firmware.

## 0.4.0-rc.3

- Choose **Use your image** on the home screen to cast a drawing in the current scene. The original editor route still works.
- Build the standalone site from the same source with [tools/site.py](tools/site.py). The offline ZIP still works without a server.
- Updated English, Chinese and Japanese first-take guides and screenshots. The desktop file declares UTF-8 at the start and points to the bundled credits.
- Documented four completed takes on one modified K151, including skipped and partial movements. The RS2 player is unchanged from rc.2.
- Fixed a stale installation digest that rejected the D2 player built from the included sources. An offline build check now returns an error for a different application even if its simulated rollback succeeded. Existing backup records retain their own recovery data.

## 0.4.0-rc.2

- A small yaw offset left by an earlier take can now be accepted without widening the outer movement targets. This change requires the updated RS2 player.
- Studio displays the last three take summaries and separates a touch, missing calibration, a servo check and an out-of-range starting position when the player supplies details.
- After a pre-play POSE rejection, Studio checks that the player is idle before offering another load. A new take always needs a new Start.
- The tests cover repeat takes, limits and same-port recovery with simulated hardware.

## 0.4.0-rc.1

A desktop preview for filming short character performances. Start with **Hands Off the Hair** and bring a hand into the frame for a tiny cameo.

### Included

- Five one-click performances. The editor contains ten scripts, ten characters, eight voices and three languages.
- 720 lossless speech clips for the supplied lines. Local image import, voice recording, audio import and editable projects.
- Fifteen starter files, full-screen retakes and timed cues for a person in the shot.
- Experimental K151 player source and separate recovery tools. RS2 handles the face, lights, recorded dialogue and optional head cues.

### Know before you try

- A scene follows its authored timing. The app does not detect a hand, take a picture, generate new dialogue or provide an autonomous assistant.
- Use a current desktop Chrome. MacBook and physical Windows testing remain open. A desktop preview does not demonstrate real speaker quality, camera exposure or motor travel.
- Use this version to reopen these projects. An earlier private format may not import. Keep the application and your project files.
- The desktop package has no firmware binary. See [the hardware guide](docs/hardware.md) for a separate, supervised path.
