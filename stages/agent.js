/**
 * agent: "Send it to your agent. Every change lands in your code."
 *
 * Bare capture: today's editor fills the scene edge to edge. Each beat lifts
 * the one unit it is about out of its own region at 1:1 (the panel's text
 * size), over a 0.3 wash, and the avatar cursor acts on it.
 *
 *   0 Connect  actions-agent: the Actions tab's Agent section lifts with an
 *              amber ring and "Not connected". Connect to opens (Your agent,
 *              Another agent, MCP); Your agent; Connect, "Checking…"; the
 *              mark turns green and Model and Effort show (the capture's six
 *              rows).
 *   1 Send     the Notes and edits list lifts; ⌘↵ presses Send to chat (3);
 *              rows say Sent and "What your agent gets" shows row 1 as the
 *              brief writes it (its Source line); the run card opens under
 *              the list: Starting, Working (run-working under the wash: the
 *              pins turn); the agent asks "Edit src/components/startpage.tsx"
 *              and the rows say Asking (the pins drop their arcs); Allow;
 *              Working again.
 *   2 Review   Done: Undo takes Stop's place, rows Adapted/Done/Done, the log
 *              opens with the run's own lines (run-done under the wash: grey
 *              checks, the bigger headline).
 *   3 Pick     options: the selected headline lifts with the agent's options
 *              bar; Larger previews on it, Indigo previews and is kept; the
 *              bar closes.
 *
 * Every string is the product's, as the captures show it (manifest.json in
 * assets/shots/dezzi). Capture px are CSS px of the 1600 × 1000 captures; the
 * -2400 files are 1.5x, so a 1:1 slice stays sharp.
 *
 * The stage tells its section what the run is doing with a bubbling
 * `agent:run` event ({ beat, state, via }), so the avatar thinks only while
 * the card says Working (js/agent.js).
 *
 * Open: preview.html?stage=agent
 */

import { createStage, director, keycaps, shots, wash, lift, setDown, coverRect, place } from "./stagekit.js"

export const meta = {
  name: "agent",
  width: 1000,
  height: 625,
  compact: { below: 560, width: 358, height: 420 },
  beats: ["Connect", "Send", "Review", "Pick"],
  poster: 2,
  theme: "dark",
  className: "look-dezzi",
}

const CSS_ID = "stage-css-agent"
const CAP = { w: 1600, h: 1000 }
const SHOT = name => new URL(`../assets/shots/dezzi/${name}-2400.webp`, import.meta.url).href
const SHOTS = { connect: SHOT("actions-agent"), working: SHOT("run-working"), done: SHOT("run-done"), options: SHOT("options") }
// The pick unit's page is a slice of edit-base: the same selected headline
// with no options bar and no bar shadow on it, so the badge pill shows once
// the bar closes. A slice only, never a background layer.
const BASE = SHOT("edit-base")
const SPRITE = new URL("../assets/icons.svg", import.meta.url).href

// Which capture shows behind each rest, and which unit is lifted.
const BACK = { "-1": "connect", 0: "connect", 1: "working", 2: "done", 3: "options" }
const UNIT = { 0: "agent", 1: "list", 2: "list", 3: "pick" }

// Unit regions in capture px (measured in the -2400 files at 1.5x).
// agent: the Agent section, header to its last row (manifest agentSection).
// list: "Notes and edits" to the action row under the rows.
// pick: the agent's options bar and the selected headline with the flat page
// around them: the bar sits at (406, 202), the selection at 406–1174 ×
// 246–366, the subtitle starts below 390.
const R = {
  agent: { x: 1340, y: 312, w: 260, h: 244 },
  list: { x: 1340, y: 41, w: 260, h: 268 },
  pick: { x: 370, y: 196, w: 840, h: 194 },
}
// The capture's place in the scene. Wide: it fills the scene. Compact: scaled
// to the scene's height, its left edge on the canvas's own left edge (capture
// x 240, where the Layers panel ends), so the demo app's logo, headline and
// subtitle stay whole and the canvas runs off the right edge with the
// inspector. The units lift in from that side, where the inspector is.
const CANVAS_X = 240
function capture(layout, d) {
  const k = layout === "compact" ? d.height / CAP.h : d.width / CAP.w
  const w = CAP.w * k
  return { k, x: layout === "compact" ? -CANVAS_X * k : 0, w, h: CAP.h * k }
}

// While the agent asks, the pins take the open look (no turning arc), as the
// rows do: these regions of actions-agent (the same pins before the send,
// pixel for pixel around them) cover run-working's arcs.
const PINS_OPEN = [
  { x: 350, y: 258, w: 64, h: 38 },
  { x: 724, y: 507, w: 36, h: 34 },
]

// What the agent gets for row 1, quoted line for line from the brief: the
// item's heading, a dim "…" where the brief's Location line is left out, its
// source (the h1 is written at startpage.tsx:254:17 in the demo app; the run
// card and its log name the same file), the row's sentence and the first
// instruction for a token edit under its own label (src/annotations/output.ts
// item order; sentences from src/annotations/edit-words.ts). Phones keep the
// Source and Change lines, whole.
const BRIEF = [
  { cls: "ag-sat-head", parts: ["### ", "1. h1 \"The workspace for vibe-coded apps\""] },
  { cls: "ag-sat-gap", parts: ["…"] },
  { cls: "ag-sat-key", parts: ["**", "Source:", "**", " src/components/startpage.tsx:254:17"] },
  { cls: "ag-sat-change", parts: ["**", "Change:", "**", " Change the bottom padding to md (was\u00a00px)"] },
  { cls: "ag-sat-label", parts: ["**", "Instructions:", "**"] },
  { cls: "ag-sat-more", parts: ["- ", "Set ", "`", "padding-bottom", "`", " on this element to the design token md. It is ", "`", "0px", "`", " now."] },
]

// The avatar holds the frame's top edge at 74% (60% on phones), its paws over
// the capture's top band; lifted units start below them.
const TOP = { wide: 44, compact: 34 }
const GUTTER = { wide: 16, compact: 10 }

// Rest spots for the cursor (scene px): empty washed page near the next move.
const REST = {
  wide: { "-1": { x: 640, y: 330 }, 0: { x: 640, y: 330 }, 1: { x: 640, y: 330 }, 2: { x: 430, y: 80 }, 3: { x: 560, y: 380 } },
  // Phones: the cream page left of the subtitle, clear of the pins, the
  // lifted units and the satellite under the list.
  compact: { "-1": { x: 70, y: 330 }, 0: { x: 40, y: 214 }, 1: { x: 40, y: 214 }, 2: { x: 40, y: 214 }, 3: { x: 200, y: 330 } },
}

// Row 1 as the editor cuts it (the captures show "Change the bottom padding to …").
const NOTES = ["Change the bottom padding to …", "Make the headline bigger", "Make the button label bigger"]

function ensureCss() {
  const had = document.getElementById(CSS_ID)
  if (had) return had
  const link = document.createElement("link")
  link.id = CSS_ID
  link.rel = "stylesheet"
  link.href = new URL("./agent.css", import.meta.url).href
  document.head.append(link)
  return link
}

function h(tag, cls, ...kids) {
  const node = document.createElement(tag)
  if (cls) node.className = cls
  for (const k of kids) if (k !== null && k !== undefined && k !== false) node.append(k)
  return node
}

function icon(id) {
  const ns = "http://www.w3.org/2000/svg"
  const svg = document.createElementNS(ns, "svg")
  svg.setAttribute("class", "sk-icon")
  svg.setAttribute("aria-hidden", "true")
  const use = document.createElementNS(ns, "use")
  use.setAttribute("href", `${SPRITE}#${id}`)
  svg.append(use)
  return svg
}

// The landing sprite has no chevron; this path is the editor's own
// (src/core/icons.ts, ChevronDown), drawn filled.
const CHEVRON = "M18.826 9.901L12.451 16.276A0.637 0.637 0 0 1 11.549 16.276L5.174 9.901A0.637 0.637 0 0 1 6.076 8.999L12 14.924L17.924 8.999A0.637 0.637 0 0 1 18.826 9.901z"
function chevron(cls = "") {
  const wrap = document.createElement("span")
  wrap.innerHTML = `<svg class="ag-glyph ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${CHEVRON}"/></svg>`
  return wrap.firstChild
}
function check() {
  const wrap = document.createElement("span")
  wrap.innerHTML = `<svg class="ag-check" viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7"/></svg>`
  return wrap.firstChild
}

// A slice of a capture at 1:1: the -2400 file drawn 1600 CSS px wide.
function slice(url, r, cls = "") {
  const img = h("div", `ag-img ${cls}`.trim())
  img.style.cssText = `width: ${r.w}px; height: ${r.h}px; background-image: url("${url}"); background-size: ${CAP.w}px ${CAP.h}px; background-position: ${-r.x}px ${-r.y}px;`
  return img
}

export function mount(root) {
  const link = ensureCss()
  const cssReady = link.sheet ? Promise.resolve() : new Promise(r => {
    link.addEventListener("load", r, { once: true })
    link.addEventListener("error", r, { once: true })
  })
  const stage = createStage(root, meta, { className: `${meta.className} ag` })
  let ui = {}
  let shown = -1
  let acting = false
  let settledYet = false
  let kept = false
  const settled = Promise.all([cssReady, document.fonts?.ready]).then(() => { settledYet = true })

  function emit(beat, state, via, rest = false) {
    root.dispatchEvent(new CustomEvent("agent:run", { bubbles: true, detail: { beat, state, via, rest } }))
  }

  // ---- Geometry ----

  function design() {
    return ui.layout === "compact" ? meta.compact : meta
  }

  function capRect(r) {
    const c = capture(ui.layout, design())
    return { x: c.x + r.x * c.k, y: r.y * c.k, w: r.w * c.k, h: r.h * c.k }
  }

  function bounds() {
    const d = design()
    const top = TOP[ui.layout]
    return { x: 0, y: top, w: d.width, h: d.height - top }
  }

  // The list at its tallest (Done, the log open), measured on a hidden copy,
  // so the scale it lifts at never lets it outgrow the scene.
  function listMax() {
    const copy = ui.list.cloneNode(true)
    copy.querySelector(".ag-run-wrap").setAttribute("data-open", "")
    copy.querySelector(".ag-run-log").setAttribute("data-open", "")
    copy.querySelector(".ag-run-line").textContent = "Changed startpage.tsx"
    copy.style.cssText += "; transform: none; visibility: hidden; transition: none;"
    copy.querySelectorAll("*").forEach(n => { n.style.transition = "none" })
    stage.scene.append(copy)
    const hgt = copy.offsetHeight
    copy.remove()
    return hgt
  }

  // In place: grown out of its own region up to 1:1, flush with the scene
  // edge its source touches (the inspector's units on the right edge).
  function toRect(name) {
    const u = ui.units[name]
    const tall = name === "list" ? listMax() : u.offsetHeight || R[name].h
    const r = coverRect({ w: R[name].w, h: tall }, capRect(R[name]), bounds(), { gutter: GUTTER[ui.layout], max: 1 })
    if (name === "list") r.y = bounds().y
    // On a phone the bar grows above the small page: keep room for it. The
    // headline's region runs past the scene's right edge there, so the unit
    // centers between equal gutters instead of running flush to that edge.
    if (name === "pick" && ui.layout === "compact") {
      const d = design()
      const g = GUTTER.compact
      const k = Math.min(1, (d.width - 2 * g) / R.pick.w)
      Object.assign(r, { x: (d.width - R.pick.w * k) / 2, w: R.pick.w * k, y: Math.max(r.y, bounds().y + 40) })
    }
    const k = r.w / R[name].w
    return { x: r.x, y: r.y, w: r.w, h: k * (u.offsetHeight || R[name].h) }
  }

  // ---- Units ----

  function sechead(text, ...trail) {
    return h("div", "ag-sechead", h("span", "ag-sechead-name", text), h("span", "ag-sechead-trail", ...trail, chevron()))
  }

  function select(value) {
    return h("span", "ag-select", h("span", "ag-select-value", value), chevron())
  }

  // The Agent section as actions-agent draws it, and its unconnected state.
  // Rows sit on a 32px pitch and move by transform: connecting slides
  // Project up and Each send down while Model and Effort fade in.
  function buildAgent() {
    const u = h("div", "ag-unit ag-agent")
    u.style.width = `${R.agent.w}px`
    const mark = h("span", "ag-mark")
    const row = (key, label, control) => h("div", `ag-set ag-set-${key}`, h("span", "ag-set-label", label), control)
    const connectTo = select("Your agent")
    const status = h("span", "ag-set-label", "Not connected")
    const connect = h("span", "ag-btn ag-connect", "Connect")
    const yours = h("div", "sk-menu-item ag-menu-item", check(), h("span", null, "Your agent"))
    // The product's order: the agents on this Mac, a rule, then MCP. Its chat
    // row leads only inside an agent's panel, and this editor is in a window
    // of its own (src/panels/inspector/tab-annotations.ts, paintTargets).
    const menu = h("div", "sk-menu ag-menu",
      yours,
      h("div", "sk-menu-item ag-menu-item", h("span", "ag-check-room"), h("span", null, "Another agent")),
      h("div", "sk-menu-sep"),
      h("div", "sk-menu-item ag-menu-item", h("span", "ag-check-room"), h("span", null, "MCP")))
    const body = h("div", "ag-sets",
      row("to", "Connect to", connectTo),
      h("div", "ag-set ag-set-link", status, connect),
      row("project", "Project", select("website")),
      row("model", "Model", select("Large")),
      row("effort", "Effort", select("Default")),
      row("each", "Each send", select("Same chat")),
      row("may", "Agent may", select("Edit files")),
      menu)
    u.append(sechead("Agent", mark), body)
    return { agent: u, agentStatus: status, agentConnect: connect, agentTo: connectTo, agentMenu: menu, agentYours: yours }
  }

  function setConnected(on, checking = false) {
    ui.agent.toggleAttribute("data-on", on)
    ui.agentStatus.textContent = checking ? "Checking…" : "Not connected"
  }

  // Notes and edits as the captures draw it, with the run card between the
  // rows and the action row, where the product puts it.
  function buildList() {
    const u = h("div", "ag-unit ag-list")
    u.style.width = `${R.list.w}px`
    const words = []
    const texts = []
    const rows = h("div", "ag-rows")
    NOTES.forEach((note, i) => {
      const word = h("span", "ag-word")
      const text = h("div", "ag-row-text", note)
      rows.append(h("div", "ag-card", h("div", "ag-row-top", h("span", "ag-disc", String(i + 1)), word), text))
      words.push(word)
      texts.push(text)
    })

    const runWord = h("span", "ag-run-word")
    const runTime = h("span", "ag-run-time")
    const undo = h("span", "ag-btn ag-run-btn ag-undo", "Undo")
    const head = h("div", "ag-run-head",
      h("span", "ag-run-chev", chevron()),
      h("span", "ag-run-name", "Your agent"),
      h("span", "ag-run-dot", "·"),
      runWord,
      runTime,
      h("span", "ag-run-ctl", h("span", "ag-btn ag-run-btn ag-stop", "Stop"), undo))
    const line = h("div", "ag-run-line")
    const allow = h("span", "ag-btn ag-run-btn", "Allow")
    const foot = h("div", "ag-fold ag-run-foot", h("div", "ag-fold-in", h("div", "ag-run-foot-row", allow, h("span", "ag-btn ag-run-btn", "Deny"))))
    const proof = (path, ...lines) => h("div", "ag-proof", h("div", null, path), ...lines.map(t => h("div", "ag-proof-change", t)))
    const lastProof = proof("src/compon…startpage.tsx:286", "text-sm → text-base")
    const steps = h("div", "ag-steps")
    // The log lists every tool call of the run: the two edits, then the
    // command the visitor allowed, in the product's step form ("Run …").
    for (let i = 0; i < 2; i++) steps.append(h("div", "ag-step", h("span", "ag-step-text", "Editing src/compo…startpage.tsx"), check()))
    steps.append(h("div", "ag-step", h("span", "ag-step-text", "Run npm run lint"), check()))
    const log = h("div", "ag-fold ag-run-log", h("div", "ag-fold-in", h("div", "ag-log",
      h("div", "ag-where", "acme-dashboard · main · +2 −2"),
      proof("src/compon…startpage.tsx:254", "text-6xl xl:t…eading-[1.1…", "→ text-7xl xl…eading-[1.1…"),
      lastProof,
      steps)))
    const card = h("div", "ag-run", head, line, foot, log)
    const run = h("div", "ag-fold ag-run-wrap", h("div", "ag-fold-in", h("div", "ag-run-pad", card)))

    const send = h("span", "ag-btn ag-send", h("span", "s-ready", "Send to chat (3)"), h("span", "s-none", "Nothing new to s…"))
    const actions = h("div", "ag-actions", h("span", "ag-ib", icon("i-Eye")), h("span", "ag-ib", icon("i-Trash")), send, h("span", "ag-btn", "Copy"))
    u.append(sechead("Notes and edits"), rows, run, actions)
    return { list: u, words, texts, run, runCard: card, runWord, runTime, runLine: line, runFoot: foot, runLog: log, allow, undo, send, lastProof: lastProof.lastChild }
  }

  // Run states: "" (no run), starting, working, asking, done. Under Agent
  // may: Edit files the product answers an edit inside the project itself
  // and asks only for a command or a protected file (runtime/agent-runs.mjs,
  // decide()), so the question is a command, in the product's words for one
  // (runtime/agent-service.mjs, toolCallWords: "Running …", step "Run …").
  // `line` names the live activity; it defaults to the edit.
  const LINT = "npm run lint"
  function setRun(state, { time = "", open = false, line = "" } = {}) {
    ui.run.toggleAttribute("data-open", Boolean(state))
    ui.runCard.dataset.state = state || "none"
    ui.runWord.textContent = { starting: "Starting", working: "Working", asking: "Asking", done: "Done" }[state] ?? ""
    ui.runTime.textContent = state === "done" ? "" : time
    ui.runLine.textContent = state === "working" ? line || "Editing src/components/startpage.tsx"
      : state === "asking" ? `Run ${LINT}`
      : state === "done" ? "Changed startpage.tsx" : ""
    ui.runFoot.toggleAttribute("data-open", state === "asking")
    ui.runLog.toggleAttribute("data-open", state === "done" && open)
    ui.runCard.toggleAttribute("data-log", state === "done" && open)
  }

  // Rows: "" (unsent), sent, working, asking, done. Asking is the card's word
  // in full ink, and the pins drop their turning arcs: it waits on you, not
  // on the agent.
  function setRows(state) {
    const done = state === "done"
    ui.pinsOpen.toggleAttribute("data-show", state === "asking")
    ui.words.forEach((w, i) => {
      w.dataset.tone = done ? (i === 0 ? "adapted" : "done") : state
      w.textContent = ""
      if (state === "sent") w.textContent = "Sent"
      else if (state === "working") w.textContent = "Working"
      else if (state === "asking") w.textContent = "Asking"
      else if (done && i === 0) w.append("Adapted: ", h("span", "ag-dim", "now 20px"))
      else if (done) w.textContent = "Done"
    })
    ui.texts.forEach((t, i) => t.toggleAttribute("data-dim", done && i > 0))
    ui.send.dataset.state = state ? "none" : "ready"
  }

  // The headline with the agent's options bar over it. The bar is a sibling
  // of the clipped page, so on a phone it keeps a readable size while the
  // page under it lifts small.
  function buildPick() {
    const u = h("div", "ag-unit ag-pick")
    u.style.width = `${R.pick.w}px`
    u.style.height = `${R.pick.h}px`
    const page = slice(BASE, R.pick, "ag-pick-page")
    // Indigo paints the text inside the selection box, descenders included.
    const tint = h("div", "ag-tint")
    tint.style.cssText = `left: ${406 - R.pick.x}px; top: ${246 - R.pick.y}px; width: 768px; height: 138px;`
    page.append(tint)
    // While the bar is up it would cover the page's "Open source · MIT" chip
    // all but "MIT →", a stray label at the bar's end: a patch of the same
    // page's empty cream (right of the chip, same rows) hides the chip until
    // the bar closes (agent.css).
    const patch = slice(BASE, { x: 1004, y: 196, w: 172, h: 28 }, "ag-chip-patch")
    patch.style.cssText += `; position: absolute; left: ${704 - R.pick.x}px; top: 0;`
    page.append(patch)
    // Larger grows the headline about its selection's middle.
    page.style.transformOrigin = `${406 - R.pick.x + 384}px ${246 - R.pick.y + 60}px`
    const clip = h("div", "ag-pick-clip", page)
    const item = t => h("span", "ag-opt", t)
    const opts = [item("Tighter"), item("Larger"), item("Indigo")]
    const bar = h("div", "ag-bar", h("span", "ag-bar-label", "Your agent’s options"), ...opts, h("span", "ag-bar-rule"), h("span", "ag-opt ag-none", "None"))
    bar.style.left = `${406 - R.pick.x}px`
    bar.style.top = `${202 - R.pick.y}px`
    u.append(clip, bar)
    return { pick: u, pickPage: page, bar, optLarger: opts[1], optIndigo: opts[2] }
  }

  // "What your agent gets": row 1 as the brief carries it, a satellite beside
  // the list from the send until the run is done. The markdown's marks are
  // dim; the words are ink, the source line brightest.
  function buildSat() {
    const u = h("div", "ag-sat")
    const md = h("div", "ag-sat-md")
    const marks = new Set(["### ", "**", "`", "- ", "…"])
    for (const { cls, parts } of BRIEF) {
      const line = h("div", `ag-sat-line ${cls}`)
      for (const p of parts) line.append(marks.has(p) ? h("span", "ag-md", p) : p)
      md.append(line)
    }
    u.append(h("div", "ag-sat-title", "What your agent gets"), md)
    return { sat: u }
  }

  // Wide: left of the list, just under the pin on Get started, over the
  // nested shot (filler). Compact: under the list, the scene's width.
  function satRect() {
    const n = { w: ui.sat.offsetWidth, h: ui.sat.offsetHeight }
    const d = design()
    if (ui.layout === "compact") {
      const g = GUTTER.compact
      const k = Math.min(1, (d.width - 2 * g) / n.w)
      return { x: g, y: d.height - g - n.h * k, w: n.w * k, h: n.h * k }
    }
    const list = toRect("list")
    return { x: list.x - 16 - n.w, y: 372, w: n.w, h: n.h }
  }

  function setSat(on) {
    ui.sat.toggleAttribute("data-show", on)
  }

  function setPick({ bar = true, indigo = false } = {}) {
    ui.bar.toggleAttribute("data-gone", !bar)
    ui.pickPage.removeAttribute("data-larger")
    ui.pick.toggleAttribute("data-indigo", indigo)
    ui.optLarger.removeAttribute("data-hover")
    ui.optIndigo.removeAttribute("data-hover")
  }

  function render(layout) {
    stage.scene.querySelectorAll(":scope > :not(.sk-cursor)").forEach(n => n.remove())
    ui = { layout }
    const c = capture(layout, design())
    const screen = h("div", "sk-screen ag-screen")
    screen.style.cssText = `left: ${c.x}px; width: ${c.w}px; height: ${c.h}px;`
    const layers = shots(screen, { width: CAP.w, height: CAP.h, list: SHOTS })
    // Over the captures, under the wash.
    const pinsOpen = h("div", "ag-pins")
    pinsOpen.style.cssText = `width: ${CAP.w}px; height: ${CAP.h}px; transform: scale(${c.k});`
    for (const r of PINS_OPEN) {
      const s = slice(SHOTS.connect, r)
      s.style.left = `${r.x}px`
      s.style.top = `${r.y}px`
      pinsOpen.append(s)
    }
    layers.el.after(pinsOpen)
    wash(screen, 0, { instant: true })
    const keys = h("div", "sk-keys ag-keys")
    keys.append(keycaps(["⌘", "↵"]))
    const A = buildAgent()
    const L = buildList()
    const P = buildPick()
    const S = buildSat()
    stage.scene.append(screen, A.agent, L.list, P.pick, S.sat, keys)
    Object.assign(ui, { screen, layers, keys, pinsOpen, ...A, ...L, ...P, ...S })
    ui.units = { agent: A.agent, list: L.list, pick: P.pick }
    // On a phone the bar keeps about 0.8 of its size over a page lifted small.
    const k = toRect("pick").w / R.pick.w
    P.pick.style.setProperty("--inv", String(Math.max(1, (layout === "compact" ? 0.8 : 1) / k)))
  }

  // ---- State setters: idempotent ----

  function setUnits(on) {
    for (const [name, u] of Object.entries(ui.units)) {
      if (name === on) {
        place(u, toRect(name))
        u.setAttribute("data-lifted", "")
        u.style.boxShadow = "var(--sk-shadow-float)"
        u.style.opacity = "1"
      } else {
        place(u, capRect(R[name]))
        u.removeAttribute("data-lifted")
        u.style.boxShadow = ""
        u.style.opacity = "0"
      }
    }
    place(ui.sat, satRect())
  }

  const AT = {
    "-1": { conn: false, rows: "", run: "" },
    0: { conn: true, rows: "", run: "" },
    1: { conn: true, rows: "working", run: "working", time: "0:14", line: `Running ${LINT}` },
    2: { conn: true, rows: "done", run: "done", open: true },
    3: { conn: true, rows: "done", run: "done", open: true },
  }

  function rest(k, { instant, via }) {
    const s = AT[k]
    shown = k
    acting = false
    ui.layers.show(BACK[k], { instant: instant || via !== "jump", ms: 300 })
    wash(ui.screen, k >= 0 ? 0.3 : 0, { instant: instant || via !== "jump", ms: 300 })
    ui.keys.removeAttribute("data-show")
    ui.agentMenu.removeAttribute("data-show")
    ui.agentYours.removeAttribute("data-hover")
    ui.undo.removeAttribute("data-hover")
    setConnected(s.conn)
    setRows(s.rows)
    setRun(s.run, { time: s.time, open: s.open, line: s.line })
    setSat(k === 1)
    // A click keeps Indigo and closes the bar, as the product does; that is
    // where the act ends. A rest reached any other way (a jump, reduced
    // motion) shows the bar with Indigo pointed at, so the options are seen.
    if (via !== "layout" || k !== 3) kept = k === 3 && via === "act"
    setPick({ bar: k < 3 || !kept, indigo: k >= 3 })
    if (k === 3 && !kept) ui.optIndigo.setAttribute("data-hover", "")
    setUnits(UNIT[k])
    // `rest` tells the avatar this is a still frame: its think turn may run
    // out its two turns, then holds (js/agent.js).
    emit(k, k === 1 ? "working" : k === 2 ? "done" : "idle", via, true)
    // A jump lands on a rest that shows its cursor (the kit fades it in 4s);
    // the opening still and a layout switch only place it, hidden.
    if (via !== "act") stage.cursor.at(REST[ui.layout][k])
    if (via === "jump" && k >= 0) stage.cursor.kind("point").show().rest()
  }

  // A unit is a composited layer only while it moves.
  function moving(unit, p) {
    unit.style.willChange = "transform"
    return p.finally(() => { unit.style.willChange = "" })
  }

  function rise(name, a, ms = 700) {
    const u = ui.units[name]
    return moving(u, lift(u, { from: capRect(R[name]), to: toRect(name), ms, signal: a.signal }))
  }

  function sink(name, a) {
    const u = ui.units[name]
    return moving(u, setDown(u, { to: capRect(R[name]), ms: 500, signal: a.signal }))
  }

  // Swap the lifted unit: the old one sets down while the next capture fades
  // in under the wash, and the new one lifts 300ms later.
  async function swap(a, prev, next, back) {
    if (back) a.step(() => ui.layers.show(back, { ms: 320 }))
    const down = sink(prev, a)
    await a.wait(300)
    let up = Promise.resolve()
    a.step(() => { up = rise(next, a) })
    await down
    return up
  }

  // An act that starts before the sheet and fonts land (an opening rest
  // placed unstyled) first puts that rest's units where they belong.
  function settle() {
    if (!ui.units) return
    stage.root.setAttribute("data-sk-instant", "")
    setUnits(UNIT[shown])
    void stage.root.offsetWidth
    stage.root.removeAttribute("data-sk-instant")
  }

  async function act(k, a) {
    acting = true
    const late = !settledYet
    await settled
    if (a.signal.aborted) return
    if (late) settle()
    const c = stage.cursor
    const sig = { signal: a.signal }
    const L = ui.layout

    if (k === 0) {
      a.step(() => {
        setConnected(false)
        wash(ui.screen, 0.3)
        emit(0, "idle", "act")
      })
      const up = rise("agent", a)
      await a.wait(320)
      a.step(() => c.kind("point").at(REST[L][-1]).show())
      await up
      await c.moveTo(ui.agentTo, { at: { x: 0.62, y: 0.62 }, dur: 640, ...sig })
      await c.press(ui.agentTo, sig)
      a.step(() => ui.agentMenu.setAttribute("data-show", ""))
      await a.wait(560)
      await c.moveTo(ui.agentYours, { at: { x: 0.66, y: 0.62 }, dur: 380, ...sig })
      a.step(() => ui.agentYours.setAttribute("data-hover", ""))
      await a.wait(260)
      await c.press(ui.agentYours, sig)
      a.step(() => ui.agentMenu.removeAttribute("data-show"))
      await a.wait(240)
      await c.moveTo(ui.agentConnect, { at: { x: 0.66, y: 0.64 }, dur: 420, ...sig })
      await c.press(ui.agentConnect, sig)
      a.step(() => setConnected(false, true))
      await a.wait(600)
      a.step(() => setConnected(true))
      await a.wait(320)
      await c.moveTo(REST[L][0], { dur: 600, ...sig })
    }

    if (k === 1) {
      a.step(() => emit(1, "sending", "act"))
      await swap(a, "agent", "list")
      // ⌘↵ sends from anywhere; the button shows the press.
      a.step(() => ui.keys.setAttribute("data-show", ""))
      await a.wait(340)
      const caps = [...ui.keys.querySelectorAll(".sk-keycap")]
      a.step(() => { caps.forEach(cap => cap.setAttribute("data-press", "")); ui.send.setAttribute("data-press", "") })
      await a.wait(130)
      a.step(() => { caps.forEach(cap => cap.removeAttribute("data-press")); ui.send.removeAttribute("data-press"); setRows("sent") })
      // What went out: row 1 as the brief carries it, source first.
      await a.wait(160)
      a.step(() => setSat(true))
      await a.wait(260)
      a.step(() => { ui.keys.removeAttribute("data-show"); setRun("starting", { time: "0:01" }) })
      await a.wait(820)
      // Working: the pins on the page turn (run-working under the wash).
      a.step(() => {
        setRows("working")
        setRun("working", { time: "0:03" })
        ui.layers.show("working", { ms: 320 })
        emit(1, "working", "act")
      })
      for (const t of ["0:05", "0:07", "0:09"]) {
        await a.wait(260)
        a.step(() => { ui.runTime.textContent = t })
      }
      // The edits are made; the agent turns to the check it wants to run.
      await a.wait(260)
      a.step(() => setRun("working", { time: "0:11", line: `Running ${LINT}` }))
      await a.wait(320)
      a.step(() => { setRun("asking", { time: "0:12" }); setRows("asking"); emit(1, "asking", "act") })
      a.step(() => c.kind("point").at(REST[L][0]).show())
      await c.moveTo(ui.allow, { at: { x: 0.88, y: 0.92 }, dur: 720, ...sig })
      await a.wait(180)
      await c.press(ui.allow, sig)
      a.step(() => { setRun("working", { time: "0:13", line: `Running ${LINT}` }); setRows("working"); emit(1, "working", "act") })
      await a.wait(280)
      a.step(() => { ui.runTime.textContent = "0:14" })
      await c.moveTo(REST[L][1], { dur: 600, ...sig })
    }

    if (k === 2) {
      // Done lands: Undo takes Stop's place, the rows close the loop, and the
      // page under the wash shows the change with grey checks.
      a.step(() => {
        setSat(false)
        setRun("done")
        setRows("done")
        ui.layers.show("done", { ms: 320 })
        emit(2, "landed", "act")
      })
      await a.wait(640)
      a.step(() => setRun("done", { open: true }))
      await a.wait(420)
      // The cursor reads the evidence and rests there: in the empty end of
      // the last changed line, off its words. Undo only sits in the card; a
      // cursor on it would read as about to undo what the beat just showed.
      c.kind("point").show()
      await c.moveTo(ui.lastProof, { at: { x: 0.86, y: 0.3 }, dur: 720, ...sig })
    }

    if (k === 3) {
      const up = swap(a, "list", "pick", "options")
      a.step(() => { setPick(); emit(3, "options", "act") })
      await a.wait(200)
      c.kind("point").show()
      await up
      await c.moveTo(ui.optLarger, { at: { x: 0.6, y: 0.68 }, dur: 640, ...sig })
      a.step(() => { ui.optLarger.setAttribute("data-hover", ""); ui.pickPage.setAttribute("data-larger", "") })
      await a.wait(900)
      await c.moveTo(ui.optIndigo, { at: { x: 0.6, y: 0.68 }, dur: 380, ...sig })
      a.step(() => {
        ui.optLarger.removeAttribute("data-hover")
        ui.pickPage.removeAttribute("data-larger")
        ui.optIndigo.setAttribute("data-hover", "")
        ui.pick.setAttribute("data-indigo", "")
      })
      await a.wait(640)
      await c.press(ui.optIndigo, sig)
      a.step(() => ui.bar.setAttribute("data-gone", ""))
      await a.wait(220)
      await c.moveTo(REST[L][3], { dur: 600, ...sig })
    }
  }

  const d = director(stage, { render, rest, act, beats: meta.beats })
  // A unit's place is measured from its styled size: once the sheet and the
  // fonts have landed, place the shown rest's units again.
  settled.then(() => requestAnimationFrame(() => { if (!acting) settle() }))
  return { set: d.set, play: d.play, pause: d.pause, destroy: d.destroy }
}
