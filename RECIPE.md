# 123 Dispatch

A calm, high-signal 3-column layout for Herdr Desktop (by 123 Enterprises) designed for dispatching and coordinating multiple spaces and multi-agent teams side by side: a Spaces and Agents sidebar, a live 123 Dispatch status board (stacked with Files), and a pure-black terminal — with a 1-click light/dark chrome toggle that keeps the terminal pure `#000000` in both modes.

![123 Dispatch](preview.png)

## What you see

- **Window frame:** Frameless (`titlebar: "none"`, macOS traffic lights at `[12, 16]`), surrounded by an 8 px outer gutter on the left, right, and bottom (`#f2f2f2` in light mode, `#14161a` in dark mode). Inside the gutter sits the 3-column rounded sheet (`columns`, 11 px outer corner radii clipped against the gutter color) separated by 1 px hairlines (`#e2e3e6` light, `#2a2f3a` dark).
- **Top bar (46 px tall, full width):** Draggable titlebar strip matching the outer gutter.
  - **Left:** Horizontal scrollable strip of the active space's tabs (35 px tall, 12.5 px text, 9 px top corner radius). The active tab fills with the sheet color (`#ffffff` light / `#1b1e24` dark, or the active full-screen program's background when reported) and joins the sheet below with 9 px curved feet. Overflow tabs collapse into `‹ N` / `N ›` pills with edge fades; a `+` button opens Herdr's new-tab menu.
  - **Right:** Five controls in a 2 px gap row: **Files**, **Board** (with a 6 px live badge dot when hidden and an agent in the active space is working or blocked), **Terminal**, a **Moon/Sun** light/dark chrome toggle button, and a **Columns** icon button. When window width tightens, `Files`, `Board`, and `Terminal` drop their text labels to 32 px icon buttons while keeping tooltips.
- **Columns row (3 resizable sibling columns, default order `Sidebar · Board · Terminal`):**
  1. **Sidebar (268 px default, min 180 px, max 480 px, `#f2f2f2` light / `#14161a` dark):**
     - Stacked vertically with a draggable 1 px divider between **Spaces** (weight 1, min 90 px) and **Agents** (weight 1, min 90 px), plus a 32 px **Footer** with a machine switcher (`This computer` or remote host name) on the left and a Settings gear icon on the right (accent dot when an update is ready).
     - **Spaces:** Top `Search or run` quick-launcher button (28 px tall, shows palette shortcut when width ≥ 210 px), `Spaces` heading with a cycleable sort pill (`Active ▾`, `Recent`, `Newest`, `A-Z`, `Manual`) and `+` button. Each row (30 px tall; 28 px indented for linked git worktrees) shows a 9 px space color square (or 18 px letter/emoji badge when `Space marks` is `Letter`), the full space name, compact git ahead/behind counts (`↑N` / `↓N`, full branch in tooltip), and a live status mark on the right.
     - **Agents:** `Agents <count>` heading (plus `<N> needs you` when grouped by space) with an `All / This space` scope toggle pill and a Priority / Grouped-by-space sort button. Under Priority sort, agents group into **Pinned**, **Needs you**, **Working**, **Done**, and **Idle** (Idle defaults collapsed unless `This space` is active or toggled open). Each 30 px row leads with a 7 px space color swatch (when showing all spaces), program icon, bold role/tab name, dimmed `· <space>` tail, elapsed time (or Pin icon on hover), and status mark. Sub-agent helpers nest below their parent with 26 px rows and tree connectors.
  2. **123 Dispatch / Files panel (weight 1, min 280 px, `#ffffff` light / `#1b1e24` dark):**
     - Stack holding `packet-board` (default) and Herdr's built-in `files` browser (`bare: true`, `#1b1e24` block background so dark syntax/text stays legible in both chrome modes).
     - **123 Dispatch board:** 32 px header (`123 Dispatch`, live pill badge such as `2 live` / `1 needs you` / `All idle`, and `×` collapse button). Scrollable body shows:
       - Feature/phase banner (`feature`, `phase`, git branch, and a live banner such as `Needs your input: …` or `Lead waiting on: …`).
       - `LIVE TEAM (CLICK TO FOCUS)` wrap strip of clickable seat chips (`status dot/spinner + role name + terminal address`, highlighted border when focused/working/blocked).
       - `ACTIVE PASSES (N)` (or `ACTIVE AGENTS (N)` without `board.json`) cards showing `From › To` role pills, live status pill, bold title, up to 4 concise bullets, clickable `Inspect <tN>` and artifact/mockup open buttons, and relative elapsed age.
       - Collapsible `COMPLETED (N)` list with check icons, handoff summary, and clickable `Receipt` / `Open` buttons.
  3. **Terminal (weight 1, min 280 px, `#000000` background always):**
     - Renders the active tab's panes with a 32 px `sheet-pane` header (`program_background: true`), `[6, 18]` terminal padding, 1 px gap, `0.15` unfocused veil, and `terminal-black` pure-black ANSI palette (`#000000` background, `#e6edf3` foreground, `#264f78` selection, `#ffffff` cursor).

## How it behaves

- **Agent statuses across every surface:**
  - **Blocked (`Needs you`):** Red `#dc2626` (light) / `#ff7b72` (dark). Solid 7 px dot on spaces, `Needs you` or `!` red pill badge in Agents, solid 6 px dot on tabs, red border + `Needs you` badge on board cards and seat chips, and red notification dot on the top-bar `Board` button when the board is hidden.
  - **Working:** Amber `#b45309` (light) / `#e3b341` (dark). 900 ms spinning ring (`spinner.svg`) on spaces, tabs, Agents rows, seat chips, and active pass cards (1100 ms in the live status banner); amber notification dot on the hidden `Board` button when no agent is blocked.
  - **Done:** Blue `#2563eb` (light) / `#58a6ff` (dark). Solid dot on spaces (7 px), tabs (6 px), Agents rows (7 px), and seat chips; active `board.json` passes whose target agent reports `done` reconcile to a blue `Waiting return` pill with spinner.
  - **Idle:** Muted gray `#6e7781` (light) / `#7d8590` (dark). Hollow 7 px ring in Agents rows, muted dot on seat chips; `Idle` section in Agents remembers its open/closed state in `localStorage`.
  - **Stale board pass:** If a `board.json` active pass targets an agent whose live status is `idle`, the card displays `Idle (board stale)` in muted gray so live telemetry always wins over stale JSON.
- **Clicks, drags, wheels, and keyboard:**
  - **Tabs:** Click selects (`tab.select`); drag onto another tab reorders (`tab.move`); double-click renames (`tab.rename`); right-click opens Herdr's tab context menu; `×` closes (`tab.close`); scroll wheel switches tabs (`tab.prev` / `tab.next`).
  - **Top-bar panel toggles:** Clicking **Files** or **Board** toggles that stack child and remembers the last open panel per space in `localStorage`. Hiding the panel automatically ensures `main` (Terminal) is visible so the workspace is never blank; hiding **Terminal** ensures `panel` (defaulting to `board`) is visible so the remaining pane fills the window.
  - **Light/dark chrome toggle:** Clicking the top-bar **Moon/Sun** button, selecting **Chrome appearance** in the Columns popup, or running `mission-tabs.toggle_appearance` (exposed in the Command Palette under `123 Dispatch` as `Toggle light/dark chrome`) flips the chrome layout nodes (`root`, `sidebar`, `sidebar-lists` divider, `panel`, `columns` background/corners/divider) via `layout.set` and persists `shared("mission.appearance")`, keeping `main` pure `#000000`.
  - **Column reorder popup:** Clicking the top-right **Columns** icon opens a 256×382 popup listing all 6 permutations of `[sidebar, panel, main]`, panel visibility toggles, and the chrome appearance toggle. Selecting a permutation reorders `columns.children` via `layout.set`; `Esc` closes the popup.
  - **Spaces:** Click selects (`space.select`); right-click opens the space menu (Rename, New/Open/Remove worktree when in git, Color swatches, Close); dragging reorders within the same machine when sort mode is `Manual` (`space.move`). Clicking the sort pill cycles `Active → Recent → Newest → A-Z → Manual` (`shared("spaces.sort")`).
  - **Agents:** Click focuses (`pane.focus` for top-level agents, `terminal.peek` for non-pane helpers); hover reveals a Pin/Unpin button (`hc label <addr> herdr.pinned=1`); clicking the helper chevron folds/unfolds helpers (unless a helper is `blocked`, which stays forced visible). Clicking `All / This space` toggles `shared("agents.scope")`.
  - **123 Dispatch board:** Clicking a seat chip or `Inspect <tN>` runs `agent.focus`. Clicking an artifact/mockup/receipt button runs `open <path>` locally. Clicking `COMPLETED (N)` toggles the completed list; clicking `×` hides `panel` (ensuring `main` is visible).
- **Motion:** Native GPU spinner rotations only (`svg("mods/workspace-chrome/spinner.svg").spin(900)` / `spin(1100)`). No timer-driven UI animations.

## Built from

- **Layout (`layouts/123-dispatch.json` + `layouts/123-dispatch.svg`):**
  - Root `column` (`id: "root"`, `theme: "terminal-black"`, `titlebar: "none"`, `traffic_lights: [12, 16]`, `terminal_padding: [6, 18]`, `background: "#f2f2f2"`).
  - Declared `options`: `pane_gaps` (`off` | `4` | `8` | `12`, applying `main.content.pane.{gap, border, corners}` with `outside: "#000000"`), `space_marks` (`color` | `letter`), and `helpers` (`show` | `folded`).
  - Tree:
    - `tabs` (`block`, 46 px, `window_drag: true`, `mod: "mission-tabs"`)
    - `work-body` (`row`, weight 1, `resizable: false`):
      - `left-margin` (`row`, 8 px)
      - `columns` (`row`, weight 1, `corners: { radii: [11, 11, 11, 11], outside: "#f2f2f2" }`, 1 px divider):
        - `sidebar` (`column`, 268 px, min 180, max 480, `resizable: false`): `sidebar-lists` (`spaces` + `agents` blocks via `mission-side` with `props: { part: "spaces" | "agents" }`) and `sidebar-footer` (32 px, `mission-side` with `props: { part: "foot" }`)
        - `panel` (`column`, weight ~1, min 280): `panel-body` (`stack`, `active: "board"`) containing `files` (`mod: "files"`, `props: { bare: true }`, `background: "#1b1e24"`) and `board` (`mod: "packet-board"`, `props: { bare: true }`)
        - `main` (`block`, weight ~1, min 280, `background: "#000000"`, `tab: "active"`, `sheet-pane` 32 px header with `program_background: true`)
      - `right-margin` (`row`, 8 px)
    - `work-bottom` (`row`, 8 px)
- **Theme (`themes/terminal-black.json`):** `#000000` background, `#e6edf3` foreground, `#264f78` selection, `#ffffff` cursor, and 16 high-contrast GitHub-Dark-inspired ANSI colors.
- **Mods:**
  - `mods/mission-side/` (`main.js`, `spaces.js`, `agents.js`, `menus.js`, `sidebar.js`, `mod.json`): Renders `part: "spaces"`, `"agents"`, `"foot"`, `"top"`, plus popup menus (`props: { menu: "space" | "machines" }`). Calls `spaces`, `agents`, `terminals`, `machines`, `panes`, `focused`, `keys`, `layout`, `layoutOptions`, `shared`, `setShared`, `setAgentOrder`, `theme`, `updates`, `window`, `props`, `checking`, `openOverlay`, `closeOverlay`, `run`, `exec`, `hc`, `watchFolder`. Runs `git rev-parse` / `git symbolic-ref` / `git rev-list` for repo status and `hc machine ls --json` / `hc label` for machines and pins.
  - `mods/mission-tabs/` (`main.js`, `sidebar.js`, `mod.json`, `foot-left.svg`, `foot-right.svg`, `sun.svg`, `moon.svg`, `preview.svg`): Renders the top bar, hidden-tab overflow popup (`props: { hidden }`), and column/appearance popup (`props: { columnMenu: true }`). Calls `spaces`, `agents`, `panes`, `checking`, `run`, `openOverlay`, `closeOverlay`, `props`, `theme`, `window`, `shared`, `setShared`, `layout`, `settings`, `nextCommand`. Declares Command Palette entry `mission-tabs.toggle_appearance` and accepts `toggle_appearance`, `dark`, `light` commands.
  - `mods/packet-board/` (`main.js`, `mod.json`): Watches `<cwd>/artifacts` via `watchFolder` and reads `<cwd>/artifacts/board.json` via `readTextFile` (accepting either `packets: [...]` or `active: [...]` + `completed: [...]`), reconciled against live `agents()`. Calls `spaces`, `agents`, `panes`, `focused`, `layout`, `readTextFile`, `watchFolder`, `theme`, `window`, `props`, `run`, `shared`, `checking`, `exec`. Runs `open <path>` to open local artifact/receipt/HTML files.
- **Shipped mods & assets reused:** `files`, `sheet-pane`, `menu`, `new-menu`, `agents` (sort popup), `worktree`, `machine-add`; icons from `mods/workspace-chrome/`, `mods/files/`, `mods/pane/`, `mods/tabs/`, and `frame/welcome/herdr.png`.

## Watch out

- **Pure-black terminal + dual-mode chrome:** Because Herdr currently applies `theme` only at the layout root, the layout sets `"theme": "terminal-black"` for `#000000` terminals and pins light (`PAPER_LIGHT`) or dark (`DARK_CHROME`) tokens inside the three chrome mods. Each mod derives light vs. dark directly from the luminance of `layout().background` (with `shared("mission.appearance")` fallback) so layout nodes and mod palettes can never drift out of sync.
- **Do not use layout `options.*.set` on dividers:** Setting `divider` via a layout option locks divider dragging in Herdr. That is why light/dark switching uses `layout.set` (same mechanism as column reordering) so all dividers remain freely draggable.
- **Built-in `files` mod legibility:** Herdr's shipped `files` mod reads `theme()` (which inherits `terminal-black`'s light `#e6edf3` foreground). The `files` block therefore sets `"background": "#1b1e24"` explicitly so file listings and previews stay readable in light chrome mode too.
- **`board.json` is optional:** Without `artifacts/board.json`, `packet-board` synthesizes live active cards from `agents()`. Clicking artifact/receipt buttons uses macOS `open` and is hidden for remote-machine spaces (`!on`).
- **Layout naming:** The public layout file is `layouts/123-dispatch.json` (and `title: "123 Dispatch"`) so it never collides with Herdr's built-in `main` or `mission` layouts.
- **Assumptions & limits:** Built for Herdr Desktop `0.1.21+`. Assumes `git` is available for branch/ahead-behind indicators and macOS `open` for clickable board artifacts. `packet-board` displays up to 4 bullets per active card and polls `board.json` every 4 s as a fallback when `artifacts/` does not yet exist. Does not modify `keys.json` or `settings.json`.

## Done when

- `herdr-app check` passes with zero errors on `mods/mission-side`, `mods/mission-tabs`, and `mods/packet-board`.
- Switching to `123-dispatch` shows `Sidebar · Board · Terminal` with light chrome (`#f2f2f2` / `#ffffff`) and a pure `#000000` terminal, and `herdr-app status` reports `"errors": []`.
- Clicking the top-bar Moon/Sun icon (or running `herdr-app do mission-tabs.toggle_appearance`) flips the top bar, sidebar, dividers, rounded corners, popups, and 123 Dispatch board between light and dark chrome while keeping the terminal `#000000` and all dividers draggable.
- Clicking the top-right **Columns** icon reorders `columns` into any of the 6 permutations via `layout.set`, and toggling **Board**, **Files**, or **Terminal** hides/shows the pane while expanding the remaining column to fill the window.
- Clicking the `Spaces` sort pill cycles `Active → Recent → Newest → A-Z → Manual`, and clicking `All / This space` filters the Agents list.
- Opening a space without `artifacts/board.json` shows live team chips and active agent cards from native telemetry; adding `artifacts/board.json` populates the feature header, active pass cards, and collapsible completed receipts.
