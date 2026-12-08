/**
 * notes: "Point at it. Leave a note."
 *
 * Today's editor (the dezzi captures), bare: the stage is the capture, and
 * each beat lifts the one unit it is about, rebuilt with the capture's own
 * strings, over a 0.3 wash.
 *   Pin        C; a click on the headline lands pin 1; the composer opens,
 *              "Make the headline bigger" types, Save note: the composer
 *              folds into pin 1 and the note is listed.
 *   Draw       Space held, the app's menu button opens the menu; let go, a
 *              pen circle around "Docs", the composer, "Put Docs first in the
 *              menu", Save note: the composer folds into the circle and the
 *              note is listed as row 2.
 *   Ask agent  V; a right-click on the headline, Ask agent's five requests,
 *              "Tidy spacing"; the Actions list gains row 3.
 * Each act saves by about 4.5s. Every rest is after its save.
 * The page's avatar is not drawn here: the stage tells the page which unit to
 * tag ("notes:tag", detail { el, corner, out, instant }), when a note is saved
 * ("notes:saved") and where the caret is ("notes:type", detail { p }).
 * Open: preview.html?stage=notes
 */

import { createStage, director, keycaps, wash, lift, setDown, coverRect, place, reduced } from "./stagekit.js"

export const meta = {
  name: "notes",
  width: 1000,
  height: 625,
  compact: { below: 560, width: 358, height: 224 },
  beats: ["Pin", "Draw", "Ask agent"],
  poster: 0,
  theme: "dark",
  className: "look-dezzi",
}

const CSS_ID = "stage-notes-css"
const CAP = { w: 1600, h: 1000 }
const SPRITE = new URL("../assets/icons.svg", import.meta.url).href
const SHOT = (name, size) => new URL(`../assets/shots/dezzi/${name}-${size}.webp`, import.meta.url).href
// The ground under each rest. "pin" is Notes mode (C) on the page, "draw" the
// app's open menu, "base" Inspect with the headline selected, "ask" its
// right-click menu with Ask agent open.
const GROUNDS = { pin: "notes-pin", draw: "notes-draw", base: "edit-base", ask: "ask-agent" }
const GROUND_OF = { [-1]: "pin", 0: "pin", 1: "draw", 2: "base" }

// Capture CSS px (the 1600 × 1000 page the shots were taken from).
const R = {
  composer: { x: 406, y: 374, w: 282, h: 125 },     // notes-pin
  pin1: { x: 382, y: 265, w: 22, h: 22 },
  pin3: { x: 358, y: 265, w: 22, h: 22 },           // where actions-agent puts a second pin
  head: { x: 406, y: 246, w: 768, h: 120 },         // the headline's selection
  menuBtn: { x: 1296, y: 26, w: 22, h: 18 },        // the demo's menu button
  menu: { x: 240, y: 104, w: 320, h: 372 },         // notes-draw: Features, Docs, the composer, the rule, Get started
  askCard: { x: 914, y: 320, w: 176, h: 165 },      // ask-agent: the Ask agent submenu
  ctxMenu: { x: 713, y: 286, w: 0, h: 0 },          // where the right-click menu opens
  list: { x: 1340, y: 40, w: 260, h: 268 },         // the Actions tab's notes list
  emptyRight: { x: 1250, y: 300, w: 0, h: 0 },      // empty page right of the headline
}
// Pieces of one capture laid over another, so each ground says only what is
// true at that moment (no composer before it opens, no pin before the click).
// The comp patch covers notes-pin's baked composer and all of its soft
// shadow, which darkens the page from y 330 down to y 566 and from x 352 to
// 744 (measured by a diff against edit-base), so no shadow rim is left to read
// as an empty card. It takes edit-base's clean page; that capture's selection
// frame (the left edge at x 406, the bottom at y 365, the corner handle) is
// painted over with the page's own color, as there is no text under it.
const PAGE = "#faf8f4"
const DRESS = {
  pin: [
    { id: "comp", from: "base", r: { x: 348, y: 322, w: 400, h: 248 }, on: true },
    { id: "selV", fill: PAGE, r: { x: 402, y: 322, w: 9, h: 49 }, on: true },
    { id: "selH", fill: PAGE, r: { x: 402, y: 362, w: 346, h: 9 }, on: true },
    { id: "pin", from: "base", r: { x: 377, y: 260, w: 27, h: 32 }, on: true },
    { id: "panel", from: "draw", r: { x: 1340, y: 0, w: 260, h: 1000 } }, // the empty Actions tab
    { id: "tool", from: "base", r: { x: 618, y: 948, w: 364, h: 40 } },   // Inspect on
  ],
  draw: [
    { id: "panel", from: "pin", r: { x: 1340, y: 0, w: 260, h: 1000 }, on: true }, // note 1 listed
    // The baked composer's shadow past the menu piece's right edge (x 560 to
    // 590), shown beside the piece while it sits on its place; the menu's rule
    // at y 400 stays.
    { id: "shadeA", fill: PAGE, r: { x: 560, y: 226, w: 34, h: 174 }, on: true },
    { id: "shadeB", fill: PAGE, r: { x: 560, y: 401, w: 34, h: 18 }, on: true },
    // Once note 2 is saved: the panel below the one-row list (from its rule
    // at y 188 down), moved down by row 2's height (52 + 9), under the list
    // built with two rows (see drawList).
    { id: "low", from: "pin", src: { x: 1340, y: 186 }, r: { x: 1340, y: 247, w: 260, h: 753 }, snap: true },
  ],
}
// The Actions tab after note 2 is saved, over notes-pin's one-row panel: the
// rows and buttons from x 1341 (the panel's hairline at 1340 stays), y 82
// (under the capture's own "Notes and edits" header) to 247, and the tab's
// count badge (16 × 16 at 1456, 12, measured on notes-pin).
const DRAW_LIST = { x: 1341, y: 82, w: 259 }
const DRAW_BADGE = { x: 1456, y: 12, w: 16, h: 16 }

// Scene px per capture px for each lifted unit, at most.
const MAX = { wide: { comp: 0.95, menu: 0.95, ask: 1.0, list: 0.95 }, compact: { comp: 0.8, menu: 0.6, ask: 0.8, list: 0.7 } }
const GUTTER = { wide: 16, compact: 10 }
// The avatar the page tags each unit with: its size in page px, how far its
// body hangs past a top or bottom corner and past a side (its middle 0.3 of
// its size out, its body 0.43 and 0.39 around that), and the room the frame
// gives it above on phones.
const AVATAR = { wide: 120, phone: 88, below: 0.73, side: 0.69, phoneRoom: 56 }
// Which corner of each unit it tags. The kit's talk tail always points down
// and left, so a top-right corner puts the tail on the unit: pin 1 once the
// composer has folded into it, the drawing's composer, the menu piece, the
// Ask agent submenu. The Pin composer keeps the product's own seat (bottom
// left, as the card hangs below its pin): top left covers pin 1 and the
// field's first words, top right the demo's headline. The list keeps top left,
// clear of the tabs and inside the frame.
const CORNER = { c0: "bl", pin: "tr", c1: "tr", menu: "tr", ask: "tr", list: "tl" }
// How far its middle sits outside the corner (share of its size, data-out);
// the host's own value elsewhere. Pin 1 is small and the headline is near.
const OUT = { pin: 0.84 }

// The composer leaves on save (the product closes it at once): it folds into
// its mark, scaled toward it and faded, on --ease-out.
const FOLD = { ms: 200, scale: 0.5, easing: "cubic-bezier(0.23, 1, 0.32, 1)" }
// Typing speed (35ms a letter) and the hold before Save note, so each act's
// save lands by about 4.5s.
const CPS = 1000 / 35
const HOLD = 400

// Where the cursor clicks Save note. The talk cursor's bubble sits up and
// right of its tail: aimed low and left on the button, the bubble covers the
// button, not the field's bottom-right corner, where the product draws its own
// small talk avatar (and where it read as a second avatar beside the page's).
const SAVE_AT = { x: 0.3, y: 0.86 }

const NOTE_1 = "Make the headline bigger"
const NOTE_2 = "Put Docs first in the menu"
// An Ask agent note is the request's prompt; the row shows its first line.
const NOTE_3 = "Tidy the spacing in this element. Use one spacing scale from the project's tokens"

function h(tag, cls, text) {
  const node = document.createElement(tag)
  if (cls) node.className = cls
  if (text != null) node.textContent = text
  return node
}
const px = n => `${n}px`
// background-position as a share: offset / (box - image); a patch as tall as
// the capture has no room to move (0, not NaN).
const share = (offset, room) => (room ? (offset / room) * 100 : 0)
const pct = (v, of) => `${(v / of) * 100}%`

function icon(name) {
  const wrap = document.createElement("span")
  wrap.innerHTML = `<svg class="sk-icon" viewBox="0 0 24 24" aria-hidden="true"><use href="${SPRITE}#i-${name}"/></svg>`
  return wrap.firstChild
}

function loadCss() {
  let link = document.getElementById(CSS_ID)
  if (!link) {
    link = document.createElement("link")
    link.id = CSS_ID
    link.rel = "stylesheet"
    link.href = new URL("./notes.css", import.meta.url).href
    link.addEventListener("load", () => { link.dataset.ready = "1" }, { once: true })
    document.head.append(link)
  }
  const sheet = link.dataset.ready === "1" || link.sheet
    ? Promise.resolve()
    : new Promise(r => link.addEventListener("load", r, { once: true }))
  return sheet.then(() => document.fonts.load("28px 'Inter Stage'")).catch(() => {})
}

// The note composer as notes-pin draws it: 282 × 125, the field focused, the
// hint, Cancel and Save note. Its small talk avatar is the page's avatar.
function composer() {
  const box = h("div", "cmp")
  const field = h("div", "cmp-field")
  const text = h("span", "cmp-text")
  field.append(text)
  const foot = h("div", "cmp-foot")
  const save = h("span", "cmp-save", "Save note")
  foot.append(h("span", "cmp-hint", "⌘↵ send to chat"), h("span", "cmp-cancel", "Cancel"), save)
  box.append(field, foot)
  return { box, text, save }
}

function row(n, text) {
  const r = h("div", "lrow")
  const inner = h("div", "lrow-in")
  inner.append(h("span", "lnum", String(n)), h("span", "ltext", text))
  r.append(inner)
  return r
}

export function mount(root) {
  const ready = loadCss()
  const stage = createStage(root, meta, { className: `${meta.className} st-notes` })
  let ui = {}
  let layout = stage.layout
  let ground = null
  let tagged = null

  const emit = (type, detail) => root.dispatchEvent(new CustomEvent(type, { bubbles: true, detail }))
  // The avatar tags where a unit comes to rest, not where it travels: an
  // invisible box at the unit's rest rect, so the avatar goes ahead of a
  // lift and never rides back to the unit's source.
  function tag(kind, rect, instant) {
    if (kind === tagged && !instant && !rect) return
    tagged = kind
    if (kind) Object.assign(ui.tagBox.style, { left: px(rect.x), top: px(rect.y), width: px(rect.w), height: px(rect.h) })
    emit("notes:tag", { el: kind ? ui.tagBox : null, corner: kind ? CORNER[kind] : null, out: OUT[kind] ?? null, instant: Boolean(instant) })
  }

  // ---- the ground: one layer per capture, each with its dress

  function groundLayer(id, size) {
    const layer = h("div", "gl")
    layer.dataset.id = id
    const img = h("img", "gl-img")
    img.alt = ""
    img.decoding = "async"
    img.draggable = false
    // Every ground loads and decodes on mount (about 300 KB at 2400): a lazy
    // one met its first swap undecoded and the frame showed black for a frame.
    img.loading = "eager"
    img.src = SHOT(GROUNDS[id], size)
    const decoded = { done: false }
    decoded.ready = img.decode().catch(() => {}).then(() => { decoded.done = true })
    layer.append(img)
    const patches = {}
    for (const d of DRESS[id] || []) {
      const p = h("div", "patch")
      // A patch shows its own place of the other capture, or `src` when set.
      const s = d.src || d.r
      Object.assign(p.style, {
        left: pct(d.r.x, CAP.w), top: pct(d.r.y, CAP.h), width: pct(d.r.w, CAP.w), height: pct(d.r.h, CAP.h),
      }, d.fill ? { backgroundColor: d.fill } : {
        backgroundImage: `url("${SHOT(GROUNDS[d.from], size)}")`,
        backgroundSize: `${(CAP.w / d.r.w) * 100}% ${(CAP.h / d.r.h) * 100}%`,
        backgroundPosition: `${share(s.x, CAP.w - d.r.w)}% ${share(s.y, CAP.h - d.r.h)}%`,
      })
      p.toggleAttribute("data-on", Boolean(d.on))
      p.toggleAttribute("data-snap", Boolean(d.snap))
      layer.append(p)
      patches[d.id] = p
    }
    return { layer, img, patches, decoded }
  }

  // The incoming ground fades in over the outgoing one, which stays opaque
  // underneath, each with its own dress, so nothing a dress hides shows through.
  // The outgoing one stays on until the incoming image has decoded, on the
  // instant path too: an undecoded image paints nothing, and with nothing
  // under it the frame is black.
  function showGround(id, { instant } = {}) {
    if (id === ground) return
    const prev = ground ? ui.layers[ground] : null
    ground = id
    const next = ui.layers[id]
    for (const l of Object.values(ui.layers)) l.layer.removeAttribute("data-top")
    next.layer.setAttribute("data-top", "")
    next.layer.setAttribute("data-on", "")
    const done = () => { if (ground === id && ui.layers[id] === next) for (const [key, l] of Object.entries(ui.layers)) if (key !== ground) l.layer.removeAttribute("data-on") }
    if (prev) prev.layer.setAttribute("data-on", "")
    const fade = !instant && prev && !reduced.matches
    const start = () => {
      next.layer.style.removeProperty("opacity")
      if (!fade) return done()
      next.layer.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 320, easing: "cubic-bezier(0.4, 0, 0.2, 1)" })
        .finished.then(done, () => {})
    }
    if (next.decoded.done) return start()
    // Until then its dress (patches of other captures) stays hidden too.
    if (prev) next.layer.style.opacity = "0"
    next.decoded.ready.then(() => { if (ground === id && ui.layers[id] === next) start() })
  }

  const dress = (g, id, on) => ui.layers[g].patches[id]?.toggleAttribute("data-on", on)

  // ---- render

  function render(next) {
    layout = next
    ground = null
    stage.scene.replaceChildren()
    const size = layout === "compact" ? 1280 : 2400
    const kk = Math.max(stage.design.width / CAP.w, stage.design.height / CAP.h)
    const screen = h("div", "screen")
    const layers = {}
    for (const id of Object.keys(GROUNDS)) {
      layers[id] = groundLayer(id, size)
      screen.append(layers[id].layer)
    }
    // Pins sit on the page, above every ground, in capture %.
    const pins = h("div", "pins")
    const pin1 = h("span", "pin", "1")
    const pin3 = h("span", "pin", "3")
    for (const [p, r] of [[pin1, R.pin1], [pin3, R.pin3]]) {
      Object.assign(p.style, { left: pct(r.x, CAP.w), top: pct(r.y, CAP.h), width: pct(r.w, CAP.w), height: pct(r.h, CAP.h), fontSize: px(12 * kk) })
      pins.append(p)
    }
    screen.append(pins)

    // 0 · the composer
    const c0 = composer()
    c0.box.classList.add("unit")
    // Natural sizes inline: the first rest places units before the sheet loads.
    Object.assign(c0.box.style, { width: px(R.composer.w), height: px(R.composer.h) })

    // 1 · a piece of the open menu: Features, Docs, the pen circle, the composer
    const menuU = h("div", "unit page")
    Object.assign(menuU.style, { width: px(R.menu.w), height: px(R.menu.h) })
    // The demo's open menu down to its last item, so the piece still reads as
    // the app's menu once the composer has folded away. notes-draw shows
    // Features, Docs, the rule and Get started; Download and Resources are
    // under its composer, at the menu's 71.4px pitch (the demo's header.tsx).
    const links = [["Features", 16.6], ["Docs", 88], ["Download", 159.4], ["Resources", 230.8], ["Get started", 329.6]].map(([t, top]) => {
      const it = h("span", "mtext", t)
      Object.assign(it.style, { left: "24.7px", top: px(top) })
      return it
    })
    const rule = h("span", "mrule")
    Object.assign(rule.style, { left: "24px", top: "296px" })
    const svgNS = "http://www.w3.org/2000/svg"
    const ink = document.createElementNS(svgNS, "svg")
    ink.setAttribute("class", "ink")
    ink.setAttribute("viewBox", `0 0 ${R.menu.w} ${R.menu.h}`)
    ink.setAttribute("aria-hidden", "true")
    const pen = document.createElementNS(svgNS, "path")
    pen.setAttribute("d", circlePath())
    pen.setAttribute("pathLength", "1")
    ink.append(pen)
    const c1 = composer()
    c1.box.classList.add("in-menu")
    Object.assign(c1.box.style, { left: "14.7px", top: "138px" })
    menuU.append(...links, rule, ink, c1.box)

    // 2 · the Ask agent submenu
    const askU = h("div", "unit amenu")
    Object.assign(askU.style, { width: px(R.askCard.w), height: px(R.askCard.h) })
    const items = ["Polish", "Tidy spacing", "Use design tokens", "Check accessibility", "Improve copy"].map(t => h("div", "aitem", t))
    askU.append(...items, h("div", "asep"), h("div", "aitem", "Add a note…"))

    // 2 · the Actions tab's notes list, row 3 arriving
    const listU = h("div", "unit list")
    listU.style.width = px(R.list.w)
    const rows = [row(1, NOTE_1), row(2, NOTE_2), row(3, NOTE_3)]
    const send = h("span", "lsend", "Send to chat (3)")
    const tools = h("div", "ltools")
    tools.append(icon("Eye"), icon("Trash"), send, h("span", "lcopy", "Copy"))
    const rowsBox = h("div", "lrows")
    rowsBox.append(...rows)
    listU.append(h("div", "lhead", "Notes and edits"), rowsBox, tools)

    // The Draw rest's Actions tab, on its ground: rows 1 and 2, the count 2.
    // In capture px, scaled to the scene like the ground.
    const dl = h("div", "patch list dlist")
    dl.dataset.snap = ""
    const dtools = h("div", "ltools")
    dtools.append(icon("Eye"), icon("Trash"), h("span", "lsend", "Send to chat (2)"), h("span", "lcopy", "Copy"))
    const drows = h("div", "lrows")
    drows.append(row(1, NOTE_1), row(2, NOTE_2))
    dl.append(drows, dtools)
    Object.assign(dl.style, { left: pct(DRAW_LIST.x, CAP.w), top: pct(DRAW_LIST.y, CAP.h), width: px(DRAW_LIST.w), transform: `scale(${kk})` })
    const badge = h("span", "patch dbadge", "2")
    badge.dataset.snap = ""
    Object.assign(badge.style, { left: pct(DRAW_BADGE.x, CAP.w), top: pct(DRAW_BADGE.y, CAP.h), width: pct(DRAW_BADGE.w, CAP.w), height: pct(DRAW_BADGE.h, CAP.h), fontSize: px(10 * kk) })
    layers.draw.layer.append(dl, badge)
    Object.assign(layers.draw.patches, { list: dl, badge })

    const keys = h("div", "sk-keys")
    const tagBox = h("div", "tagbox")
    stage.scene.append(screen, c0.box, menuU, askU, listU, keys, tagBox)
    ui = { screen, layers, pin1, pin3, c0, menuU, pen, c1, askU, items, listU, rows, send, keys, tagBox }
    for (const u of [c0.box, menuU, askU, listU]) u.style.opacity = "0"
  }

  // One stroke from the top, clockwise around "Docs" and a little past its
  // start, as a hand closes a loop (center and radii measured on notes-draw).
  function circlePath() {
    const cx = 58, cy = 98.7, rx = 43.3, ry = 27.3
    const pts = []
    for (let i = 0; i <= 44; i++) {
      const t = -Math.PI / 2 + (i / 44) * Math.PI * 2.16
      const grow = 1 + 0.07 * (i / 44)
      pts.push(`${(cx + Math.cos(t) * rx * grow).toFixed(1)} ${(cy + Math.sin(t) * ry * grow).toFixed(1)}`)
    }
    return `M${pts.join(" L")}`
  }

  // ---- geometry (scene px)

  const k = () => Math.max(stage.design.width / CAP.w, stage.design.height / CAP.h)
  const cap = r => ({ x: r.x * k(), y: r.y * k(), w: r.w * k(), h: r.h * k() })
  const max = id => MAX[layout][id]
  const gutter = () => GUTTER[layout]
  const natural = u => ({ w: parseFloat(u.style.width) || u.offsetWidth, h: parseFloat(u.style.height) || u.offsetHeight })
  const W = () => stage.design.width
  const H = () => stage.design.height

  // The page's avatar on a unit's corner, in scene px. Units sit so it stays
  // inside the frame; under 700px wide css/notes.css gives it room above.
  function av() {
    const phone = window.innerWidth < 700
    const scale = stage.scale || 1
    return { s: (phone ? AVATAR.phone : AVATAR.wide) / scale, room: phone ? AVATAR.phoneRoom / scale : 0 }
  }
  // A unit whose avatar hangs below its bottom corner moves up until it fits.
  const keepBottom = (r, below) => ({ ...r, y: Math.max(gutter(), Math.min(r.y, H() + 4 - below - r.h)) })
  // Grown right and down from the unit's own top-left corner, kept inside.
  function anchored(src, n, m) {
    const w = n.w * m
    const hh = n.h * m
    return {
      x: Math.max(gutter(), Math.min(src.x, W() - gutter() - w)),
      y: Math.max(gutter(), Math.min(src.y, H() - gutter() - hh)),
      w,
      h: hh,
    }
  }
  // Wide: over its own place, below the headline. Compact: as low as the
  // bubble under its left corner allows, right of pin 1 so it covers none of it.
  function compTo() {
    const p = cap(R.pin1)
    const src = layout === "compact" ? { x: p.x + p.w + 4, y: H() } : cap(R.composer)
    return keepBottom(anchored(src, natural(ui.c0.box), max("comp")), AVATAR.below * av().s)
  }
  function menuTo() {
    // Its avatar sits on the top-right corner, above the piece: the piece
    // keeps the avatar's reach below the frame's top, as the list does.
    const a = av()
    const top = Math.max(0, AVATAR.below * 1.15 * a.s - a.room)
    return coverRect(natural(ui.menuU), cap(R.menu), { x: 0, y: top, w: W(), h: H() - top }, { gutter: gutter(), max: max("menu") })
  }
  // The submenu grows right and down from its own corner, so it never covers
  // the context menu's rows beside it.
  function askTo() {
    const s = cap(R.askCard)
    const r = keepBottom(anchored({ x: s.x, y: s.y - 4 }, natural(ui.askU), max("ask")), AVATAR.below * av().s)
    // Its avatar hangs past the right corner: keep it inside the page.
    const scale = stage.scale || 1
    const gap = Math.max(0, window.innerWidth - root.getBoundingClientRect().right) / scale
    return { ...r, x: Math.max(gutter(), Math.min(r.x, W() - r.w - Math.max(gutter(), AVATAR.side * av().s - gap + 14))) }
  }
  // Sized for all three rows, so the list keeps its place while row 3 arrives;
  // its avatar sits on the top-left corner, clear of the tabs above the frame.
  function listTo() {
    const a = av()
    // A little more than its reach: the frame can shrink after this rest is
    // placed (the pinned film width), which makes the avatar larger in scene px.
    const top = Math.max(0, AVATAR.below * 1.15 * a.s - a.room)
    return coverRect({ w: R.list.w, h: R.list.h }, cap(R.list), { x: 0, y: top, w: W(), h: H() - top }, { gutter: gutter(), max: max("list") })
  }

  // The drawing's composer inside the menu unit, at the unit's rect.
  const c1Rect = (to) => {
    const m = to.w / R.menu.w
    return { x: to.x + 14.7 * m, y: to.y + 138 * m, w: R.composer.w * m, h: R.composer.h * m }
  }

  // A point inside a unit, from its own px.
  const inUnit = (u, to, x, y) => ({ x: to.x + x * (to.w / u.offsetWidth), y: to.y + y * (to.w / u.offsetWidth) })

  // Where the cursor rests after each beat: on empty ground beside the unit.
  function spot(k0) {
    const W = stage.design.width
    const H = stage.design.height
    // Right of the headline, on the page's empty ground (both rests lead to
    // a move up there: the headline, then the app's menu button).
    if (k0 <= 0) { const e = cap(R.emptyRight); return { x: Math.min(e.x, W - 16), y: e.y } }
    // Right of the menu piece, low, clear of the avatar on its top-right corner.
    if (k0 === 1) { const r = menuTo(); return { x: Math.min(r.x + r.w + 40, W - 24), y: r.y + r.h * 0.78 } }
    const r = listTo()
    return { x: Math.max(24, r.x - 40), y: Math.min(r.y + r.h * 0.8, H - 24) }
  }

  // ---- state

  function showKeys(list) {
    if (list) {
      ui.keys.replaceChildren(keycaps(list))
      ui.keys.setAttribute("data-show", "")
    } else ui.keys.removeAttribute("data-show")
  }

  // Save note: the composer leaves at once, as the product's does, folding
  // into its mark (`at`, scene px): scaled toward it and faded on --ease-out.
  // The Pin composer is a unit: its fold is its lift animation, held at the
  // end, so the next place or lift cancels it. The drawing's composer closes
  // by its own data-open and folds about its local origin.
  function fold(node, at, rect) {
    const unit = node === ui.c0.box
    if (unit) node.removeAttribute("data-lifted")
    node.removeAttribute("data-open")
    if (reduced.matches) {
      if (unit) node.style.opacity = "0"
      return
    }
    const f = FOLD.scale
    const opts = { duration: FOLD.ms, easing: FOLD.easing }
    if (unit) {
      const k0 = rect.w / R.composer.w
      const end = `translate(${at.x * (1 - f) + rect.x * f}px, ${at.y * (1 - f) + rect.y * f}px) scale(${k0 * f})`
      const anim = node.animate([
        { transform: node.style.transform, opacity: 1 },
        { transform: end, opacity: 0 },
      ], { ...opts, fill: "forwards" })
      node._skLift = anim
      node.style.opacity = "0"
    } else {
      node.style.transformOrigin = `${at.x}px ${at.y}px`
      node._fold = node.animate([{ scale: 1, opacity: 1 }, { scale: f, opacity: 0 }], opts)
    }
  }
  // The drawing's composer opens again unfolded.
  function unfold(node) {
    node._fold?.cancel()
    node._fold = null
    node.style.removeProperty("transform-origin")
  }

  function unitAt(u, to) {
    if (to) {
      place(u, to)
      u.setAttribute("data-lifted", "")
      u.style.boxShadow = "var(--sk-shadow-float)"
      u.style.opacity = "1"
    } else {
      u.removeAttribute("data-lifted")
      u.style.opacity = "0"
    }
  }

  function rest(k0, { instant, via }) {
    const snap = instant || via === "mount" || via === "layout" || reduced.matches
    for (const t of [ui.c0.text, ui.c1.text]) t.querySelector(".sk-caret")?.remove()
    // Every rest is after the save: the composers have folded into their marks.
    ui.c0.text.textContent = ""
    ui.c1.text.textContent = ""
    unfold(ui.c1.box)
    ui.c1.box.removeAttribute("data-open")
    ui.pen.style.strokeDashoffset = k0 >= 1 ? "0" : "1"
    for (const it of ui.items) it.removeAttribute("data-hover")
    for (const s of [ui.c0.save, ui.c1.save]) s.removeAttribute("data-press")
    ui.rows[2].toggleAttribute("data-new", k0 < 2)
    ui.send.textContent = k0 >= 2 ? "Send to chat (3)" : "Send to chat (2)"

    showGround(GROUND_OF[k0], { instant: snap })
    dress("pin", "panel", k0 < 0)
    dress("pin", "tool", k0 < 0)
    for (const id of ["list", "badge", "low"]) dress("draw", id, k0 >= 1)
    ui.pin1.toggleAttribute("data-on", k0 === 0 || k0 >= 2)
    ui.pin3.toggleAttribute("data-on", k0 >= 2)
    showKeys(null)

    unitAt(ui.c0.box, null)
    unitAt(ui.menuU, k0 === 1 && menuTo())
    unitAt(ui.askU, null)
    unitAt(ui.listU, k0 === 2 && listTo())
    // The wash is under a lifted unit; the Pin rest has none, only pin 1.
    wash(ui.screen, k0 >= 1 ? 0.3 : 0, { instant: snap })

    if (k0 === 0) tag("pin", cap(R.pin1), true)
    else if (k0 === 1) tag("menu", menuTo(), true)
    else if (k0 === 2) tag("list", listTo(), true)
    else tag(null, null, true)
    if (via !== "act") stage.cursor.at(spot(k0))
    if (via === "jump" && k0 >= 0) stage.cursor.kind(k0 === 2 ? "point" : "talk").show().rest()
    if (k0 < 0) stage.cursor.kind("point")
  }

  // Types into a composer while the page's avatar reads along the line.
  // Drives fn(p), p from 0 to 1, over ms of the act's own time, by elapsed
  // time: a late timer (a busy main thread) skips ahead instead of stretching
  // the gesture. Each step counts at most 100ms, so a paused act (the stage
  // off screen) adds none.
  async function over(a, ms, fn) {
    let t = 0
    let last = performance.now()
    while (t < ms && !a.signal.aborted) {
      await a.wait(16)
      const now = performance.now()
      t += Math.min(100, now - last)
      last = now
      a.step(() => fn(Math.min(1, t / ms)))
    }
  }

  // Types into a composer at 35ms a letter while the page's avatar reads
  // along the line, with the stage kit's caret (solid while typing).
  async function type(target, text, a) {
    const total = text.length
    const watch = new MutationObserver(() => {
      emit("notes:type", { p: Math.min(1, (target.textContent || "").length / total) })
    })
    watch.observe(target, { childList: true, characterData: true, subtree: true })
    const caret = h("span", "sk-caret")
    caret.setAttribute("data-typing", "")
    const node = document.createTextNode("")
    target.append(node, caret)
    try {
      await over(a, (total * 1000) / CPS, p => { node.data = text.slice(0, Math.ceil(p * total)) })
    } finally {
      caret.remove()
      watch.disconnect()
      emit("notes:type", { p: null })
    }
  }

  async function act(k0, a) {
    await ready
    const c = stage.cursor
    const sig = { signal: a.signal }

    if (k0 === 0) {
      c.kind("point").show()
      a.step(() => showKeys(["C"]))
      await a.wait(260)
      a.step(() => { dress("pin", "tool", false); c.kind("talk") })
      await a.wait(140)
      // A click on the headline's first line; the pin lands at its corner.
      const head = cap(R.head)
      await c.moveTo({ x: head.x + head.w * 0.22, y: head.y + head.h * 0.3 }, { dur: 620, ...sig })
      await c.press(null, sig)
      a.step(() => { ui.pin1.setAttribute("data-on", ""); showKeys(null) })
      await a.wait(80)
      a.step(() => { ui.c0.text.textContent = ""; wash(ui.screen, 0.3) })
      const to = compTo()
      const up = lift(ui.c0.box, { from: cap(R.composer), to, ms: 600, ...sig })
      await a.wait(100)
      const away = c.moveTo(spot(0), { dur: 600, ...sig })
      // The avatar opens with the composer, on the corner where it lands.
      await a.wait(230)
      a.step(() => tag("c0", to))
      await up
      await away
      await type(ui.c0.text, NOTE_1, a)
      await a.wait(HOLD)
      await c.moveTo(ui.c0.save, { at: SAVE_AT, dur: 420, ...sig })
      await c.press(ui.c0.save, sig)
      // Saved: the smile, the composer folds into pin 1, the note is listed;
      // then the avatar goes to the pin, its tail on it.
      a.step(() => {
        emit("notes:saved")
        fold(ui.c0.box, { x: cap(R.pin1).x + cap(R.pin1).w / 2, y: cap(R.pin1).y + cap(R.pin1).h / 2 }, to)
        dress("pin", "panel", false)
        wash(ui.screen, 0)
      })
      // The cursor fades where it pressed: parked on empty canvas it would be
      // a second talk avatar pointing at nothing beside the tag.
      a.step(() => c.hide())
      await a.wait(FOLD.ms + 20)
      a.step(() => tag("pin", cap(R.pin1)))
    }

    if (k0 === 1) {
      // Space lends the pointer to the app: its own menu button opens its menu.
      a.step(() => showKeys(["Space"]))
      c.kind("talk").show()
      const btn = cap(R.menuBtn)
      const go = c.moveTo({ x: btn.x + btn.w * 0.55, y: btn.y + btn.h * 0.6 }, { dur: 460, ...sig })
      await a.wait(180)
      a.step(() => c.kind("hand"))
      await go
      await c.press(null, sig)
      const to = menuTo()
      a.step(() => {
        // The menu opens over the page: its piece covers what the capture
        // drew there (the circle, the composer) until the lift. Pin's
        // composer folded on its save, so no composer is open under Space.
        // The app's menu opens at once: no fade, or the ground's baked
        // composer shows through the piece while it comes in.
        place(ui.menuU, cap(R.menu))
        ui.menuU.style.boxShadow = ""
        ui.menuU.style.transition = "none"
        ui.menuU.style.opacity = "1"
        void ui.menuU.offsetWidth
        ui.menuU.style.removeProperty("transition")
        tag("menu", to)
        unitAt(ui.c0.box, null)
        unfold(ui.c1.box)
        ui.c1.box.removeAttribute("data-open")
        ui.c1.text.textContent = ""
        ui.pen.style.strokeDashoffset = "1"
        for (const id of ["list", "badge", "low"]) dress("draw", id, false)
        ui.pin1.removeAttribute("data-on")
        wash(ui.screen, 0)
        // The app's menu covers its page at once, so the ground cuts too.
        showGround("draw", { instant: true })
      })
      await a.wait(280)
      a.step(() => { showKeys(null); c.kind("talk"); wash(ui.screen, 0.3) })
      const up = lift(ui.menuU, { from: cap(R.menu), to, fade: false, ms: 600, ...sig })
      // The pen: one loop around "Docs", the bubble's tail on the line. The
      // cursor heads for where the loop starts while the piece lands.
      const len = ui.pen.getTotalLength()
      const s = to.w / ui.menuU.offsetWidth
      const at = i => { const p = ui.pen.getPointAtLength(len * i); return { x: to.x + p.x * s, y: to.y + p.y * s } }
      await a.wait(200)
      await c.moveTo(at(0), { dur: 360, ...sig })
      await up
      await over(a, 440, p => { ui.pen.style.strokeDashoffset = String(1 - p); c.at(at(p)) })
      await a.wait(60)
      a.step(() => { unfold(ui.c1.box); ui.c1.box.setAttribute("data-open", ""); tag("c1", c1Rect(to)) })
      // The cursor clears the field while the note types.
      const clear = c.moveTo(spot(1), { dur: 480, ...sig })
      await a.wait(60)
      await type(ui.c1.text, NOTE_2, a)
      await clear
      await a.wait(HOLD)
      await c.moveTo(ui.c1.save, { at: SAVE_AT, dur: 380, ...sig })
      await c.press(ui.c1.save, sig)
      // Saved: the smile, the composer folds into the drawing, the note is
      // listed as row 2 (the count and Send to chat read 2), and the avatar
      // goes back up to the menu piece's corner.
      // The circle's middle (58, 98.7 in the menu piece's px) in the
      // composer's own px: it sits at 14.7, 138 in the piece.
      a.step(() => {
        emit("notes:saved")
        fold(ui.c1.box, { x: 58 - 14.7, y: 98.7 - 138 })
        for (const id of ["list", "badge", "low"]) dress("draw", id, true)
      })
      a.step(() => c.hide())
      await a.wait(FOLD.ms + 20)
      a.step(() => tag("menu", to))
    }

    if (k0 === 2) {
      // Back on the page, in Inspect (V): a right-click on the headline.
      const to = askTo()
      a.step(() => {
        setDown(ui.menuU, { to: cap(R.menu), ms: 300 })
        tag("ask", to)
        wash(ui.screen, 0)
        showGround("base")
        ui.pin1.setAttribute("data-on", "")
        showKeys(["V"])
        c.kind("point").show()
      })
      await a.wait(420)
      const m = cap(R.ctxMenu)
      await c.moveTo({ x: m.x - 1, y: m.y - 1 }, { dur: 760, ...sig })
      await c.press(null, sig)
      a.step(() => { showKeys(null); showGround("ask", { instant: true }) })
      await a.wait(200)
      a.step(() => wash(ui.screen, 0.3))
      await lift(ui.askU, { from: cap(R.askCard), to, ...sig })
      const tidy = ui.items[1]
      await c.moveTo(inUnit(ui.askU, to, 128, 44), { dur: 560, ...sig })
      a.step(() => tidy.setAttribute("data-hover", ""))
      await a.wait(260)
      await c.press(tidy, sig)
      // The menus close at once, as the editor's do; the note lands as row 3.
      a.step(() => {
        ui.askU.style.opacity = "0"
        ui.askU.removeAttribute("data-lifted")
        tidy.removeAttribute("data-hover")
        showGround("base", { instant: true })
        ui.pin3.setAttribute("data-on", "")
        ui.rows[2].setAttribute("data-new", "")
        ui.send.textContent = "Send to chat (2)"
        tag("list", listTo())
      })
      await lift(ui.listU, { from: cap(R.list), to: listTo(), ...sig })
      a.step(() => { ui.rows[2].removeAttribute("data-new"); ui.send.textContent = "Send to chat (3)" })
      await a.wait(200)
      await c.moveTo(spot(2), { dur: 640, ...sig })
      await a.wait(400)
    }
  }

  return director(stage, { render, rest, act, beats: meta.beats })
}
