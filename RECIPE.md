# Mission Control — Herdr Layout Recipe

A calm, high-signal 3-column layout for managing multiple spaces and coordinated agent teams in Herdr Desktop: a light Spaces/Agents sidebar, a light Mission Control status board, and a pure-black live terminal.

## What you see

- **Top bar (`tabs`, 46 px):** full-width macOS-safe tab strip with active space tabs on the left and **`Files`**, **`Board`** (with a live dot when hidden and active), **`Terminal`**, and a **Columns** icon on the right.
- **Columns row (`columns`):** three sibling columns reorderable into any of the 6 permutations via the top-right **Columns** popup (default: `Sidebar · Board · Terminal`):
  1. **Sidebar (`sidebar`, 268 px, always visible):**
     - `Search or run` quick launcher at the top.
     - **Spaces** with a 5-mode sort pill (`Active`, `Recent`, `Newest`, `A–Z`, `Manual`), full space names, compact ahead/behind git counts (`↑N`), and live working/blocked/done status indicators.
     - **Agents** ordered `Needs you → Working → Done → Idle`, displaying each agent's space color swatch + full role name first, with an `All / This space` scope toggle.
  2. **Mission Control / Files (`panel`, `weight: 1`):**
     - Stacks `packet-board` (default) and Herdr's built-in `files` browser.
     - Works out of the box in any space via Herdr's native `agents()` telemetry; switches into rich mode automatically when `artifacts/board.json` is present.
     - Hiding `panel` expands the terminal to fill the remaining width.
  3. **Terminal (`main`, `weight: 1`):**
     - Uses the `terminal-black` theme (`#000000` background, `#e6edf3` foreground, high-contrast ANSI palette) natively at the layout root while the chrome mods pin Herdr's light `paper` palette.
     - Hiding `main` expands Mission Control / Files to fill the remaining width.

## Built from

- `layouts/mission-control.json` + `layouts/mission-control.svg`
- `themes/terminal-black.json`
- `mods/mission-side/` — Spaces sorting + status indicators, priority-reordered Agents list + space scope toggle
- `mods/mission-tabs/` — Tab strip, `Files` / `Board` / `Terminal` toggles, and 6-way `Columns` reorder popup (`layout.set`)
- `mods/packet-board/` — Live team chips, active pass/agent cards, completed list, and clickable local artifact/receipt links (`artifacts/board.json` optional)

## Assumptions

- Uses built-in Herdr icons from `mods/workspace-chrome/`, `mods/files/`, and `mods/pane/`.
- Does not modify `keys.json` or `settings.json`.
- Compatible with Herdr Desktop 0.1.21+.
