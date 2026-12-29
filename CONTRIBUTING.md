# Contributing

Try one scene before opening an issue. Tell us which moment you were aiming for, what you saw or heard and what had to change before a second take. A short reproducible example is especially useful.

## Bring a change

1. Start from the [editor build](studio/README.md). Small fixes to translation, cue timing or legibility are welcome. Keep playback local and the desktop path independent of robot setup.
2. Add a test for the problem you saw. Run `python3 -B tools/check.py` and the relevant browser or [firmware tests](firmware/README.md). Describe your OS, browser and what you exercised. Note whether each result came from preview, simulation or real hardware.
3. For a scene, include original dialogue and the intended cue. Keep all three languages in step with their recordings. A subtitle edit by itself cannot revoice a line.
4. Include the source and redistribution terms for new assets. Submit only work you can contribute under the project license. Do not include recognizable voices or third-party characters without the needed permissions.

## Keep personal material off the issue tracker

Use a built-in scene to reproduce the issue. A project can include pictures, recordings and text. Serial output and backups may expose device identifiers or private configuration. Never attach a device backup, firmware dump, private recording, credential, personal project or unredacted terminal log. A minimal description is enough.

For sensitive reports follow the [security note](SECURITY.md).
