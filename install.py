#!/usr/bin/env python3
"""Safely validate and install the Mission Control layout for Herdr Desktop."""

import argparse
import os
from pathlib import Path
import shutil
import subprocess
import sys

ROOT = Path(__file__).resolve().parent
HOME_DIR = Path(os.environ.get("HERDR_APP_HOME", "~/.config/herdr-app")).expanduser()
LAYOUT_NAME = "mission-control"
MODS = ("mission-side", "mission-tabs", "packet-board")
SINGLE_FILES = (
    Path("layouts/mission-control.json"),
    Path("layouts/mission-control.svg"),
    Path("themes/terminal-black.json"),
)
SKIP_NAMES = {".DS_Store", "gpui-kit.d.ts", "jsconfig.json"}


def collect_files():
    files = list(SINGLE_FILES)
    for mod in MODS:
        mod_dir = ROOT / "mods" / mod
        for path in sorted(mod_dir.rglob("*")):
            if path.is_file() and path.name not in SKIP_NAMES:
                files.append(path.relative_to(ROOT))
    return files


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dry-run", action="store_true", help="Validate mods and list files without copying.")
    parser.add_argument("--force", action="store_true", help="Overwrite existing Mission Control files if present.")
    parser.add_argument("--no-select", action="store_true", help="Install without switching the active Herdr layout.")
    args = parser.parse_args(argv)

    app = shutil.which("herdr-app")
    if not app:
        raise RuntimeError("herdr-app not found on PATH. Install Herdr Desktop first.")

    for mod in MODS:
        subprocess.run([app, "check", str(ROOT / "mods" / mod)], check=True)

    files = collect_files()
    conflicts = [rel for rel in files if (HOME_DIR / rel).exists() and (HOME_DIR / rel).read_bytes() != (ROOT / rel).read_bytes()]
    if conflicts and not args.force:
        listed = "\n".join(f"  - {HOME_DIR / rel}" for rel in conflicts)
        raise FileExistsError(f"Existing files differ (re-run with --force to update):\n{listed}")

    if args.dry_run:
        print(f"Dry run OK ({len(files)} files ready for {HOME_DIR}):")
        for rel in files:
            print(f"  {rel}")
        return 0

    for rel in files:
        dst = HOME_DIR / rel
        dst.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(ROOT / rel, dst)

    print(f"Installed {len(files)} files into {HOME_DIR}.")

    if not args.no_select and subprocess.run([app, "status"], capture_output=True).returncode == 0:
        subprocess.run([app, "do", "layout.switch", "--name", LAYOUT_NAME], check=True)
        print(f"Selected '{LAYOUT_NAME}'. Switch back anytime in Settings -> Look.")
    else:
        print(f"Open Herdr Desktop and select 'Mission Control' ({LAYOUT_NAME}) in Settings -> Look.")
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main())
    except (OSError, RuntimeError, subprocess.CalledProcessError) as exc:
        sys.exit(str(exc))
