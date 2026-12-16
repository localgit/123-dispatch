# 123 Dispatch

> A calm, high-signal 3-column layout for [Herdr Desktop](https://herdr.dev) by **123 Enterprises** — built for dispatching and watching **multiple spaces with multiple agents in each**, so you always know who needs you right now and jump straight to the right terminal.

![123 Dispatch 5-step animated walkthrough](assets/demo.gif)

> [!TIP]
> **Works out of the box with zero configuration.** Install it, switch to **123 Dispatch**, and every space immediately gets live status bubbling, priority-sorted agents, and an auto-populated board from Herdr's native telemetry. Optional `artifacts/board.json` unlocks structured milestones, handoff cards, and clickable receipts.

---

## Why 123 Dispatch?

When you're running **4–6 spaces** with **2–4 agents in each**, ordinary layouts turn into tab roulette:

| Multi-Agent Pain Point | How 123 Dispatch Solves It |
|---|---|
| **"Which space actually needs me right now?"** | **Active sort** bubbles spaces with `Needs you` (red) and `Working` (amber) agents to the top automatically — with full readable names and compact `↑N` git counts. |
| **"Which agent is `t14` again, and which repo is it in?"** | **Decluttered Agents list** groups by urgency (`Needs you → Working → Done → Idle`), puts the **space color swatch + role name first**, and includes a 1-click **`All / This space`** filter. |
| **"What is this team working on right now?"** | **123 Dispatch board** sits right beside your terminal with clickable **Live Team** chips, active pass/agent cards, and 1-click **`Inspect tN`** focus — no hunting through tabs. |
| **"Light chrome is easier to scan, but I need a black terminal."** | **Pure `#000000` terminal** with high-contrast ANSI colors stays true black in **both** Light and Dark chrome modes. Flip chrome with 1 click in the top bar. |

---

## At a Glance

![Annotated anatomy of 123 Dispatch](assets/annotated.png)

1. **Smart Spaces sidebar (`Active ▾`):** Cycle **Active → Recent → Newest → A–Z → Manual** right from the header. Keeps full space names readable, shows compact git ahead/behind counts (`↑N`), and surfaces each space's most urgent agent state.
2. **Priority-ordered Agents list (`All / This space`):** Always ordered **Needs you → Working → Done → Idle** with `Idle` tucked out of the way until needed. Each row leads with the space's color swatch + role name, plus hover-to-pin and foldable sub-agent helpers.
3. **123 Dispatch board (`packet-board`):** Live team strip (click any chip to focus its terminal), active pass/agent cards with `Inspect tN` buttons, and collapsible completed receipts. Stacks cleanly with Herdr's built-in **Files** panel.
4. **Pure-black `#000000` terminal:** High-contrast ANSI palette (`terminal-black`) stays razor-sharp regardless of whether your chrome is Light or Dark.
5. **Flexible columns & auto-expand:** Toggle **Files**, **Board**, or **Terminal** off anytime — the remaining pane automatically expands to fill the window. Click the top-right **Columns** icon to switch between all **6 column permutations** (default: `Sidebar · Board · Terminal`).
6. **1-click Light / Dark chrome:** Click the **Moon / Sun** button in the top bar (or run **Toggle light/dark chrome** from the Command Palette) to switch the tabs, sidebar, dividers, and board without touching terminal contrast.

### Live Status Signals

| Indicator | Status | What it means |
|---|---|---|
| Red dot / **`Needs you`** pill | `blocked` | An agent is waiting on your approval, answer, or input — always bubbled to the very top. |
| Amber spinning ring | `working` | Actively running a turn; also lights up a subtle dot on the `Board` button if hidden. |
| Blue dot / **`Waiting return`** | `done` | Finished while you were looking elsewhere (clears to `idle` once you inspect it). |
| Hollow gray ring | `idle` | Ready and waiting; collapsed by default in the Agents list unless scoped to `This space`. |

---

## Zero-Setup vs. Rich Mode (`artifacts/board.json`)

You do **not** need to change your prompts or write JSON files to get value on day one. 123 Dispatch automatically detects whether a space has `artifacts/board.json`:

| Zero-Setup Mode *(works immediately in any space)* | Rich Mode *(when a space writes `artifacts/board.json`)* |
|---|---|
| ![Zero-Setup Mode showing live Needs you and Working cards without board.json](assets/preview-zero-setup.png) | ![Rich Mode showing structured milestones, handoff cards, and clickable receipts](preview.png) |
| Auto-synthesizes the space header, **Live Team** chips, red **`Needs you`** alerts, and **`Inspect tN`** jump buttons directly from Herdr's native `agents()` telemetry. | Adds structured **Feature / Phase** headers, `Lead › Builder` handoff cards with progress bullets, elapsed timers, and clickable **Receipt** / **Open mockup** buttons. |

---

## Light Chrome & Dark Chrome

Click the **Moon / Sun** icon in the top-right bar anytime to flip chrome appearance while keeping every live terminal pure `#000000`:

| Light Chrome *(default)* | Dark Chrome *(1-click toggle)* |
|---|---|
| ![123 Dispatch in Light Chrome](preview.png) | ![123 Dispatch in Dark Chrome](preview-dark.png) |

---

## Install

### Option 1: Installer script *(recommended)*

Requires [Herdr Desktop](https://herdr.dev) (`herdr-app` on `PATH`, v0.1.21+) and Python 3.9+.

```sh
git clone https://github.com/localgit/123-dispatch.git
cd 123-dispatch
python3 install.py --dry-run   # preview what will be validated and installed
python3 install.py             # run herdr-app check, install, and select 123 Dispatch
```

Pass `--force` to update an existing installation, or `--no-select` to install without switching your active layout. Your existing layouts, `keys.json`, and `settings.json` are never overwritten.

### Option 2: Install via any coding agent in Herdr

Paste this prompt into an agent running inside Herdr:

> Read `~/.config/herdr-app/AGENTS.md`, then add this layout: `herdr.dev/layouts/localgit/123-dispatch`

*(Or from a local clone: ask your agent to read `RECIPE.md`, run `herdr-app check` on `mods/mission-side`, `mods/mission-tabs`, and `mods/packet-board`, copy `layouts/`, `themes/`, and `mods/` into `~/.config/herdr-app/`, and select `123-dispatch` in **Settings → Look**.)*

---

<details>
<summary><strong>Optional: Enable Rich Mode (<code>artifacts/board.json</code> schema)</strong></summary>

To unlock structured goal/phase headers, handoff cards, completed history, and clickable `Receipt` / `Open` buttons in any space, instruct your Lead agent (or add a snippet to your repo's `AGENTS.md`) to maintain `artifacts/board.json`. Both a unified `packets` array and split `active`/`completed` arrays are supported:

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

</details>

<details>
<summary><strong>Optional: Keyboard shortcut for Light / Dark chrome</strong></summary>

You can toggle Light/Dark chrome from the Command Palette (**Toggle light/dark chrome**) or bind a shortcut in `~/.config/herdr-app/keys.json`:

```json
{
  "global": {
    "cmd-shift-d": "mission-tabs:toggle_appearance"
  }
}
```

</details>

<details>
<summary><strong>Uninstall</strong></summary>

Switch back to `main` in **Settings → Look** (or press `ctrl-shift-l`), then remove:
- `~/.config/herdr-app/layouts/123-dispatch.json` and `123-dispatch.svg`
- `~/.config/herdr-app/themes/terminal-black.json`
- `~/.config/herdr-app/mods/{mission-side,mission-tabs,packet-board}`

</details>

---

Made by **123 Enterprises** · See [RECIPE.md](RECIPE.md) for the complete layout specification, exact color tokens, and verification checklist.
