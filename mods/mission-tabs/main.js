import { View, div, svg, image, PathBuilder, Background } from "gpui-kit";
import { Button, h_flex, v_flex, ScrollHandle } from "gpui-base";
import { spaces, agents, panes, checking, run, openOverlay, closeOverlay, props, theme, window, shared, setShared, layout, settings, nextCommand } from "herdr";
import { SIDEBAR, DEFAULT_SIDEBAR_WIDTH, expanded, findNode, railWidth, sidebarMode, sidebarWidthKey, resizeSidebar, rememberWidth, toggleSidebar, hideSidebar, showSidebar } from "./sidebar.js";

const COLUMN_ORDERS = [
  { key: "sidebar,panel,main", label: "Sidebar · Board · Terminal", ids: ["sidebar", "panel", "main"] },
  { key: "sidebar,main,panel", label: "Sidebar · Terminal · Board", ids: ["sidebar", "main", "panel"] },
  { key: "panel,sidebar,main", label: "Board · Sidebar · Terminal", ids: ["panel", "sidebar", "main"] },
  { key: "panel,main,sidebar", label: "Board · Terminal · Sidebar", ids: ["panel", "main", "sidebar"] },
  { key: "main,sidebar,panel", label: "Terminal · Sidebar · Board", ids: ["main", "sidebar", "panel"] },
  { key: "main,panel,sidebar", label: "Terminal · Board · Sidebar", ids: ["main", "panel", "sidebar"] },
];

function currentColumnKey(root) {
  const cols = findNode(root, "columns");
  if (!cols?.children) return "sidebar,panel,main";
  return cols.children.map(c => c.id).join(",");
}

function reorderColumns(ids) {
  const root = layout();
  if (!root) return;
  const clone = JSON.parse(JSON.stringify(root));
  const cols = findNode(clone, "columns");
  if (!cols?.children) return;
  const byId = new Map(cols.children.map(c => [c.id, c]));
  const next = ids.map(id => byId.get(id)).filter(Boolean);
  for (const c of cols.children) if (!ids.includes(c.id)) next.push(c);
  cols.children = next;
  run("layout.set", { layout: clone });
}


// Same as the agents mod: drops a status glyph, keeps a leading bracket or quote.
const clean = (s) => (s ?? "").replace(/^[^\p{L}\p{N}\p{Ps}\p{Pi}]+/u, "").replace(/^\[ [!.] \] /, "").trim();
const TAB_HEIGHT = 35;

// A tab Herdr named (unnamed, or after its program) follows its agent's live
// title, as the agents list does; a name the person gave stays.
function label(tab, lead) {
  const prog = lead?.program?.name;
  const base = tab.named ? tab.name : prog ?? "Terminal";
  if (!lead?.program?.agent) return base;
  const live = clean(lead.title);
  // clean() would strip a path's leading ~ or /: test the title with only its status glyph gone.
  const path = /^[~/]|^[A-Za-z]:\\/.test((lead.title ?? "").replace(/^[^\p{L}\p{N}~/]+/u, ""));
  const telling = live && live !== lead.terminal && live !== prog && !path && !live.includes("@") && live.toLowerCase() !== lead.program.key;
  return (tab.name === prog || !tab.named) && telling ? live : base;
}

// Black or white text, whichever reads better on a program's background.
function inkOn(hex) {
  const lin = v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  const [r, g, b] = [1, 3, 5].map(i => lin(parseInt(hex.slice(i, i + 2), 16)));
  const light = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return (light + 0.05) / 0.05 >= 1.05 / (light + 0.05) ? "#000000" : "#ffffff";
}

function mix(background, foreground, weight) {
  return "#" + [1, 3, 5].map(i => {
    const base = parseInt(background.slice(i, i + 2), 16);
    const ink = parseInt(foreground.slice(i, i + 2), 16);
    return Math.round(base + (ink - base) * weight).toString(16).padStart(2, "0");
  }).join("");
}

function shownPanel(panel, body) {
  return panel && !panel.hidden ? body?.active ?? null : null;
}

function savedPanels() {
  try {
    const panels = JSON.parse(localStorage.getItem("panels") ?? "{}");
    if (panels && typeof panels === "object" && !Array.isArray(panels)) return panels;
  } catch {}
  return {};
}

const CHROME_NODES = {
  light: { chrome: "#f2f2f2", panel: "#ffffff", divider: "#e2e3e6" },
  dark: { chrome: "#14161a", panel: "#1b1e24", divider: "#2a2f3a" },
};

function isDarkChrome(root = layout()) {
  const bg = root?.background;
  if (typeof bg === "string" && /^#[0-9a-f]{6}/i.test(bg)) {
    const [r, g, b] = [1, 3, 5].map(i => parseInt(bg.slice(i, i + 2), 16));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b < 128;
  }
  return shared("mission.appearance") === "dark";
}

function applyChromeMode(dark) {
  const root = layout();
  if (!root) return;
  const clone = JSON.parse(JSON.stringify(root));
  const c = dark ? CHROME_NODES.dark : CHROME_NODES.light;
  clone.background = c.chrome;
  const sidebar = findNode(clone, "sidebar");
  if (sidebar) sidebar.background = c.chrome;
  const sidebarLists = findNode(clone, "sidebar-lists");
  if (sidebarLists?.divider) sidebarLists.divider.color = c.divider;
  const panel = findNode(clone, "panel");
  if (panel) panel.background = c.panel;
  const cols = findNode(clone, "columns");
  if (cols) {
    cols.background = c.panel;
    if (cols.corners) cols.corners.outside = c.chrome;
    if (cols.divider) cols.divider.color = c.divider;
  }
  setShared("mission.appearance", dark ? "dark" : "light");
  run("layout.set", { layout: clone });
}

const PAPER_LIGHT = {
  background: "#ffffff",
  canvas: "#f5f5f5",
  chrome: "#f2f2f2",
  surface: "#f7f7f8",
  popover: "#ffffff",
  raised: "#ffffff",
  hover: "#e6e6e8",
  selected: "#e2e3e6",
  border: "#e2e3e6",
  input: "#d1d3d8",
  foreground: "#1f2328",
  muted: "#59636e",
  dim: "#7d8590",
  accent: "#2563eb",
  accent_foreground: "#ffffff",
  solid: "#1f2328",
  solid_foreground: "#ffffff",
  selection: "#dbeafe",
  working: "#b45309",
  blocked: "#dc2626",
  done: "#2563eb",
  idle: "#6e7781",
  unknown: "#8c959f",
  ansi1: "#cf222e",
  ansi2: "#1a7f37",
  ansi3: "#9a6700",
  ansi4: "#0969da",
  ansi5: "#8250df",
  ansi6: "#0e7490",
};
const DARK_CHROME = {
  background: "#1b1e24",
  canvas: "#14161a",
  chrome: "#14161a",
  surface: "#22262e",
  popover: "#1f232b",
  raised: "#2b313c",
  hover: "#2a303b",
  selected: "#313846",
  border: "#2e3440",
  input: "#3d4554",
  foreground: "#e6edf3",
  muted: "#9aa5b4",
  dim: "#7c8696",
  accent: "#58a6ff",
  accent_foreground: "#0d1117",
  solid: "#e6edf3",
  solid_foreground: "#14161a",
  selection: "#1f3b5c",
  working: "#e3b341",
  blocked: "#ff7b72",
  done: "#58a6ff",
  idle: "#7d8590",
  unknown: "#6e7681",
  ansi1: "#ff7b72",
  ansi2: "#56d364",
  ansi3: "#e3b341",
  ansi4: "#58a6ff",
  ansi5: "#bc8cff",
  ansi6: "#39c5cf",
};
function chromeTheme(root = layout()) {
  return { ...theme(), ...(isDarkChrome(root) ? DARK_CHROME : PAPER_LIGHT) };
}

export default class Tabs extends View {
  init(_props, cx) {
    // Opened as the popup listing tabs scrolled out of view.
    if (props()?.hidden) {
      this.menu = { ids: props().hidden, at: 0, focus: cx.focus_handle(), scroll: ScrollHandle.new() };
      this.menu.focus.focus();
      return;
    }
    if (props()?.columnMenu) {
      this.columnMenu = { focus: cx.focus_handle() };
      this.columnMenu.focus.focus();
      return;
    }
    this.pressed = null;
    this.scroll = ScrollHandle.new();
    this.swipe = { acc: 0, steps: 0, at: 0, last: 0 };
    this.shown = [];
    this.widths = new Map();
    this.edges = { left: [], right: [] };
    if (!checking()) {
      cx.spawn(async cx => {
        for (;;) {
          const cmd = await nextCommand();
          if (cmd === "toggle_appearance") applyChromeMode(!isDarkChrome());
          else if (cmd === "dark") applyChromeMode(true);
          else if (cmd === "light") applyChromeMode(false);
          cx.notify();
        }
      });
    }
  }

  // The scroll position only settles after layout: look once things have moved.
  measure(cx) {
    if (!this.shown.length || this.measuring) return;
    this.measuring = cx.timer.after(30, cx => {
      this.measuring = null;
      // Size observers schedule a fresh measurement when the strip gets space.
      const next = this.hidden(), key = e => `${e.left}|${e.right}`;
      if (key(next) !== key(this.edges)) { this.edges = next; cx.notify(); }
    });
  }

  // Tabs at least partly scrolled out of view on each side, nearest first.
  hidden() {
    const off = this.scroll.offset().x, view = this.scroll.viewport_size().width;
    const left = [], right = [];
    if (view <= 0) return { left, right };
    let x = 0;
    for (const { id } of this.shown) {
      const w = this.widths.get(id);
      if (w === undefined) return this.edges;
      if (x < off - 1) left.unshift(id);
      else if (x + w > off + view + 1) right.push(id);
      x += w;
    }
    return { left, right };
  }

  savePanel(space, value) {
    const panels = savedPanels();
    if (checking() || panels[space] === value) return;
    localStorage.setItem("panels", JSON.stringify({ ...panels, [space]: value }));
  }

  showPanel(value, cx) {
    const pending = { want: value };
    this.pending = pending;
    // The commands and a reset can both land before the next paint.
    cx.timer.after(1000, cx => {
      if (this.pending !== pending) return;
      this.pending = null;
      cx.notify();
    });
    if (value) {
      run("layout.select", { stack: "panel-body", child: value });
      run("layout.show", { id: "panel" });
    } else {
      const mainNode = findNode(layout(), "main");
      if (mainNode?.hidden) run("layout.show", { id: "main" });
      run("layout.hide", { id: "panel" });
    }
  }

  toggleTerminal(cx) {
    const root = layout();
    const mainNode = findNode(root, "main");
    const panelNode = findNode(root, "panel");
    if (mainNode?.hidden) {
      run("layout.show", { id: "main" });
    } else {
      if (panelNode?.hidden) {
        run("layout.select", { stack: "panel-body", child: "board" });
        run("layout.show", { id: "panel" });
      }
      run("layout.hide", { id: "main" });
    }
    cx.notify();
  }

  choosePanel(space, value, cx) {
    if (space) this.savePanel(space.id, value);
    this.showPanel(value, cx);
  }

  syncSidebar(sidebar) {
    const previous = this.sidebarMode;
    const mode = this.sidebarMode = sidebarMode();
    if (!sidebar) return;

    const width = sidebar.size?.px ?? DEFAULT_SIDEBAR_WIDTH;
    // Only on a switch from rail, or while hidden: a visible sidebar being dragged narrow is the user's.
    if (mode === "hide" && !expanded(width) && (previous === "rail" || sidebar.hidden)) {
      if (previous === "rail" && !sidebar.hidden) hideSidebar();
      const remembered = shared(sidebarWidthKey());
      resizeSidebar(expanded(remembered) ? remembered : DEFAULT_SIDEBAR_WIDTH);
    } else if (mode === "rail" && previous === "hide" && sidebar.hidden) {
      if (expanded(width)) setShared(sidebarWidthKey(), width);
      resizeSidebar(railWidth());
      showSidebar();
    }
  }

  // One tab per wheel notch. A touchpad or smooth-scrolling mouse sends many
  // small events per gesture: a short swipe or one smoothed notch (about
  // 25 px) switches one tab, a longer swipe keeps going a tab per 60 px, at
  // most one every 100 ms so each shows.
  wheel(e) {
    if (e.delta_lines) {
      if (e.delta_lines.y) run(e.delta_lines.y > 0 ? "tab.prev" : "tab.next");
      return;
    }
    const s = this.swipe, now = Date.now();
    // Phases often arrive only as moves (a macOS touchpad included): a pause
    // or a turn starts a new gesture.
    if (e.touch_phase === "started" || now - s.at > 250 || e.delta.y * s.acc < 0) Object.assign(s, { acc: 0, steps: 0 });
    s.at = now;
    s.acc += e.delta.y;
    const need = s.steps ? 60 : 20;
    if (Math.abs(s.acc) < need || now - s.last < 100) return;
    s.acc -= Math.sign(s.acc) * need;
    s.steps++;
    s.last = now;
    run(e.delta.y > 0 ? "tab.prev" : "tab.next");
  }

  // The first space follows the saved layout clicks. Only a space switch
  // restores a panel from the tab row's own store.
  syncPanel(space, panel, body, enabled, cx) {
    if (!space || !panel) return;
    const now = shownPanel(panel, body);
    const stored = savedPanels()[space.id];
    if (space.id !== this.space) {
      const switching = this.space !== undefined;
      this.space = space.id;
      this.pending = null;
      const want = enabled.includes(stored) ? stored : null;
      if (switching && want !== now) {
        this.showPanel(want, cx);
        return;
      }
    }
    if (this.pending && this.pending.want !== now) return;
    this.pending = null;
    // Keep choices for panels available in a different composition.
    if (now !== null || typeof stored !== "string" || enabled.includes(stored)) {
      this.savePanel(space.id, now);
    }
  }

  renderMenu(t) {
    const close = () => closeOverlay(props().overlay);
    const allPanes = panes();
    const tabs = (spaces().find(s => s.active)?.tabs ?? []).filter(tab => this.menu.ids.includes(tab.id));
    const pick = tab => { close(); run("tab.select", { id: tab.id }); };
    return v_flex().id("hidden-tabs").track_focus(this.menu.focus).w_full().min_h(0).p(5).bg(t.popover).text_size(12.8)
      .when(tabs.length > 9, el => el.h(300).overflow_y_scrollbar().mode("hover").track_scroll(this.menu.scroll))
      .on_key_down((e, cx) => {
        if (e.key === "escape") close();
        else if ((e.key === "up" || e.key === "down") && tabs.length) {
          this.menu.at = (this.menu.at + (e.key === "down" ? 1 : tabs.length - 1)) % tabs.length;
          if (tabs.length > 9) this.menu.scroll.scroll_to_item(this.menu.at);
        }
        else if (e.key === "enter") { if (tabs[this.menu.at]) pick(tabs[this.menu.at]); }
        else return;
        cx.stop_propagation();
        cx.notify();
      })
      .children(tabs.map((tab, i) => {
        const lead = allPanes.find(p => p.tab === tab.id && p.program?.agent) ?? allPanes.find(p => p.tab === tab.id);
        const program = lead?.program;
        return h_flex().id(`hidden-tab-${tab.id}`).h(31).px(8).gap(9).rounded(7).items_center().flex_none()
          .text_color(t.foreground).when(i === this.menu.at, el => el.bg(t.selected)).hover(s => s.bg(t.hover)).cursor_pointer()
          .on_click(() => pick(tab))
          .child(div().size(14).flex_none().when(Boolean(program?.icon), el => el.child(program.tint ? svg(program.icon).size(14).text_color(t.muted) : image(program.icon).size(14))))
          .child(div().flex_1().min_w(0).truncate().child(label(tab, lead)))
          .when(tab.status === "working", el => el.child(svg("mods/workspace-chrome/spinner.svg").size(12).flex_none().text_color(t.working).spin(900)))
          .when(tab.status === "blocked" || tab.status === "done", el => el.child(div().size(6).rounded(3).flex_none().bg(t[tab.status])));
      }));
  }

  renderColumnMenu(t) {
    const close = () => closeOverlay(props().overlay);
    const root = layout();
    const activeKey = currentColumnKey(root);
    const panelNode = findNode(root, "panel");
    const bodyNode = findNode(root, "panel-body");
    const mainNode = findNode(root, "main");
    const space = spaces().find(s => s.active);
    const boardOn = Boolean(panelNode && !panelNode.hidden && bodyNode?.active === "board");
    const filesOn = Boolean(panelNode && !panelNode.hidden && bodyNode?.active === "files");
    const termOn = Boolean(mainNode && !mainNode.hidden);
    const dark = isDarkChrome(root);

    return v_flex().id("column-order-menu").track_focus(this.columnMenu.focus).w_full().min_h(0).p(6).gap(3).bg(t.popover).text_size(12.5)
      .on_key_down((e, cx) => {
        if (e.key === "escape") { close(); cx.stop_propagation(); }
      })
      .child(div().px(8).py(3).text_size(11).font_medium().text_color(t.dim).child("COLUMN ORDER"))
      .children(COLUMN_ORDERS.map(opt => {
        const selected = opt.key === activeKey;
        return h_flex().id(`col-order-${opt.key}`).h(29).px(8).gap(8).rounded(6).items_center().justify_between()
          .text_color(selected ? t.foreground : t.muted)
          .when(selected, el => el.bg(t.selected).font_medium())
          .hover(s => s.bg(t.hover).text_color(t.foreground)).cursor_pointer()
          .on_click(() => { reorderColumns(opt.ids); close(); })
          .child(div().truncate().child(opt.label))
          .when(selected, el => el.child(svg("mods/workspace-chrome/check.svg").size(13).flex_none().text_color(t.accent)));
      }))
      .child(div().my(3).h(1).bg(t.border))
      .child(div().px(8).py(3).text_size(11).font_medium().text_color(t.dim).child("PANELS (SIDEBAR ALWAYS ON)"))
      .child(
        h_flex().id("col-toggle-board").h(29).px(8).gap(8).rounded(6).items_center().justify_between()
          .text_color(t.foreground).hover(s => s.bg(t.hover)).cursor_pointer()
          .on_click((_e, cx) => { this.choosePanel(space, boardOn ? null : "board", cx); close(); })
          .child("Mission Control")
          .child(div().text_size(11).text_color(boardOn ? t.accent : t.dim).child(boardOn ? "Shown" : "Hidden"))
      )
      .child(
        h_flex().id("col-toggle-files").h(29).px(8).gap(8).rounded(6).items_center().justify_between()
          .text_color(t.foreground).hover(s => s.bg(t.hover)).cursor_pointer()
          .on_click((_e, cx) => { this.choosePanel(space, filesOn ? null : "files", cx); close(); })
          .child("Files")
          .child(div().text_size(11).text_color(filesOn ? t.accent : t.dim).child(filesOn ? "Shown" : "Hidden"))
      )
      .child(
        h_flex().id("col-toggle-terminal").h(29).px(8).gap(8).rounded(6).items_center().justify_between()
          .text_color(t.foreground).hover(s => s.bg(t.hover)).cursor_pointer()
          .on_click((_e, cx) => { this.toggleTerminal(cx); close(); })
          .child("Terminal")
          .child(div().text_size(11).text_color(termOn ? t.accent : t.dim).child(termOn ? "Shown" : "Hidden"))
      )
      .child(div().my(3).h(1).bg(t.border))
      .child(
        h_flex().id("col-toggle-appearance").h(29).px(8).gap(8).rounded(6).items_center().justify_between()
          .text_color(t.foreground).hover(s => s.bg(t.hover)).cursor_pointer()
          .on_click(() => { applyChromeMode(!dark); close(); })
          .child(h_flex().items_center().gap(7)
            .child(svg(`mods/mission-tabs/${dark ? "sun" : "moon"}.svg`).size(13).text_color(t.muted))
            .child("Chrome appearance"))
          .child(div().text_size(11).text_color(t.accent).child(dark ? "Dark" : "Light"))
      );
  }

  render(cx) {
    const root = layout();
    const dark = isDarkChrome(root);
    const t = chromeTheme(root);
    if (this.menu) return this.renderMenu(t);
    if (this.columnMenu) return this.renderColumnMenu(t);
    const space = spaces().find(p => p.active);
    const shown = space?.tabs ?? [];
    const active = shown.findIndex(tab => tab.active);
    const selected = shown[active]?.id;
    const allPanes = panes();
    const sidebar = findNode(root, SIDEBAR.id), w = window();
    rememberWidth(root, sidebar);
    this.syncSidebar(sidebar);
    // Tabs span the full top bar, so always leave room for macOS traffic lights on the left.
    const lightsPadding = w?.platform === "macos" && w.titlebar === "none" && !w.fullscreen && root?.traffic_lights
      ? (root.traffic_lights[0] + 64) / settings().zoom
      : 0;
    if (selected !== this.selected || active !== this.selectedIndex) {
      this.selected = selected;
      this.selectedIndex = active;
      if (active >= 0) this.scroll.scroll_to_item(active);
    }
    const enabled = ["files", "board"];
    const windows = w?.platform === "windows";
    const rowWidth = (this.rowWidth ?? Infinity) / settings().zoom;
    const captions = w?.buttons ? 3 * (windows ? 28 : 22) + 2 * 8 + 16 : 0;
    const restore = sidebar?.hidden ? 28 : 0;
    const compact = rowWidth - Math.max(11, lightsPadding) - 12 - captions - restore - 28 < 90;
    const left = Math.max(compact ? 4 : 11, lightsPadding);
    const right = compact ? 4 : 12;
    const captionWidth = w?.buttons && compact ? 3 * 20 + 2 * 4 : captions;
    const tabRoom = rowWidth - left - right - restore - captionWidth - 28;
    // Keep room for the active tab before giving any of it to the panels.
    const panelWidths = (enabled.includes("files") ? 64 : 0) + (enabled.includes("board") ? 76 : 0) + 92 + 30 + 34;
    const iconWidths = (enabled.filter(panel => panel === "files" || panel === "board").length + 3) * 32;
    const panelLabels = tabRoom >= 110 + panelWidths;
    const panelIcons = panelLabels || tabRoom >= 110 + iconWidths;
    const tabWidth = tabRoom - (panelLabels ? panelWidths : panelIcons ? iconWidths : 0);
    const narrowTab = tabWidth < 145;

    const stop = (_e, cx) => cx.stop_propagation();
    const button = (id, icon, label, action, round = false, size = round ? 22 : 28) => div().id(id).size(size).flex_none().flex().items_center().justify_center()
      .rounded(round ? size / 2 : 6).when(round, el => el.bg(t.raised)).text_color(t.muted).hover(s => s.bg(t.hover).text_color(t.foreground))
      .accessibility_label(label).tooltip(label).on_mouse_down("left", stop).on_click(action).child(icon);
    // A full-screen program that paints its own background (black, say) fills the sheet under the
    // active tab: the tab takes that color too, so it still reads as part of the sheet.
    const onSheet = allPanes.filter(p => p.tab === selected);
    const sheetColor = (onSheet.find(p => p.zoomed) ?? (onSheet.length === 1 ? onSheet[0] : null))?.program_background ?? null;
    const sheetInk = sheetColor && inkOn(sheetColor);
    const closeInk = sheetColor && mix(sheetColor, sheetInk, 0.78);
    const foot = side => svg(`mods/mission-tabs/foot-${side}.svg`).size(9).absolute().bottom(0).text_color(sheetColor ?? t.background);
    const item = (c, i) => {
      const lead = allPanes.find(p => p.tab === c.id && p.program?.agent) ?? allPanes.find(p => p.tab === c.id);
      const program = lead?.program;
      const name = label(c, lead);
      const programSheet = c.active && sheetColor;
      const ink = c.active ? sheetInk ?? t.foreground : t.muted;
      const squeeze = c.active && narrowTab;
      const tab = h_flex().id(`tab-${c.id}`).h(TAB_HEIGHT).px(squeeze ? 4 : 13).gap(squeeze ? 4 : 7).rounded_t(9).items_center().flex_none().text_size(12.5)
        .when(c.active, el => el.bg(sheetColor ?? t.background).font_medium()
          .when(Number.isFinite(tabWidth), tab => tab.max_w(Math.max(0, tabWidth - (compact ? 0 : 18))).tooltip(name)))
        .when(!programSheet, el => el.hover(s => s.bg(t.hover)))
        .text_color(ink)
        .on_mouse_down("left", (e, cx) => { cx.stop_propagation(); this.pressed = c.id; if (e.click_count === 2) run("tab.rename", { id: c.id }); })
        .on_mouse_up("left", () => {
          const from = this.pressed; this.pressed = null;
          if (from && from !== c.id && shown.some(tab => tab.id === from)) run("tab.move", { id: from, index: i + 1 });
          else run("tab.select", { id: c.id });
        })
        .on_mouse_down("right", (_e, cx) => { cx.stop_propagation(); openOverlay({ mod: "menu", kind: "popup", width: 200, props: { tab: "tab", target: { id: c.id, space: space.id } } }); })
        .when(Boolean(program?.icon), el => el.child(div().flex_none().opacity(c.active ? 1 : 0.6)
          .child(program.tint ? svg(program.icon).size(14).text_color(ink) : image(program.icon).size(14))))
        .child(div().min_w(0).max_w(170).truncate().child(name))
        .when(!squeeze && Boolean(c.zoomed), el => el.child(svg("mods/pane/unzoom.svg").size(12).flex_none().text_color(t.accent)))
        .when(!squeeze && c.status === "working", el => el.child(svg("mods/workspace-chrome/spinner.svg").size(12).flex_none().text_color(t.working).spin(900)))
        .when(!squeeze && (c.status === "blocked" || c.status === "done"), el => el.child(div().size(6).rounded(3).bg(t[c.status])))
        .when(c.active && !squeeze, el => el.child(div().id(`close-${c.id}`).flex_none().text_color(closeInk ?? t.dim).hover(s => s.text_color(ink))
          .accessibility_label("Close tab").tooltip("Close tab")
          .on_mouse_down("left", stop).on_click((_e, cx) => { cx.stop_propagation(); run("tab.close", { id: c.id }); }).child(svg("mods/pane/close.svg").size(12))));
      return h_flex().id(`tab-slot-${c.id}`).relative().h(TAB_HEIGHT).items_start().flex_none()
        .when(c.active && !compact, el => el.px(9))
        // A rename or status dot on this or an earlier tab can push the active one out.
        .on_size_change((size, cx) => {
          this.widths.set(c.id, size.width / settings().zoom);
          if (i <= active) { this.scroll.scroll_to_item(active); cx.notify(); }
          this.measure(cx);
        })
        .child(tab)
        .when(c.active && !compact, el => el.child(foot("left").left(0)))
        .when(c.active && !compact, el => el.child(foot("right").right(0)));
    };
    this.shown = shown;
    const ids = new Set(shown.map(tab => tab.id));
    for (const id of this.widths.keys()) if (!ids.has(id)) this.widths.delete(id);
    if (!shown.length) {
      this.measuring?.cancel();
      this.measuring = null;
      this.edges = { left: [], right: [] };
    }
    const shape = `${[...ids]}|${selected}|${this.rowWidth}`;
    if (shape !== this.shape) { this.shape = shape; this.measure(cx); }
    const hiddenLeft = this.edges.left.filter(id => ids.has(id)), hiddenRight = this.edges.right.filter(id => ids.has(id));
    // How many tabs are off that side; a click lists them.
    const more = (side, hidden) => div().h(TAB_HEIGHT).self_end().flex_none().flex().items_center().when(side === "left", el => el.mr(4)).when(side === "right", el => el.ml(4).mr(6))
      .child(h_flex().id(`more-${side}`).h(22).px(7).items_center().rounded(11).text_size(11.5).font_medium()
        .bg(t.raised).text_color(t.muted).hover(s => s.bg(t.hover).text_color(t.foreground))
        .accessibility_label(`${hidden.length} more tabs`).tooltip(`${hidden.length} more`)
        .on_mouse_down("left", stop).on_click(() => openOverlay({ mod: "mission-tabs", kind: "popup", width: 220,
          height: Math.min(310, hidden.length * 31 + 10), props: { hidden } }))
        .child(side === "left" ? `‹ ${hidden.length}` : `${hidden.length} ›`));
    const rect = PathBuilder.fill().move_to("0%", "0%").line_to("100%", "0%").line_to("100%", "100%").line_to("0%", "100%").close().build();
    const fade = side => div().absolute().top(0).h_full().w(36).when(side === "left", el => el.left(0)).when(side === "right", el => el.right(0))
      .child(globalThis.window.paint_path(rect, Background.linear_gradient(side === "left" ? 270 : 90, `${t.chrome}00`, t.chrome)).absolute().top(0).left(0).size_full());
    const panel = findNode(root, "panel"), body = findNode(root, "panel-body"), mainNode = findNode(root, "main");
    this.syncPanel(space, panel, body, enabled, cx);
    const spaceAgents = space ? agents().filter(a => a.space === space.id) : [];
    const hasBlocked = spaceAgents.some(a => a.status === "blocked");
    const hasWorking = spaceAgents.some(a => a.status === "working");
    const boardHiddenDot = Boolean((!panel || panel.hidden || body?.active !== "board") && (hasBlocked || hasWorking));
    const termOn = Boolean(mainNode && !mainNode.hidden);
    const panelButton = (id, label, icon, showDot = false, dotColor = t.working) => {
      const on = panel && !panel.hidden && body?.active === id;
      return h_flex().id(`panel-${id}`).relative().h(28).px(9).gap(6).flex_none().items_center().rounded(7)
        .accessibility_label(label).when(!panelLabels, el => el.tooltip(label))
        .text_size(12.5).when(on, el => el.bg(t.selected)).text_color(on ? t.foreground : t.muted)
        .hover(s => s.bg(t.hover)).on_mouse_down("left", stop)
        .on_click((_e, cx) => this.choosePanel(space, on ? null : id, cx))
        .child(svg(icon).size(14))
        .when(panelLabels, el => el.child(label))
        .when(showDot, el => el.child(div().absolute().top(3).right(3).size(6).rounded_full().bg(dotColor)));
    };
    const terminalButton = h_flex().id("panel-terminal").h(28).px(9).gap(6).flex_none().items_center().rounded(7)
      .accessibility_label("Terminal").tooltip(termOn ? "Hide terminal (expands board)" : "Show terminal")
      .text_size(12.5).when(termOn, el => el.bg(t.selected)).text_color(termOn ? t.foreground : t.muted)
      .hover(s => s.bg(t.hover)).on_mouse_down("left", stop)
      .on_click((_e, cx) => this.toggleTerminal(cx))
      .child(svg("mods/workspace-chrome/terminal.svg").size(14))
      .when(panelLabels, el => el.child("Terminal"));
    const themeButton = h_flex().id("panel-appearance").h(28).px(7).flex_none().items_center().justify_center().rounded(7)
      .accessibility_label(dark ? "Switch to light mode" : "Switch to dark mode")
      .tooltip(dark ? "Switch to light mode" : "Switch to dark mode")
      .text_color(t.muted).hover(s => s.bg(t.hover).text_color(t.foreground)).on_mouse_down("left", stop)
      .on_click(() => applyChromeMode(!dark))
      .child(svg(`mods/mission-tabs/${dark ? "sun" : "moon"}.svg`).size(14));
    const columnsButton = h_flex().id("panel-columns").h(28).px(7).flex_none().items_center().justify_center().rounded(7)
      .accessibility_label("Column order").tooltip("Reorder columns & toggle panels")
      .text_color(t.muted).hover(s => s.bg(t.hover).text_color(t.foreground)).on_mouse_down("left", stop)
      .on_click(() => openOverlay({ mod: "mission-tabs", kind: "popup", width: 256, height: 382, props: { columnMenu: true } }))
      .child(svg("mods/workspace-chrome/panel-left.svg").size(14));
    const windowIcon = name => svg(`mods/tabs/win-${name}.svg`).size(windows && !compact ? 16 : 14);
    const captionSize = compact ? 20 : windows ? 28 : 22;
    return h_flex().id("sheet-tab-row").relative().size_full().min_w(0).pl(left).pr(right)
      .on_size_change(({ width }, cx) => {
        if (width === this.rowWidth) return;
        this.rowWidth = width;
        cx.notify();
      })
      .on_window_mouse_move(e => { if (e.pressed_button !== "left") this.pressed = null; })
      .on_mouse_up("left", () => { this.pressed = null; })
      .on_scroll_wheel((e, cx) => { this.wheel(e); this.measure(cx); })
      .when(Boolean(sidebar?.hidden), el => el.child(h_flex().h(TAB_HEIGHT).self_end().flex_none().items_center()
        .child(Button.new("restore-sidebar").size(28).flex_none().flex().items_center().justify_center().rounded(6)
          .text_color(t.muted).hover(s => s.bg(t.hover).text_color(t.foreground)).focus(s => s.bg(t.selected))
          .accessibility_label("Show sidebar").tooltip("Show sidebar").on_mouse_down("left", stop)
          .on_click(toggleSidebar).child(svg("mods/workspace-chrome/sidebar.svg").size(15)))))
      .when(hiddenLeft.length > 0, el => el.child(more("left", hiddenLeft)))
      .child(div().relative().flex_initial().min_w(0).h_full()
        .child(h_flex().id("tab-scroll").h_full().items_end().overflow_x_scroll().track_scroll(this.scroll)
          .on_size_change((_size, cx) => { if (active >= 0) { this.scroll.scroll_to_item(active); cx.notify(); } this.measure(cx); })
          .children(shown.map(item)))
        .when(hiddenLeft.length > 0, el => el.child(fade("left")))
        .when(hiddenRight.length > 0, el => el.child(fade("right"))))
      .when(hiddenRight.length > 0, el => el.child(more("right", hiddenRight)))
      .child(div().h(TAB_HEIGHT).self_end().flex_none().flex().items_center()
        .child(button("tab-new", svg("mods/workspace-chrome/plus.svg").size(15), "New tab", () => openOverlay({ mod: "new-menu", kind: "popup", width: 250, height: 512 }))))
      .child(div().flex_1())
      .child(h_flex().h(TAB_HEIGHT).self_end().flex_none().items_center().gap(2)
        .when(panelIcons && enabled.includes("files"), el => el.child(panelButton("files", "Files", "mods/files/file.svg")))
        .when(panelIcons && enabled.includes("board"), el => el.child(panelButton("board", "Board", "mods/workspace-chrome/layers.svg", boardHiddenDot, hasBlocked ? t.blocked : t.working)))
        .when(panelIcons, el => el.child(terminalButton))
        .child(themeButton)
        .child(columnsButton)
        .when(w?.buttons, el => el.child(h_flex().ml(compact ? 0 : 16).gap(compact ? 4 : 8).flex_none()
          .child(button("minimize", windowIcon("min"), "Minimize", () => run("window.minimize"), !windows, captionSize))
          .child(button("maximize", windowIcon(w.maximized ? "restore" : "max"), w.maximized ? "Restore" : "Maximize", () => run("window.maximize"), !windows, captionSize))
          .child(button("close-window", windowIcon("close"), "Close window", () => run("window.close"), !windows, captionSize)))));
  }
}
