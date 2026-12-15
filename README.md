# Herdr Mission Control

A calm, high-signal 3-column layout for [Herdr Desktop](https://herdr.dev) designed for running multiple spaces and multi-agent teams side by side.

![Herdr Mission Control (Light Chrome + Pure-Black Terminal)](preview.png)

<details>
<summary>Dark Chrome preview (1-click toggle in the top bar)</summary>

![Herdr Mission Control (Dark Chrome + Pure-Black Terminal)](preview-dark.png)

</details>

- **Light / Dark chrome toggle + pure-black terminal:** click the **Moon / Sun** button in the top bar (or run **Toggle light/dark chrome** from the Command Palette) to switch the sidebar, tabs, and board between crisp light mode and sleek dark slate, while every live terminal stays true `#000000` with high-contrast ANSI colors.
- **Smart Spaces sorting & live status:** cycle **Active → Recent → Newest → A–Z → Manual** right from the `Spaces` header, with full readable space names, compact git ahead/behind counts (`↑N`), and live working/blocked/done indicators.
- **Decluttered Agents list:** ordered **Needs you → Working → Done → Idle**, showing each agent's space color swatch + full role name first, plus a 1-click **`All / This space`** filter.
- **Mission Control board (`packet-board`):** works out of the box with zero setup using Herdr's native live agent status, and unlocks rich milestones, handoff cards, and clickable receipts whenever a space writes `artifacts/board.json`.
- **Flexible columns:** toggle **Board**, **Files**, or **Terminal** on/off (the remaining pane automatically expands to fill the space), and click the top-right **Columns** icon to reorder all three columns into any of the **6 permutations** (default: `Sidebar · Board · Terminal`).

## Install

### Option 1: Installer script

Requires Herdr Desktop (`herdr-app` on `PATH`) and Python 3.9+.

```sh
python3 install.py --dry-run   # preview what will be checked and installed
python3 install.py             # validate mods, install, and select Mission Control
```

Pass `--force` to update an existing installation, or `--no-select` to install without switching your active layout.

### Option 2: Agent prompt

Ask any coding agent running in Herdr:

> Read `~/.config/herdr-app/AGENTS.md` and `RECIPE.md` in this repo, run `herdr-app check` on `mods/mission-side`, `mods/mission-tabs`, and `mods/packet-board`, then copy `layouts/`, `themes/`, and `mods/` into `~/.config/herdr-app/` and select `mission-control` in **Settings → Look**.

## Optional Rich Mode (`artifacts/board.json`)

Mission Control works immediately in any space without `board.json`. To unlock structured goal/phase headers, handoff cards, completed history, and clickable `Receipt` / `Open` buttons, add a short instruction to your agent prompt or `AGENTS.md` to maintain `artifacts/board.json` (both a unified `packets` array and split `active`/`completed` arrays are supported):

```json
{
  "feature": "Feature or Milestone Name",
  "phase": "Current phase or status summary",
  "branch": "feat/my-branch",
  "packets": [
    {
      "id": "p1",
      "from": "Lead",
      "to": "Builder",
      "to_terminal": "t2",
      "title": "Short summary of current work",
      "status": "working",
      "bullets": [
        "Key deliverable or progress item 1",
        "Key deliverable or progress item 2"
      ],
      "artifact": "artifacts/build.v1.md",
      "updated_at": "2026-12-14T12:00:00Z"
    },
    {
      "id": "c1",
      "from": "Lead",
      "to": "Reviewer",
      "title": "Independent review accepted",
      "status": "done",
      "summary": "All tests passing",
      "receipt": "artifacts/review.v1.md"
    }
  ]
}
```

## Optional Keybinding

You can bind the light/dark chrome toggle in `~/.config/herdr-app/keys.json` if desired:

```json
{
  "global": {
    "cmd-shift-d": "mission-tabs:toggle_appearance"
  }
}
```

## Uninstall

Switch back to `main` in **Settings → Look**, then remove:
- `~/.config/herdr-app/layouts/mission-control.json` and `mission-control.svg`
- `~/.config/herdr-app/themes/terminal-black.json`
- `~/.config/herdr-app/mods/{mission-side,mission-tabs,packet-board}`
