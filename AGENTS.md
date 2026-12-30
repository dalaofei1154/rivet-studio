# Working on Rivet Studio

Start with the user's goal in [the assistant guide](docs/agent.md). Separate browser preview, a temporary RS2 show, installing a player, and integrating a face into existing firmware. A request to animate a drawing can be completed offline.

- Use Python 3 from the repository root. Build with `python3 -B studio/build.py --output build/Studio.html` and verify with `python3 -B tools/check.py --html build/Studio.html`. Edit the source, never the generated file.
- For a custom robot, trace `studio/src/{locate,actors,story,rs2}.js` and `firmware/PROTOCOL.md`. Start with a display-only simulator. Keep the host's firmware and controls intact.
- Read `docs/hardware.md`, `firmware/README.md` and `device/README.md` before hardware work. Record the model, installed application, layout, intended port and recovery path. Keep backups private. A board query or backup may reset the robot.
- Do not choose a port by order, bypass checks, erase the whole flash, or use the stock installer on custom firmware. Leave live writes, physical playback and restoration to an attended operator who explicitly requests each operation.
- Report offline checks, confirmed device observations and anything still untested separately. Keep private recordings, project files, dumps and credentials out of commits.
