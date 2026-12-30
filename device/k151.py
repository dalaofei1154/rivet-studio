"""Check, back up, install or restore one supported K151. Default: offline checks."""
import argparse
from datetime import datetime
import json
import os
from pathlib import Path
import re
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from transaction import Archive, need, read_build, run, sha

# Two isolated builds from different source roots reproduced this application.
# This check is for new installs only. An older backup carries its own original app.
INSTALL_SHA256 = "5859bdba3b3f4d6bbdfb42583f4baff4d637b9cf2d9f96c7313eb88f5a226986"


def parse(args=None):
    parser = argparse.ArgumentParser(description=__doc__, allow_abbrev=False)
    commands = parser.add_subparsers(dest="action")
    descriptions = {
        "check": "Offline rehearsal. Optionally verify a local firmware build.",
        "audit": "Check a private backup offline by ID.",
        "history": "Find local backup IDs and their stages offline.",
        "backup": "Read and verify the whole flash. Resets the board.",
        "install": "Back up a supported stock board, then offer an app-only write.",
        "restore": "Check a running RS2 and restore its original app.",
        "recover": "Recover a recorded, interrupted transaction in manual download mode.",
    }
    for action, description in descriptions.items():
        p = commands.add_parser(action, help=description, description=description, allow_abbrev=False)
        if action in ("check", "install"):
            p.add_argument("--build", type=Path, required=action == "install",
                           help="Local output directory from firmware/build.py")
        if action in ("audit", "restore", "recover"):
            p.add_argument("--id", required=True, help="Backup ID printed by install")
        if action not in ("check", "audit", "history"):
            p.add_argument("--port", required=True, help="Exact local USB port. No automatic selection.")
    return parser.parse_args(args)


def tell(*words, output=sys.stdout):
    print(*words, file=output, flush=True)


def confirm(action, backup_id):
    tell("The K151 must be idle. Power loss can prevent boot.")
    tell("Verified original backup ID", backup_id)
    tell("Type", action.upper(), "to replace the app only, or press Enter to cancel.")
    need(sys.stdin.readline().strip() == action.upper(), "Cancelled before writing")


def history(root):
    if not root.exists():
        tell("No local snapshots yet.")
        return
    from transaction import check_private
    check_private(root)
    rows = []
    for folder in root.iterdir():
        if not re.fullmatch("[0-9a-f]{16}", folder.name):
            continue
        try:
            _, phase, _, _ = Archive(root, folder.name).audit()
        except (ValueError, OSError):
            phase = "incomplete or changed"
        when = datetime.fromtimestamp(folder.lstat().st_mtime)
        rows.append((when, folder.name, phase))
    for when, key, phase in sorted(rows, reverse=True):
        tell(when.isoformat(timespec="minutes"), key, phase)


def main(args=None):
    options = parse(args)
    action = options.action or "check"
    folder = getattr(options, "build", None)
    app = None
    if folder is not None:
        try:
            app = read_build(folder)
        except OSError:
            raise ValueError("Check --build. Use the folder with the RS2 app and JSON build receipt") from None
    if app:
        digest = sha(app)
        tell("Local RS2 build and receipt match. SHA-256", digest)
        if digest == INSTALL_SHA256:
            tell("Matches this release's offline-tested application.")
        else:
            need(action == "check", "Different build. USB installation blocked before opening a port")
            tell("Different build. Offline rehearsal only. USB installation is unavailable.")
    if action == "check":
        from rehearsal import rehearse
        rehearse(app)
        if app is not None:
            need(sha(app) == INSTALL_SHA256,
                 "Different build. Simulation completed, but this file cannot be installed. "
                 "Check the pinned toolchain and the expected SHA-256 in firmware/README.md.")
        tell("PASS offline app install and exact rollback in both simulated slots.")
        tell("No device accessed. Hardware installation and recovery remain unverified.")
        return
    root = Path.home() / ".rivet-studio-k151"
    if action == "history":
        history(root)
        return
    if action == "audit":
        record, phase, _, _ = Archive(root, options.id).audit()
        tell("PASS offline backup integrity.", "Stage", phase, "SHA-256", record["before"])
        return
    need(sys.version_info >= (3, 10), "Device operations require Python 3.10 or later")
    need(sys.flags.isolated and sys.dont_write_bytecode, "Use python -IB for device operations")
    need(sys.stdin.isatty() and sys.stdout.isatty(), "Use an interactive terminal")
    if os.name == "posix":
        need(os.geteuid() != 0, "Use your own account without sudo")
        os.umask(0o077)
    backup_id = getattr(options, "id", None)
    if backup_id is not None:
        Archive(root, backup_id).for_restore(action == "recover")
    from board_link import connect
    tell("USB maintenance resets the board. Keep the base stable and the head clear.")
    with connect(options.port, tell) as link:
        result = run(link, root, action, confirm, tell, app=app, backup_id=backup_id)
    if action == "backup":
        tell("Verified a private snapshot. No app write requested. Boot not checked.")
    elif action == "install":
        tell("RS2 flash readback and idle startup confirmed. Keep this restore ID", result)
    else:
        tell("Original app readback and stock startup confirmed. Verify your usual functions.")


if __name__ == "__main__":
    try:
        main()
    except ImportError:
        raise SystemExit("STOP. Check the project files and install device/requirements.txt in the selected environment.") from None
    except (json.JSONDecodeError, UnicodeError):
        raise SystemExit("STOP. Cannot read the local receipt or archive. Keep the original files.") from None
    except FileNotFoundError:
        raise SystemExit("STOP. Missing file. Check the project folder or use history to find your original backup ID.") from None
    except ValueError as e:
        raise SystemExit(f"STOP. {e}") from None
    except (Exception, KeyboardInterrupt):
        raise SystemExit("STOP. Could not finish. Keep your backup. Check the cable, port, permissions and recovery guide.") from None
