import { View, div, svg } from "gpui-kit";
import { h_flex, v_flex, ScrollHandle } from "gpui-base";
import {
  spaces,
  agents,
  panes,
  focused,
  layout,
  readTextFile,
  watchFolder,
  theme,
  window,
  props,
  run,
  shared,
  checking,
  exec,
} from "herdr";

function findLayoutNode(node, id) {
  if (!node) return null;
  if (node.id === id) return node;
  for (const child of node.children ?? []) {
    const found = findLayoutNode(child, id);
    if (found) return found;
  }
  return null;
}

function alpha(hex, aa) {
  if (typeof hex !== "string") return "#88888822";
  return hex.length === 7 && hex.startsWith("#") ? `${hex}${aa}` : hex;
}

function activeSpaceLocation() {
  const space = spaces().find(s => s.active);
  const f = focused();
  const pane = f?.pane ? panes().find(p => p.pane === f.pane) : null;
  const on = space?.machine ?? null;
  const cwd = space?.folder || pane?.cwd || f?.cwd || null;
  return { space, cwd, on };
}

function formatAge(ms) {
  if (!ms || !Number.isFinite(ms)) return "";
  const secs = Math.max(0, Math.floor((Date.now() - ms) / 1000));
  if (secs < 60) return `${secs}s`;
  const mins = Math.floor(secs / 60);
  if (mins < 60) return `${mins}m`;
  const hrs = Math.floor(mins / 60);
  return `${hrs}h ${mins % 60}m`;
}

function parseTimestamp(val) {
  if (typeof val === "number") return val;
  if (typeof val === "string") {
    const parsed = Date.parse(val);
    if (!Number.isNaN(parsed)) return parsed;
  }
  return null;
}

function statusMeta(status, t) {
  switch (status) {
    case "working":
    case "in_flight":
      return { label: "Working", color: t.working, spin: true };
    case "waiting":
    case "waiting_return":
      return { label: "Waiting return", color: t.accent, spin: true };
    case "in_review":
    case "ready_for_review":
      return { label: "In review", color: t.accent, spin: false };
    case "blocked":
    case "hold":
      return { label: "Needs you", color: t.blocked, spin: false };
    case "done":
    case "completed":
    case "accepted":
      return { label: "Done", color: t.done, spin: false };
    case "stale":
      return { label: "Idle (board stale)", color: t.muted, spin: false };
    default:
      return { label: "Idle", color: t.muted, spin: false };
  }
}

function isLeadSeat(a) {
  const name = (a?.tab_name ?? "").toLowerCase();
  return name === "lead" || name === "release lead" || name.startsWith("lead ");
}

function cleanLiveTitle(a) {
  const raw = (a?.title ?? "").replace(/^[^\p{L}\p{N}\p{Ps}\p{Pi}]+/u, "").replace(/^\[ [!.] \] /, "").trim();
  if (!raw) return null;
  const prog = (a?.program?.name ?? "").toLowerCase();
  const key = (a?.program?.key ?? "").toLowerCase();
  if (raw.toLowerCase() === prog || raw.toLowerCase() === key || raw === a?.address) return null;
  if (/^[~/]|^[A-Za-z]:\\/.test(raw) || raw.includes("@")) return null;
  return raw;
}

function isDarkChrome(root = layout()) {
  const bg = root?.background;
  if (typeof bg === "string" && /^#[0-9a-f]{6}/i.test(bg)) {
    const [r, g, b] = [1, 3, 5].map(i => parseInt(bg.slice(i, i + 2), 16));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b < 128;
  }
  return shared("mission.appearance") === "dark";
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

function normalizePackets(board) {
  if (!board) return [];
  if (Array.isArray(board.packets)) return board.packets;
  const active = Array.isArray(board.active) ? board.active : [];
  const completed = Array.isArray(board.completed)
    ? board.completed.map(p => ({ ...p, status: p.status || "done" }))
    : [];
  return [...active, ...completed];
}

export default class PacketBoard extends View {
  init(_props, cx) {
    this.scroll = ScrollHandle.new();
    this.board = null;
    this.boardError = null;
    this.spaceKey = null;
    this.loading = false;
    this.watchPending = null;
    this.watchingDir = null;
    this.showCompleted = true;
    this.lastLoadedAt = 0;

    if (!checking()) {
      this.syncContext(cx, true);
      this.timer = cx.timer.every(1500, cx => this.tick(cx));
    }
  }

  async close() {
    this.stopWatch();
    this.timer?.cancel?.();
    this.timer = null;
  }

  stopWatch() {
    if (this.watchPending) {
      try {
        this.watchPending.cancel();
      } catch {}
      this.watchPending = null;
    }
    this.watchingDir = null;
  }

  tick(cx) {
    if (checking()) return;
    if (window()?.visible === false) return;
    const { cwd, on } = activeSpaceLocation();
    const key = `${on ?? ""}|${cwd ?? ""}`;
    if (key !== this.spaceKey) {
      this.syncContext(cx, true);
      return;
    }
    if (Date.now() - this.lastLoadedAt >= 4000) {
      this.loadBoard(cwd, on, cx);
    } else {
      // Refresh relative elapsed timers smoothly while active passes exist.
      const hasActive = normalizePackets(this.board).some(
        p => p.status !== "done" && p.status !== "completed" && p.status !== "accepted"
      );
      if (hasActive) cx.notify();
    }
  }

  syncContext(cx, force = false) {
    if (checking()) return;
    const { cwd, on } = activeSpaceLocation();
    const key = `${on ?? ""}|${cwd ?? ""}`;
    if (!force && key === this.spaceKey) return;
    this.spaceKey = key;
    this.board = null;
    this.boardError = null;
    this.stopWatch();
    if (!cwd) {
      cx.notify();
      return;
    }
    this.loadBoard(cwd, on, cx);
    if (!on) {
      this.startWatch(`${cwd}/artifacts`, cwd, on, cx);
    }
  }

  startWatch(dir, cwd, on, cx) {
    if (checking() || this.watchingDir === dir) return;
    this.stopWatch();
    this.watchingDir = dir;
    const targetKey = this.spaceKey;
    cx.spawn(async cx => {
      try {
        while (this.watchingDir === dir && this.spaceKey === targetKey) {
          this.watchPending = watchFolder(dir);
          const changed = await this.watchPending;
          if (!changed || !changed.length) break;
          if (this.watchingDir === dir && this.spaceKey === targetKey) {
            await this.loadBoard(cwd, on, cx);
          }
        }
      } catch {
        // artifacts/ may not exist yet; periodic tick will pick it up once created.
        if (this.watchingDir === dir) this.watchingDir = null;
      }
    });
  }

  async loadBoard(cwd, on, cx) {
    if (checking() || !cwd || this.loading) return;
    const targetKey = this.spaceKey;
    this.loading = true;
    try {
      const text = await readTextFile(`${cwd}/artifacts/board.json`, { on });
      if (this.spaceKey !== targetKey) return;
      this.lastLoadedAt = Date.now();
      if (text === null) {
        this.board = null;
        this.boardError = null;
      } else {
        try {
          this.board = JSON.parse(text);
          this.boardError = null;
          if (!on && !this.watchingDir) {
            this.startWatch(`${cwd}/artifacts`, cwd, on, cx);
          }
        } catch (err) {
          this.boardError = `board.json parse error: ${err?.message ?? err}`;
        }
      }
    } catch (err) {
      if (this.spaceKey === targetKey) {
        this.boardError = String(err?.message ?? err);
      }
    } finally {
      this.loading = false;
      cx.notify();
    }
  }

  findAgentForPacket(packet, spaceAgents) {
    if (!spaceAgents.length) return null;
    if (packet.to_terminal) {
      const byAddr = spaceAgents.find(a => a.address === packet.to_terminal);
      if (byAddr) return byAddr;
    }
    const target = (packet.to ?? "").toLowerCase();
    if (!target) return null;
    return (
      spaceAgents.find(a => (a.tab_name ?? "").toLowerCase() === target) ??
      spaceAgents.find(a => (a.tab_name ?? "").toLowerCase().includes(target)) ??
      null
    );
  }

  openArtifact(cwd, relPath) {
    if (checking() || !cwd || !relPath) return;
    const full = relPath.startsWith("/") ? relPath : `${cwd}/${relPath}`;
    exec("open", [full]).catch(() => {});
  }

  render(cx) {
    const t = chromeTheme();
    const { space, cwd, on } = activeSpaceLocation();
    const nextKey = `${on ?? ""}|${cwd ?? ""}`;
    if (!checking() && nextKey !== this.spaceKey) {
      this.syncContext(cx, true);
    }
    if (!checking() && window()?.visible && !this.timer) {
      this.timer = cx.timer.every(1500, cx => this.tick(cx));
    }

    const bare = Boolean(props()?.bare);
    const spaceAgents = space
      ? agents().filter(a => a.space === space.id)
      : agents();

    const packets = normalizePackets(this.board);
    const activePackets = packets.filter(
      p => p.status !== "done" && p.status !== "completed" && p.status !== "accepted"
    );
    const donePackets = packets.filter(
      p => p.status === "done" || p.status === "completed" || p.status === "accepted"
    );

    const workingCount = spaceAgents.filter(a => a.status === "working").length;
    const blockedCount = spaceAgents.filter(a => a.status === "blocked").length;

    const liveNonLead = spaceAgents.filter(a => !isLeadSeat(a));
    const liveLeadWorking = spaceAgents.some(a => isLeadSeat(a) && a.status === "working");
    const liveWorkingSeats = liveNonLead.filter(a => a.status === "working");
    const liveBlockedSeats = spaceAgents.filter(a => a.status === "blocked");

    // Reconcile board.json active packets with live hc agent status and synthesize
    // live cards for any active non-Lead seat not yet reflected in board.json.
    const matchedAddresses = new Set();
    const reconciledActive = activePackets.map(p => {
      const liveAgent = this.findAgentForPacket(p, spaceAgents);
      if (liveAgent?.address) matchedAddresses.add(liveAgent.address);
      const effectiveStatus = liveAgent
        ? liveAgent.status === "blocked"
          ? "blocked"
          : liveAgent.status === "working"
            ? "working"
            : liveAgent.status === "done"
              ? "waiting_return"
              : "stale"
        : p.status ?? "in_flight";
      return { packet: p, liveAgent, effectiveStatus, synthetic: false };
    });

    const hasLead = spaceAgents.some(isLeadSeat);
    const liveCandidates = this.board || hasLead ? liveNonLead : spaceAgents;
    const syntheticActive = liveCandidates
      .filter(a => (a.status === "working" || a.status === "blocked") && !matchedAddresses.has(a.address))
      .map(a => {
        const seatLabel = a.tab_name || a.address;
        const eff = a.status;
        const liveTitle = cleanLiveTitle(a);
        return {
          packet: {
            id: `live-${a.address}`,
            from: hasLead && !isLeadSeat(a) ? "Lead" : null,
            to: seatLabel,
            to_terminal: a.address,
            title: liveTitle || (eff === "blocked" ? `${seatLabel} needs your input` : `${seatLabel} is working`),
            status: eff,
            bullets: [
              eff === "blocked"
                ? `Waiting for input in ${a.address} - click Inspect to jump to terminal`
                : `Active turn in ${a.address}`,
            ],
            updated_at: a.since || null,
          },
          liveAgent: a,
          effectiveStatus: eff,
          synthetic: true,
        };
      });

    const statusRank = s => (s === "blocked" ? 0 : s === "working" ? 1 : s === "waiting_return" ? 2 : s === "in_review" ? 3 : 4);
    const displayActive = [...syntheticActive, ...reconciledActive].sort(
      (a, b) => statusRank(a.effectiveStatus) - statusRank(b.effectiveStatus)
    );
    const liveActiveCount = displayActive.filter(x => x.effectiveStatus !== "stale").length;

    const headerBadge =
      blockedCount > 0
        ? { text: `${blockedCount} needs you`, color: t.blocked }
        : liveActiveCount > 0
          ? { text: `${liveActiveCount} live`, color: t.working }
          : workingCount > 0
            ? { text: `${workingCount} working`, color: t.working }
            : { text: "All idle", color: t.muted };

    const rolePill = (label, color, isAccent = false) =>
      h_flex()
        .px(7)
        .py(2)
        .rounded(5)
        .items_center()
        .bg(isAccent ? alpha(color, "22") : t.raised)
        .text_size(11.5)
        .font_medium()
        .text_color(isAccent ? color : t.foreground)
        .child(label);

    const renderSeatChip = a => {
      const m = statusMeta(a.status, t);
      const seatName = a.tab_name || a.address;
      return h_flex()
        .id(`seat-${a.address}`)
        .px(8)
        .py(5)
        .gap(6)
        .rounded(7)
        .items_center()
        .bg(a.focused ? t.selected : t.surface)
        .border_1()
        .border_color(a.status === "blocked" ? t.blocked : a.status === "working" ? alpha(t.working, "66") : t.border)
        .hover(s => s.bg(t.hover))
        .cursor_pointer()
        .on_click(() => run("agent.focus", { terminal: a.address }))
        .child(
          m.spin
            ? svg("mods/workspace-chrome/spinner.svg").size(11).flex_none().text_color(m.color).spin(900)
            : div().size(7).rounded(4).flex_none().bg(m.color)
        )
        .child(div().text_size(12).font_medium().text_color(t.foreground).child(seatName))
        .child(div().text_size(11).text_color(t.muted).child(a.address));
    };

    const renderPacketCard = (entry, idx) => {
      const { packet: p, liveAgent, effectiveStatus } = entry;

      const meta = statusMeta(effectiveStatus, t);
      const fromLabel = p.from === null ? null : p.from || "Lead";
      const toLabel = p.to || liveAgent?.tab_name || "Seat";
      const targetAddr = p.to_terminal || liveAgent?.address || null;
      const bullets = Array.isArray(p.bullets) ? p.bullets.slice(0, 4) : [];
      const ts =
        effectiveStatus === "working" || effectiveStatus === "blocked" || effectiveStatus === "waiting_return"
          ? liveAgent?.since || parseTimestamp(p.updated_at || p.started_at)
          : parseTimestamp(p.updated_at || p.started_at) || liveAgent?.since || null;
      const age = formatAge(ts);
      const isHtml = typeof p.artifact === "string" && p.artifact.endsWith(".html");
      const artifactPath = p.artifact || p.receipt || null;
      const artifactLabel = artifactPath ? artifactPath.split("/").pop() : null;

      return v_flex()
        .id(`packet-${p.id ?? idx}`)
        .p(10)
        .gap(7)
        .rounded(9)
        .bg(t.surface)
        .border_1()
        .border_color(
          effectiveStatus === "blocked"
            ? t.blocked
            : effectiveStatus === "working"
              ? alpha(t.working, "55")
              : effectiveStatus === "waiting_return" || effectiveStatus === "in_review"
                ? alpha(t.accent, "55")
                : t.border
        )
        // Row 1: Handoff flow (Lead › Builder) + live status badge
        .child(
          h_flex()
            .w_full()
            .items_center()
            .justify_between()
            .gap(6)
            .child(
              h_flex()
                .items_center()
                .gap(5)
                .min_w(0)
                .when(Boolean(fromLabel) && fromLabel !== toLabel, el =>
                  el
                    .child(rolePill(fromLabel, t.muted, false))
                    .child(svg("mods/workspace-chrome/chevron-right.svg").size(12).flex_none().text_color(t.accent))
                )
                .child(rolePill(toLabel, meta.color, true))
            )
            .child(
              h_flex()
                .px(7)
                .py(2)
                .gap(5)
                .rounded(10)
                .items_center()
                .flex_none()
                .bg(alpha(meta.color, "1f"))
                .child(
                  meta.spin
                    ? svg("mods/workspace-chrome/spinner.svg").size(10).flex_none().text_color(meta.color).spin(900)
                    : div().size(6).rounded(3).flex_none().bg(meta.color)
                )
                .child(div().text_size(11).font_medium().text_color(meta.color).child(meta.label))
            )
        )
        // Row 2: Packet title
        .child(
          div()
            .text_size(13)
            .font_medium()
            .text_color(t.foreground)
            .child(p.title || "Untitled packet")
        )
        // Row 3: Concise bullets
        .when(bullets.length > 0, el =>
          el.child(
            v_flex()
              .gap(3)
              .children(
                bullets.map((b, bi) =>
                  h_flex()
                    .id(`b-${idx}-${bi}`)
                    .gap(6)
                    .items_start()
                    .child(div().text_size(11.5).text_color(t.accent).child("•"))
                    .child(div().flex_1().min_w(0).text_size(12).text_color(t.muted).child(String(b)))
                )
              )
          )
        )
        // Row 4: Footer actions (Inspect terminal + Open artifact/mockup + age)
        .child(
          h_flex()
            .w_full()
            .pt(3)
            .items_center()
            .justify_between()
            .gap(6)
            .child(
              h_flex()
                .items_center()
                .gap(6)
                .when(Boolean(targetAddr), el =>
                  el.child(
                    h_flex()
                      .id(`inspect-${p.id ?? idx}`)
                      .px(7)
                      .py(3)
                      .gap(4)
                      .rounded(5)
                      .items_center()
                      .bg(t.raised)
                      .text_size(11)
                      .text_color(t.muted)
                      .hover(s => s.bg(t.hover).text_color(t.foreground))
                      .cursor_pointer()
                      .on_click(() => run("agent.focus", { terminal: targetAddr }))
                      .child(svg("mods/workspace-chrome/terminal.svg").size(11))
                      .child(`Inspect ${targetAddr}`)
                  )
                )
                .when(Boolean(artifactPath && cwd && !on), el =>
                  el.child(
                    h_flex()
                      .id(`open-${p.id ?? idx}`)
                      .px(7)
                      .py(3)
                      .gap(4)
                      .rounded(5)
                      .items_center()
                      .bg(isHtml ? alpha(t.accent, "22") : t.raised)
                      .text_size(11)
                      .text_color(isHtml ? t.accent : t.muted)
                      .hover(s => s.bg(t.hover).text_color(t.foreground))
                      .cursor_pointer()
                      .on_click(() => this.openArtifact(cwd, artifactPath))
                      .child(svg("mods/workspace-chrome/file-text.svg").size(11))
                      .child(isHtml ? "Open mockup" : artifactLabel)
                  )
                )
            )
            .when(Boolean(age), el =>
              el.child(
                h_flex()
                  .items_center()
                  .gap(3)
                  .text_size(11)
                  .text_color(t.dim)
                  .child(svg("mods/workspace-chrome/clock.svg").size(10))
                  .child(age)
              )
            )
        );
    };

    const renderDoneRow = (p, idx) => {
      const artifactPath = p.artifact || p.receipt || null;
      const isHtml = typeof artifactPath === "string" && artifactPath.endsWith(".html");
      return h_flex()
        .id(`done-${p.id ?? idx}`)
        .px(8)
        .py(6)
        .gap(7)
        .rounded(7)
        .items_center()
        .justify_between()
        .bg(t.surface)
        .border_1()
        .border_color(t.border)
        .child(
          h_flex()
            .items_center()
            .gap(6)
            .flex_1()
            .min_w(0)
            .child(svg("mods/workspace-chrome/circle-check.svg").size(13).flex_none().text_color(t.done))
            .child(
              v_flex()
                .flex_1()
                .min_w(0)
                .gap(1)
                .child(div().text_size(12).font_medium().text_color(t.foreground).truncate().child(p.title || "Completed"))
                .child(
                  div()
                    .text_size(11)
                    .text_color(t.muted)
                    .truncate()
                    .child(
                      (p.from || "Lead") === (p.to || "Seat")
                        ? `${p.to || p.from || "Lead"}${p.summary ? ` · ${p.summary}` : ""}`
                        : `${p.from || "Lead"} › ${p.to || "Seat"}${p.summary ? ` · ${p.summary}` : ""}`
                    )
                )
            )
        )
        .when(Boolean(artifactPath && cwd && !on), el =>
          el.child(
            h_flex()
              .id(`done-open-${p.id ?? idx}`)
              .px(6)
              .py(2)
              .rounded(5)
              .items_center()
              .flex_none()
              .bg(isHtml ? alpha(t.accent, "22") : t.raised)
              .text_size(11)
              .text_color(isHtml ? t.accent : t.muted)
              .hover(s => s.bg(t.hover).text_color(t.foreground))
              .cursor_pointer()
              .on_click(() => this.openArtifact(cwd, artifactPath))
              .child(isHtml ? "Open" : "Receipt")
          )
        );
    };

    const liveBanner =
      liveBlockedSeats.length > 0
        ? {
            color: t.blocked,
            spin: false,
            text: `Needs your input: ${liveBlockedSeats.map(a => `${a.tab_name || a.address} (${a.address})`).join(", ")}`,
          }
        : liveWorkingSeats.length > 0
          ? {
              color: t.accent,
              spin: true,
              text: `${liveLeadWorking ? "Lead waiting on" : "Active now"}: ${liveWorkingSeats
                .map(a => `${a.tab_name || a.address} (${a.address})`)
                .join(", ")}`,
            }
          : null;

    return v_flex()
      .id("packet-board-root")
      .size_full()
      .min_w(0)
      .min_h(0)
      .when(!bare, el => el.bg(t.background))
      // Panel header (32px, matching Herdr's bare Files/Changes header)
      .child(
        h_flex()
          .h(32)
          .px(12)
          .flex_none()
          .items_center()
          .justify_between()
          .gap(8)
          .child(
            h_flex()
              .items_center()
              .gap(6)
              .child(svg("mods/workspace-chrome/layers.svg").size(14).text_color(t.muted))
              .child(div().text_size(12.5).font_medium().text_color(t.foreground).child("Mission Control"))
          )
          .child(
            h_flex()
              .items_center()
              .gap(6)
              .child(
                h_flex()
                  .px(7)
                  .py(2)
                  .rounded(10)
                  .items_center()
                  .bg(alpha(headerBadge.color, "1f"))
                  .text_size(11)
                  .font_medium()
                  .text_color(headerBadge.color)
                  .child(headerBadge.text)
              )
              .child(
                h_flex()
                  .id("board-collapse-btn")
                  .size(22)
                  .rounded(5)
                  .items_center()
                  .justify_center()
                  .text_color(t.dim)
                  .hover(s => s.bg(t.hover).text_color(t.foreground))
                  .cursor_pointer()
                  .tooltip("Hide Mission Control (expands terminal)")
                  .on_click(() => {
                    const mainNode = findLayoutNode(layout(), "main");
                    if (mainNode?.hidden) run("layout.show", { id: "main" });
                    run("layout.hide", { id: "panel" });
                  })
                  .child(svg("mods/pane/close.svg").size(12))
              )
          )
      )
      // Scrollable body
      .child(
        v_flex()
          .id("packet-board-scroll")
          .flex_1()
          .min_h(0)
          .px(12)
          .pb(14)
          .pt(4)
          .gap(12)
          .overflow_y_scrollbar()
          .mode("hover")
          .track_scroll(this.scroll)
          // Feature / Phase banner
          .when(Boolean(this.board?.feature || space?.name), el =>
            el.child(
              v_flex()
                .p(10)
                .gap(4)
                .rounded(9)
                .bg(t.raised)
                .child(
                  div()
                    .text_size(13)
                    .font_medium()
                    .text_color(t.foreground)
                    .child(this.board?.feature || space?.name || "Workspace")
                )
                .when(Boolean(this.board?.phase), el =>
                  el.child(div().text_size(12).text_color(t.muted).child(this.board.phase))
                )
                .when(Boolean(this.board?.branch || space?.branch), el =>
                  el.child(
                    h_flex()
                      .pt(2)
                      .items_center()
                      .gap(5)
                      .text_size(11)
                      .text_color(t.dim)
                      .child(svg("mods/workspace-chrome/git-branch.svg").size(11))
                      .child(this.board?.branch || space?.branch)
                  )
                )
                .when(Boolean(liveBanner), el =>
                  el.child(
                    h_flex()
                      .mt(4)
                      .px(8)
                      .py(5)
                      .gap(6)
                      .rounded(6)
                      .items_center()
                      .bg(alpha(liveBanner.color, "18"))
                      .child(
                        liveBanner.spin
                          ? svg("mods/workspace-chrome/spinner.svg").size(11).flex_none().text_color(liveBanner.color).spin(1100)
                          : div().size(7).rounded(4).flex_none().bg(liveBanner.color)
                      )
                      .child(
                        div()
                          .flex_1()
                          .min_w(0)
                          .text_size(11.5)
                          .text_color(t.foreground)
                          .child(liveBanner.text)
                      )
                  )
                )
            )
          )
          // Parse error notice if board.json is malformed
          .when(Boolean(this.boardError), el =>
            el.child(
              div()
                .p(8)
                .rounded(7)
                .bg(alpha(t.blocked, "1f"))
                .text_size(11.5)
                .text_color(t.blocked)
                .child(this.boardError)
            )
          )
          // Live Team strip
          .when(spaceAgents.length > 0, el =>
            el.child(
              v_flex()
                .gap(6)
                .child(div().text_size(11).font_medium().text_color(t.dim).child("LIVE TEAM (CLICK TO FOCUS)"))
                .child(h_flex().flex_wrap().gap(6).children(spaceAgents.map(renderSeatChip)))
            )
          )
          // Active Handoffs
          .child(
            v_flex()
              .gap(8)
              .child(
                div()
                  .text_size(11)
                  .font_medium()
                  .text_color(t.dim)
                  .child(`${this.board ? "ACTIVE PASSES" : "ACTIVE AGENTS"} (${displayActive.length})`)
              )
              .when(displayActive.length > 0, el =>
                el.children(displayActive.map(renderPacketCard))
              )
              .when(displayActive.length === 0, el =>
                el.child(
                  v_flex()
                    .p(10)
                    .gap(4)
                    .rounded(8)
                    .bg(t.surface)
                    .border_1()
                    .border_color(t.border)
                    .child(
                      div()
                        .text_size(12)
                        .text_color(t.muted)
                        .child(
                          this.board
                            ? "No passes currently in flight."
                            : "All agents in this space are idle."
                        )
                    )
                    .when(!this.board, el =>
                      el.child(
                        div()
                          .text_size(11.5)
                          .text_color(t.dim)
                          .child("Optional: write artifacts/board.json to display milestones, handoffs, and clickable receipts.")
                      )
                    )
                )
              )
          )
          // Completed Passes
          .when(donePackets.length > 0, el =>
            el.child(
              v_flex()
                .gap(6)
                .child(
                  h_flex()
                    .id("toggle-done")
                    .items_center()
                    .justify_between()
                    .cursor_pointer()
                    .on_click((_e, cx) => {
                      this.showCompleted = !this.showCompleted;
                      cx.notify();
                    })
                    .child(
                      div()
                        .text_size(11)
                        .font_medium()
                        .text_color(t.dim)
                        .child(`COMPLETED (${donePackets.length})`)
                    )
                    .child(
                      div()
                        .text_size(11)
                        .text_color(t.muted)
                        .child(this.showCompleted ? "Hide" : "Show")
                    )
                )
                .when(this.showCompleted, el => el.children(donePackets.map(renderDoneRow)))
            )
          )
      );
  }
}
