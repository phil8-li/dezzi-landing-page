/**
 * edit: "Design like Figma. On the real thing."
 *
 * Today's editor (assets/shots/dezzi) bare: the capture is the stage. Each
 * beat lifts the one unit it is about, rebuilt in DOM at the product's size
 * from the capture's own strings and geometry, in place over a 0.3 wash. What
 * the page itself shows (a band, a moved paragraph, a new color, a guide) is
 * drawn in capture px over the capture, so it lines up.
 *
 *   0 Direct edit  select the entire headline ("BIG-PICTURE MIND,"), press ⌘A,
 *                  and retype "STRATEGIC VISION," in place
 *   1 Spacing      the Spacing box; point at the bottom padding side and its
 *                  band shows on the page; the spacing tokens open under it;
 *                  pick 16: the band and the page grow 16px. Then the side is
 *                  the visitor's: a slider over the cell (makeControl)
 *   2 Color        select the black subtext, press the Fill well; drag up the
 *                  neutral gray edge of the color area, pick muted-foreground
 *                  (#737373); the card closes, the subtext softens to gray and
 *                  the Fill row names the token
 *   3 Rulers       ⇧R; the rulers capture (the page moves in by 20px); a guide
 *                  dragged out of the top ruler to Y 195; then ⌥ held over the
 *                  second headline measures the gap under the selection: 40
 *
 * Every number below is a CSS px of the 1600 × 1000 capture (manifest.json
 * geometry, then pixel scans of the 2400 files). Open: preview.html?stage=edit
 */

import {
  createStage, director, keycaps, typeInto, shots, wash,
  lift, setDown, coverRect, place, reduced,
} from "./stagekit.js"

export const meta = {
  name: "edit",
  // The capture's 1.6, the hero mock's aspect: the hero lands on the whole stage.
  width: 1000,
  height: 625,
  compact: { below: 560, width: 358, height: 224 },
  beats: ["Direct edit", "Spacing", "Color", "Rulers"],
  poster: 1,
  theme: "dark",
  className: "look-dezzi",
}

const CSS_ID = "stage-edit-css"
const W = 1600, H = 1000
const SHOT = name => new URL(`../assets/shots/dezzi/${name}-2400.webp`, import.meta.url).href
const LIST = { base: SHOT("edit-base"), rulers: SHOT("rulers") }
const SPACING = SHOT("spacing") // crops only: pin 1 and the Actions tab's count, the note every edit becomes
const UNSEL = SHOT("notes-draw") // crop only: the unselected h1 for beat 2 when selection moves to the subtext
const SPRITE = new URL("../assets/icons.svg", import.meta.url).href

// ---- geometry, capture px
const SEL = { x: 337, y: 202, w: 905, h: 71 }          // the h1's selection (edit-base)
const UNSEL_CROP = { x: 326, y: 192, w: 928, h: 98 }   // clean h1 crop (no selection box or handles)
const TAGLINE = { x: 460, y: 424, w: 660, h: 24 }      // the subtext (edit-base)
const TAG_SEL = { x: 450, y: 420, w: 680, h: 32 }      // selection box around the subtext
const TAG_PATCH = { x: 446, y: 416, w: 688, h: 40 }    // opaque paper ground behind the DOM subtext
const TAG_PIN = { x: 416, y: 421, w: 30, h: 30 }       // pin 1 beside the subtext in beat 2
const CANVAS = { x: 240, w: 1100 }                     // between the panels
const TOOLBAR = { x: 618, y: 948, w: 364, h: 40 }
const PAD = 16                                          // the headline unit's own page around SEL
const P = 10                                            // a panel unit's own panel around its part
const BOX = { x: 1353, y: 269, w: 235, h: 122 }        // the Spacing box
const CELL = { x: 1455, y: 342, w: 32, h: 24 }         // its bottom padding side
const TOKENS = { x: 1223, y: 370, w: 264, h: 322 }     // the spacing token list under the cell
const POP = { x: 1324, y: 276, w: 264, h: 524 }        // the color popover
const WELL = { x: 1358, y: 809, w: 14, h: 14 }         // the Fill well
const FILL = { x: 1353, y: 804, w: 235, h: 24 }        // the Fill row
const PIN = { x: 309, y: 222, w: 30, h: 30 }           // pin 1 (spacing capture)
const TABS = { x: 1341, y: 8, w: 259, h: 34 }          // the inspector's tabs (spacing capture)
const RULER = 20                                        // the rulers' thickness; the page moves in by it
const GUIDE = { x: 260, w: 1080, to: 215 }             // the guide, at page y 195
const BADGE = { x: 1261, y: 191, w: 44, h: 18 }        // "Y 195"
// ⌥ over the second headline (rulers capture): the h1 is selected (347..1252,
// 215..286); the second headline sits 40px under it (350..1249, 326..397).
// The product draws one line across the gap at the middle of the boxes' shared
// columns, its badge 14px right of it, and outlines the hovered target.
const SUB = { x: 350, y: 326, w: 899, h: 71 }
const GAP = { x: 800, y: 286, h: 40 }
const ALT_AT = { x: 1120, y: 360 }                     // cursor over the second headline

// Direct edit: full headline block rewrite with the same meaning.
const HEAD_FROM = "BIG-PICTURE MIND,"
const HEAD_TO = "STRATEGIC VISION,"
const TAGLINE_TEXT = "I turn ambiguity into shipped products that solve real problems for billions."

// The site's spacing scale (spacing-2400.webp).
const STEPS = [
  { name: "2", px: 2 }, { name: "4", px: 4 }, { name: "8", px: 8 }, { name: "12", px: 12 },
  { name: "16", px: 16 }, { name: "20", px: 20 }, { name: "24", px: 24 }, { name: "32", px: 32 },
]
const SCRUB = STEPS.filter(s => s.px >= 8 && s.px <= 32) // the visitor's side snaps to these
const PICKED = 16
const PICK_INDEX = 4

// The color grid as color-2400.webp draws it, row by row (the site's tokens).
const SWATCHES = "050505 fafafa 0a0a0a fafafa 0a0a0a fafafa e0e0e0 050505 111111 fafafa 111111 adadad 111111 fafafa ff6467 434343 515151 848484 8ec5ff 2b7fff 155dfc 1447e6 193cb8 0a0a0a fafafa e0e0e0 050505 111111 fafafa 434343 848484 050505 0a0a0a 111111 fafafa adadad 848484 515151 e0e0e0 434343 a3a3a3 212121 f5f3ef ede8dd 050505 fafafa f5f5f5 0e1a20 1c2427 24282b 2e2f30 f2ede3 a1a1a1 e5e5e5 171717 f5f5f5 fafafa 171717 0a0a0a fafafa 193cb8 1447e6 155dfc 2b7fff 8ec5ff a1a1a1 e5e5e5 434343 df2225 171717 737373 f5f5f5 171717 f5f5f5 fafafa 171717 0a0a0a ffffff 0a0a0a ffffff 0a0a0a ffffff ffffff f3f5f7".split(" ")
const TOKEN_I = 70 // --muted-foreground, oklch(0.556 0 0) = #737373
const TOKEN = { name: "muted-foreground", hex: "#737373" }
const INK_DEFAULT = "#000000"
const DRAG_TO = { s: 0, v: 0.52 } // drag up the neutral gray edge (#000000 -> #858585) before snapping to muted-foreground

// Each unit's largest lift (scene px per capture px; the capture is drawn at
// 0.625 wide and 0.224 compact): the headline 1.2 times the capture, a panel
// part 1.44 times, so its 12px text reads at about 9 to 11px on the page.
const MAX = {
  wide: { head: 0.75, box: 0.9, pop: 0.85, fill: 0.9 },
  compact: { head: 0.36, box: 0.64, pop: 0.38, fill: 0.64 },
}
const GUTTER = { wide: 16, compact: 12 }
const WASH = 0.3

const px = n => `${n}px`

function h(tag, cls, text) {
  const node = document.createElement(tag)
  if (cls) node.className = cls
  if (text != null) node.textContent = text
  return node
}

function at(node, x, y, w, hgt) {
  node.style.position = "absolute"
  node.style.left = px(x)
  node.style.top = px(y)
  if (w != null) node.style.width = px(w)
  if (hgt != null) node.style.height = px(hgt)
  return node
}

// A piece of a capture at its own place, in capture px.
function crop(url, r, cls = "") {
  const node = at(h("div", `crop ${cls}`), r.x, r.y, r.w, r.h)
  node.style.backgroundImage = `url("${url}")`
  node.style.backgroundPosition = `${-r.x}px ${-r.y}px`
  return node
}

function icon(id) {
  const wrap = document.createElement("span")
  wrap.innerHTML = `<svg class="sk-icon" aria-hidden="true"><use href="${SPRITE}#${id}"/></svg>`
  return wrap.firstChild
}

function selBox() {
  const box = h("div", "sel")
  for (const [x, y] of [[0, 0], [50, 0], [100, 0], [0, 50], [100, 50], [0, 100], [50, 100], [100, 100]]) {
    const i = h("i")
    Object.assign(i.style, { left: `${x}%`, top: `${y}%` })
    box.append(i)
  }
  return box
}

function hsvHex(hue, s, v) {
  const f = n => {
    const k = (n + hue / 60) % 6
    return Math.round(255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1))))
  }
  return [f(5), f(3), f(1)].map(c => c.toString(16).padStart(2, "0")).join("").toUpperCase()
}

function loadCss() {
  let link = document.getElementById(CSS_ID)
  if (!link) {
    link = document.createElement("link")
    link.id = CSS_ID
    link.rel = "stylesheet"
    link.href = new URL("./edit.css", import.meta.url).href
    link.addEventListener("load", () => { link.dataset.ready = "1" }, { once: true })
    document.head.append(link)
  }
  // Acts measure their targets, so they wait for the sheet and the fonts.
  const sheet = link.dataset.ready === "1" || link.sheet
    ? Promise.resolve()
    : new Promise(r => link.addEventListener("load", r, { once: true }))
  return sheet
    .then(() => Promise.all([
      document.fonts.load("600 92px 'Instrument Sans'"),
      document.fonts.load("400 20px 'Instrument Sans'"),
      document.fonts.load("12px 'Inter Stage'"),
    ]))
    .catch(() => {})
}

// The h1 as the lifted Direct edit unit draws it: bold uppercase sans in its
// 905px box. `word` holds the entire headline block so Direct edit rewrites the
// whole line in place.
function headline(word) {
  const head = h("div", "head")
  const text = h("span", "ht")
  text.append(word)
  head.append(text)
  return head
}

// ---------- the units ----------

function buildHeadUnit(word) {
  const unit = h("div", "unit page")
  Object.assign(unit.style, { width: px(SEL.w + 2 * PAD), height: px(SEL.h + 2 * PAD) })
  const head = at(headline(word), PAD, PAD, SEL.w, SEL.h)
  head.append(selBox())
  // Pin 1 where the canvas draws it, at the selection's left: lifted, the
  // headline carries its own note, the pin's round part only.
  const pin = crop(SPACING, PIN, "g-noted pin")
  Object.assign(pin.style, { left: px(PIN.x - SEL.x + PAD), top: px(PIN.y - SEL.y + PAD) })
  unit.append(head, pin)
  return unit
}

// The Spacing box: margin around padding around the content size, one cell per
// side, as the Design tab draws it (inspector/box-model.ts).
function buildBoxUnit() {
  const unit = h("div", "unit panel")
  Object.assign(unit.style, { width: px(BOX.w + 2 * P), height: px(BOX.h + 2 * P) })
  const box = at(h("div", "bx"), P, P, BOX.w, BOX.h)
  box.append(at(h("span", "bx-label", "Margin"), 8, 4))
  const pad = at(h("div", "bx-pad"), 32, 24, 171, 74)
  pad.append(at(h("span", "bx-label", "Padding"), 7, 3))
  box.append(pad, at(h("div", "bx-content", "905 × 71"), 69, 52, 96, 18))
  const cellAt = (cx, cy) => at(h("span", "bx-cell", "0"), cx - BOX.x - 16, cy - BOX.y - 12, 32, 24)
  for (const [cx, cy] of [[1470, 281], [1369, 330], [1572, 330], [1470, 379], [1470, 305], [1401, 330], [1539, 330]]) box.append(cellAt(cx, cy))
  const cell = cellAt(CELL.x + 16, CELL.y + 12)
  cell.classList.add("bx-b")
  box.append(cell)
  unit.append(box)
  return { unit, cell }
}

// The spacing tokens under a side (inspector/token-picker.ts), titled with the side.
function buildTokenList() {
  const unit = h("div", "tl-u")
  Object.assign(unit.style, { width: px(TOKENS.w), height: px(TOKENS.h) })
  const card = h("div", "tl")
  const head = h("div", "tl-head")
  head.append(h("span", "tl-title", "Bottom padding"), icon("i-ToolClose"))
  const search = h("div", "tl-search")
  search.append(icon("i-Search"), h("span", "tl-ph", "Search"))
  card.append(head, search, h("div", "tl-group", "Spacing"))
  const rows = STEPS.map(step => {
    const row = h("div", "tl-row")
    row.append(h("span", "", step.name), h("span", "tl-px", `${step.px}px`))
    card.append(row)
    return row
  })
  unit.append(card)
  return { unit, rows }
}

// The color popover from the Fill well (inspector/color-popover.ts): area, hue
// bar, value field, the app's color tokens as a grid.
function buildPopover() {
  const unit = h("div", "unit pop")
  Object.assign(unit.style, { width: px(POP.w), height: px(POP.h) })
  const head = at(h("div", "pop-head"), 0, 0, POP.w, 32)
  head.append(h("span", "pop-title", "Text color"), icon("i-ToolClose"))
  const area = at(h("div", "pop-area"), 12, 44, 240, 120)
  const knob = h("i", "pop-knob")
  area.append(knob)
  const hue = at(h("div", "pop-hue"), 12, 176, 240, 8)
  hue.append(h("i", "pop-hue-knob"))
  const value = at(h("div", "pop-value"), 12, 194, 240, 28)
  const hex = h("span", "", INK_DEFAULT.slice(1).toUpperCase())
  value.append(hex)
  const search = at(h("div", "pop-search"), 0, 233, POP.w, 32)
  const grid = h("span", "pop-grid")
  grid.append(icon("i-Grid2x2-filled"))
  search.append(icon("i-Search"), h("span", "tl-ph", "Search"), grid)
  const group = at(h("div", "tl-group", "Color"), 0, 273)
  const swatches = SWATCHES.map((c, i) => {
    const sw = at(h("i", "pop-sw"), 12 + (i % 10) * 24.78, 297 + Math.floor(i / 10) * 24.75, 16, 16)
    sw.style.background = `#${c}`
    return sw
  })
  // The editor's tooltip names a swatch: above it, clamped inside the popover.
  const tip = h("div", "pop-tip", TOKEN.name)
  const t = swatches[TOKEN_I]
  const tipX = Math.max(66, Math.min(POP.w - 66, parseFloat(t.style.left) + 8))
  at(tip, tipX, parseFloat(t.style.top) - 6)
  unit.append(head, area, hue, value, search, group, ...swatches, tip)
  return { unit, area, knob, hex, token: t, tip }
}

// The Fill row after the pick: the well in the token's color, its name bound.
function buildFillUnit() {
  const unit = h("div", "unit panel")
  Object.assign(unit.style, { width: px(FILL.w + 2 * P), height: px(FILL.h + 2 * P) })
  const field = at(h("div", "fill-f"), P, P, 158, 24)
  const well = h("i", "fill-well")
  well.style.background = TOKEN.hex
  field.append(well, h("span", "fill-chip", TOKEN.name))
  const opacity = at(h("div", "fill-f fill-o"), P + 163, P, 72, 24)
  opacity.append(h("span", "", "100"), h("span", "fill-pct", "%"))
  unit.append(field, opacity)
  return unit
}

export function mount(root) {
  const ready = loadCss()
  const stage = createStage(root, meta, { className: `${meta.className} st-edit` })
  let ui = {}
  let layout = "wide"
  let beat = -1
  let rested = -1     // the last beat whose rest ran; a cut act never reaches its own
  let pad = PICKED    // the bottom padding beat 1 rests on: the pick, then the visitor's
  let control = null  // the visitor's slider, outside the inert scene

  function render(next) {
    layout = next
    stage.scene.replaceChildren()
    const screen = h("div", "sk-screen")
    const layers = shots(screen, { width: W, height: H, list: LIST })

    // Under the wash: what the page itself shows changed.
    const under = at(h("div", "cap cap-under"), 0, 0, W, H)
    // Spacing: the page under the h1 moves down by the padding, the h1's own
    // box grows (its selection is drawn over the wash), and the ground's old
    // handles are covered where they no longer belong.
    // The h1's comma reaches y 285, so the move starts under it.
    const top = SEL.y + SEL.h + 14
    const shift = at(h("div", "pshift"), CANVAS.x, top, CANVAS.w, H - top)
    const moved = crop(LIST.base, { x: CANVAS.x, y: top, w: CANVAS.w, h: H - top }, "moved")
    Object.assign(moved.style, { left: "0", top: "0" })
    // The toolbar floats over the page and stays: the moved copy has a hole
    // where its own toolbar is, and the unmoved toolbar shows through it.
    const bar = { x: TOOLBAR.x - 6, y: TOOLBAR.y - 4, w: TOOLBAR.w + 12, h: H - TOOLBAR.y + 4 }
    const still = crop(LIST.base, bar)
    Object.assign(still.style, { left: px(bar.x - CANVAS.x), top: px(bar.y - top) })
    const t = { x: TOOLBAR.x - CANVAS.x - 6, y: TOOLBAR.y - top - 4, r: TOOLBAR.x - CANVAS.x + TOOLBAR.w + 6, b: TOOLBAR.y - top + TOOLBAR.h + 10 }
    const ty = `calc(${t.y}px - var(--p, 0px))`
    moved.style.clipPath = `polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, ${t.x}px ${ty}, ${t.r}px ${ty}, ${t.r}px ${t.b}px, ${t.x}px ${t.b}px, ${t.x}px ${ty})`
    shift.append(still, moved)
    const midY = SEL.y + SEL.h / 2
    const botY = SEL.y + SEL.h
    const covers = [[SEL.x, midY], [SEL.x + SEL.w, midY], [SEL.x, botY], [SEL.x + SEL.w / 2, botY]]
      .map(([x, y]) => at(h("i", "pcover"), x - 4.5, y - 4.5, 9, 9))
    covers.push(at(h("i", "pcover"), SEL.x + SEL.w - 1, botY - 3, 6, 6))
    const spacing = h("div", "group g-spacing")
    spacing.append(shift, ...covers)
    // Color: once the designer clicks the subtext, the unselected h1 crop clears
    // the headline's baked selection box and the subtext renders as real DOM text
    // on the page's #fcfcfc ground so only text color changes — never a fill box.
    const colorG = h("div", "group g-color")
    const unselH1 = crop(UNSEL, UNSEL_CROP)
    const subP = at(h("div", "subp"), TAG_PATCH.x, TAG_PATCH.y, TAG_PATCH.w, TAG_PATCH.h)
    subP.append(h("span", "subt", TAGLINE_TEXT))
    colorG.append(unselH1, subP)
    // Rulers: the capture's own guide and badge, covered, so the drag draws them.
    const rulers = h("div", "group g-rulers")
    rulers.append(at(h("i", "pcover"), GUIDE.x, GUIDE.to - 2, GUIDE.w, 4), at(h("i", "pcover"), BADGE.x - 1, BADGE.y - 1, BADGE.w + 2, BADGE.h + 2))
    // Every edit becomes a note: pin 1 beside the edited element and the Actions
    // tab's count, as the spacing capture draws them, at the end of each edit beat.
    const notes = h("div", "group g-notes")
    const subPin = crop(SPACING, PIN, "g-noted pin-sub")
    Object.assign(subPin.style, { left: px(TAG_PIN.x), top: px(TAG_PIN.y) })
    notes.append(crop(SPACING, PIN, "g-noted pin-head"), subPin, crop(SPACING, TABS, "g-noted"))
    under.append(spacing, colorG, rulers, notes)
    screen.append(under)
    wash(screen, 0, { instant: true })

    // Over the wash: the editor's own overlays on the page.
    const over = at(h("div", "cap cap-over"), 0, 0, W, H)
    const sel = at(selBox(), SEL.x, SEL.y, SEL.w, SEL.h)
    sel.classList.add("osel")
    const subSel = at(selBox(), TAG_SEL.x, TAG_SEL.y, TAG_SEL.w, TAG_SEL.h)
    subSel.classList.add("osel-sub")
    const band = at(h("div", "band"), SEL.x, SEL.y + SEL.h, SEL.w, 0)
    const bandTag = h("span", "band-tag", "0")
    band.append(bandTag)
    const guide = at(h("div", "guide"), GUIDE.x, 0, GUIDE.w, 1)
    const badge = at(h("div", "gbadge", "Y 195"), BADGE.x, BADGE.y, BADGE.w, BADGE.h)
    // ⌥'s readout: the target's outline, the line across the gap, its badge.
    const measure = h("div", "meas")
    measure.append(
      at(h("i", "meas-target"), SUB.x, SUB.y, SUB.w, SUB.h),
      at(h("i", "meas-line"), GAP.x, GAP.y, 1, GAP.h),
      at(h("span", "meas-badge", String(GAP.h)), GAP.x + 14, GAP.y + GAP.h / 2),
    )
    over.append(sel, subSel, band, guide, badge, measure)
    screen.append(over)

    const word = h("span", "word", HEAD_FROM)
    const headU = buildHeadUnit(word)
    const box = buildBoxUnit()
    const list = buildTokenList()
    const pop = buildPopover()
    const fillU = buildFillUnit()
    const keys = h("div", "sk-keys")
    stage.scene.append(screen, headU, box.unit, list.unit, pop.unit, fillU, keys)
    ui = { screen, layers, under, over, spacing, notes, shift, subP, sel, subSel, band, bandTag, guide, badge, word, headU, box, list, pop, fillU, keys }
    fitCap()
  }

  // The two capture-px layers follow the capture's place in the scene.
  function fitCap() {
    if (!ui.layers) return
    const r = ui.layers.rect({ x: 0, y: 0, w: W, h: H })
    for (const node of [ui.under, ui.over]) node.style.transform = `translate(${r.x}px, ${r.y}px) scale(${r.w / W})`
  }

  // ---- geometry (scene px)

  const bounds = () => ({ x: 0, y: 0, w: stage.design.width, h: stage.design.height })
  const from = r => ui.layers.rect(r)
  const gutter = () => GUTTER[layout]
  const max = () => MAX[layout]
  const grow = (r, by) => ({ x: r.x - by, y: r.y - by, w: r.w + 2 * by, h: r.h + 2 * by })

  const HEAD_R = grow(SEL, PAD)
  const BOX_R = grow(BOX, P)
  const FILL_R = grow(FILL, P)
  const cover = (r, m) => coverRect({ w: r.w, h: r.h }, from(r), bounds(), { gutter: gutter(), max: m })
  const headTo = () => cover(HEAD_R, max().head)
  const boxTo = () => cover(BOX_R, max().box)
  const popTo = () => cover(POP, max().pop)
  const fillTo = () => cover(FILL_R, max().fill)
  // The list opens under the cell, its right edge on the cell's, as the
  // product places it; a phone column has no room under it, so there it opens
  // beside the box, top-aligned.
  function listTo() {
    const b = boxTo()
    const s = b.w / BOX_R.w
    const w = TOKENS.w * s, hgt = TOKENS.h * s
    if (layout === "compact") return { x: Math.max(gutter(), b.x - w - 6), y: b.y, w, h: hgt }
    return { x: b.x + (CELL.x + CELL.w - BOX_R.x) * s - w, y: b.y + (CELL.y + CELL.h + 4 - BOX_R.y) * s, w, h: hgt }
  }
  function cellRect() {
    const b = boxTo()
    const s = b.w / BOX_R.w
    return { x: b.x + (CELL.x - BOX_R.x) * s, y: b.y + (CELL.y - BOX_R.y) * s, w: CELL.w * s, h: CELL.h * s }
  }

  // Where the cursor rests after each beat: on empty surface near what it did.
  function spot(k) {
    if (k <= 0) { const r = headTo(); return { x: r.x + r.w * 0.84, y: Math.max(24, r.y - 26) } }
    if (k === 1) { const c = cellRect(); return { x: boxTo().x - 30, y: c.y + c.h + 34 } }
    if (k === 2) { const r = fillTo(); return { x: r.x - 34, y: r.y + r.h * 0.4 } }
    return from({ ...ALT_AT, w: 0, h: 0 })
  }

  // ---- state

  const nameOf = v => STEPS.find(s => s.px === v)?.name

  // The bottom padding as the page and the box show it: 0 is the capture.
  function setPad(v, { bound = v > 0, tag = true } = {}) {
    ui.shift.style.setProperty("--p", px(v))
    ui.sel.style.height = px(SEL.h + v)
    ui.band.style.height = px(v)
    const label = bound && nameOf(v) ? nameOf(v) : String(v)
    ui.bandTag.textContent = label
    ui.band.toggleAttribute("data-tag", tag)
    ui.box.cell.textContent = label
    ui.box.cell.dataset.state = bound ? "bound" : v ? "plain" : "muted"
    if (control) {
      control.setAttribute("aria-valuenow", String(v))
      control.setAttribute("aria-valuetext", `${v} pixels, spacing token ${nameOf(v) ?? "none"}`)
    }
  }

  const setSubColor = hex => ui.subP.style.setProperty("--ink", hex)

  // The note an edit became: pin 1 and "Actions 1", on the page and on the
  // lifted headline.
  function setNoted(on) {
    ui.notes.toggleAttribute("data-noted", on)
    ui.headU.toggleAttribute("data-noted", on)
  }

  function setKnob(s, v) {
    const { knob, hex } = ui.pop
    knob.style.left = `${s * 100}%`
    knob.style.top = `${(1 - v) * 100}%`
    knob.style.setProperty("--c", `#${hsvHex(0, s, v)}`)
    hex.textContent = hsvHex(0, s, v)
  }

  function setGuide(y) {
    ui.guide.style.transform = `translateY(${y}px)`
    ui.badge.textContent = `Y ${Math.max(0, Math.round(y - RULER))}`
    ui.badge.style.transform = `translateY(${y - GUIDE.to}px)`
  }

  // held: the keys stay down (⌥ is held while it measures).
  function showKeys(list, { held = false } = {}) {
    if (list) {
      ui.keys.replaceChildren(keycaps(list))
      if (held) ui.keys.querySelectorAll(".sk-keycap").forEach(cap => cap.setAttribute("data-press", ""))
      ui.keys.setAttribute("data-show", "")
    } else {
      ui.keys.removeAttribute("data-show")
    }
  }

  function liftedOf(k) {
    if (k === 0) return [ui.headU, headTo()]
    if (k === 1) return [ui.box.unit, boxTo()]
    if (k === 2) return [ui.fillU, fillTo()]
    return null
  }

  function rest(k, { instant, via }) {
    beat = via === "catch" ? -1 : k
    rested = k
    const snap = instant || via === "mount" || via === "layout" || reduced.matches
    // An unfinished act may have left a caret or a selection behind.
    ui.word.querySelector(".sk-caret")?.remove()
    ui.word.textContent = k === 0 ? HEAD_TO : HEAD_FROM
    ui.word.removeAttribute("data-sel")
    showKeys(k === 3 ? ["⌥"] : null, { held: true })
    ui.layers.show(k === 3 ? "rulers" : "base", { instant: snap })
    ui.screen.dataset.beat = String(k)
    ui.screen.toggleAttribute("data-sub-sel", k === 2)

    // Spacing: the picked side, its band and the page moved by it.
    if (k === 1) setPad(pad)
    else setPad(0, { tag: false })
    setNoted(k >= 0 && k <= 2)
    ui.box.cell.removeAttribute("data-focus")
    ui.box.cell.removeAttribute("data-hover")
    ui.list.unit.removeAttribute("data-open")
    for (const row of ui.list.rows) row.removeAttribute("data-hover")
    place(ui.list.unit, listTo())

    // Color: the subtext in the muted gray token; the card closed.
    setSubColor(k === 2 ? TOKEN.hex : INK_DEFAULT)
    setKnob(0, 0)
    ui.pop.tip.removeAttribute("data-show")
    ui.pop.unit.removeAttribute("data-lifted")
    ui.pop.unit.style.opacity = "0"

    // Rulers: the guide where the drag let go of it, and ⌥ still held.
    setGuide(GUIDE.to)
    ui.over.toggleAttribute("data-guide", k === 3)
    ui.over.toggleAttribute("data-measure", k === 3)

    const lifted = liftedOf(k)
    for (const u of [ui.headU, ui.box.unit, ui.fillU]) {
      if (lifted?.[0] === u) {
        place(u, lifted[1])
        u.setAttribute("data-lifted", "")
        u.style.boxShadow = "var(--sk-shadow-float)"
        u.style.opacity = "1"
      } else {
        u.removeAttribute("data-lifted")
        u.style.opacity = "0"
      }
    }
    wash(ui.screen, lifted ? WASH : 0, { instant: snap })
    // A jump lands on a rest that shows its cursor (the kit fades it in 4s);
    // the opening still and a layout switch only place it, hidden.
    if (via !== "act" && via !== "catch") stage.cursor.at(spot(k))
    if (via === "jump" && k >= 0) stage.cursor.kind("point").show().rest()
    syncControl()
  }

  async function act(k, a) {
    await ready
    // A scroll can start this act before the last one finished: settle that beat
    // first, so a list or card it opened does not ride into this one.
    if (a.signal.aborted) return
    if (k > 0 && rested !== k - 1) rest(k - 1, { instant: false, via: "catch" })
    const c = stage.cursor
    const sig = { signal: a.signal }
    // A cut act's awaits still return, so nothing below may touch a unit or the
    // cursor once the next act owns them: lift marks its unit before it looks.
    const rise = (u, o) => a.signal.aborted ? Promise.resolve() : lift(u, o)
    const sink = (u, o) => a.signal.aborted ? Promise.resolve() : setDown(u, o)
    const screen = ui.screen
    // Each beat is its own edit: the last one's note leaves as this one starts.
    if (k > 0) a.step(() => setNoted(false))

    if (k === 0) {
      c.kind("point").show()
      wash(screen, WASH)
      await rise(ui.headU, { from: from(HEAD_R), to: headTo(), ...sig })
      // Double-click into the headline, then ⌘A selects the entire block.
      await c.moveTo(ui.word, { at: { x: 0.45, y: 0.56 }, dur: 700, ...sig })
      await a.wait(120)
      await c.press(null, sig)
      await c.press(null, sig)
      a.step(() => showKeys(["⌘", "A"]))
      await a.wait(220)
      a.step(() => {
        ui.keys.querySelectorAll(".sk-keycap").forEach(cap => cap.setAttribute("data-press", ""))
        ui.word.setAttribute("data-sel", "")
      })
      await a.wait(140)
      a.step(() => ui.keys.querySelectorAll(".sk-keycap").forEach(cap => cap.removeAttribute("data-press")))
      await a.wait(280)
      a.step(() => showKeys(null))
      // Move the cursor clear of the text line as the whole block retypes.
      a.step(() => { ui.word.removeAttribute("data-sel"); ui.word.textContent = "" })
      const away = c.moveTo(spot(0), { dur: 520, ...sig })
      const typing = typeInto(ui.word, HEAD_TO, { cps: 22, ...sig })
      await Promise.all([typing, away])
      await a.wait(220)
      // The edit lands: it is a note now, for your agent.
      a.step(() => setNoted(true))
    }

    if (k === 1) {
      c.kind("point")
      const down = sink(ui.headU, { to: from(HEAD_R), ...sig })
      await a.wait(200)
      a.step(() => { screen.dataset.beat = "1"; setPad(0, { tag: false }) })
      await Promise.all([down, rise(ui.box.unit, { from: from(BOX_R), to: boxTo(), ...sig })])
      a.step(() => c.show())
      // Pointing at the side shows its band on the page.
      await c.moveTo(ui.box.cell, { at: { x: 0.74, y: 0.72 }, dur: 650, ...sig })
      a.step(() => { ui.box.cell.setAttribute("data-hover", ""); ui.band.setAttribute("data-tag", "") })
      await a.wait(420)
      // A still press opens the spacing tokens under the side.
      await c.press(ui.box.cell, sig)
      a.step(() => {
        ui.box.cell.removeAttribute("data-hover")
        ui.box.cell.setAttribute("data-focus", "")
        place(ui.list.unit, listTo())
        ui.list.unit.setAttribute("data-open", "")
      })
      await a.wait(450)
      const picked = ui.list.rows[PICK_INDEX]
      await c.moveTo(picked, { at: { x: 0.28, y: 0.62 }, dur: 600, ...sig })
      a.step(() => picked.setAttribute("data-hover", ""))
      await a.wait(280)
      await c.press(picked, sig)
      // The pick closes the list and binds the side; the page answers.
      a.step(() => {
        ui.list.unit.removeAttribute("data-open")
        ui.box.cell.removeAttribute("data-focus")
        pad = PICKED
        setPad(PICKED)
        setNoted(true)
      })
      await a.wait(240)
      await c.moveTo(spot(1), { dur: 600, ...sig })
      await a.wait(300)
    }

    if (k === 2) {
      c.kind("point")
      const down = sink(ui.box.unit, { to: from(BOX_R), ...sig })
      a.step(() => { wash(screen, 0); setPad(0, { tag: false }) })
      await down
      a.step(() => {
        screen.dataset.beat = "2"
        screen.removeAttribute("data-sub-sel")
        setSubColor(INK_DEFAULT)
      })
      a.step(() => c.show())
      // Select the black subtext first, so the edit targets secondary copy.
      await c.moveTo(from(TAGLINE), { at: { x: 0.56, y: 0.52 }, dur: 620, ...sig })
      await c.press(null, sig)
      a.step(() => screen.setAttribute("data-sub-sel", ""))
      await a.wait(220)
      // The Fill well, on the capture's own inspector.
      await c.moveTo(from(WELL), { at: { x: 0.6, y: 0.6 }, dur: 680, ...sig })
      await c.press(null, sig)
      a.step(() => wash(screen, WASH))
      await rise(ui.pop.unit, { from: from(POP), to: popTo(), ...sig })
      // Drag straight up the neutral gray left edge to soften the subtext live.
      await c.moveTo(ui.pop.area, { at: { x: 0.01, y: 0.99 }, dur: 460, ...sig })
      await c.press(null, sig)
      const pr = popTo()
      const s = pr.w / POP.w
      const n = reduced.matches ? 1 : 22
      for (let i = 1; i <= n; i++) {
        const e = 1 - Math.pow(1 - i / n, 3)
        const sv = { s: e * DRAG_TO.s, v: e * DRAG_TO.v }
        a.step(() => {
          setKnob(sv.s, sv.v)
          setSubColor(`#${hsvHex(0, sv.s, sv.v)}`)
          c.at({ x: pr.x + (12 + sv.s * 240) * s, y: pr.y + (44 + (1 - sv.v) * 120) * s })
        })
        await a.wait(28)
      }
      await a.wait(320)
      // Pick the muted-foreground gray token from the app's own swatches.
      await c.moveTo(ui.pop.token, { at: { x: 0.62, y: 0.66 }, dur: 620, ...sig })
      a.step(() => ui.pop.tip.setAttribute("data-show", ""))
      await a.wait(520)
      await c.press(ui.pop.token, sig)
      a.step(() => {
        setSubColor(TOKEN.hex)
        setNoted(true)
        ui.pop.tip.removeAttribute("data-show")
        ui.pop.unit.setAttribute("data-closing", "")
        ui.pop.unit.style.opacity = "0"
      })
      await a.wait(180)
      a.step(() => ui.pop.unit.removeAttribute("data-closing"))
      // The Fill row now names the muted-foreground token.
      const row = rise(ui.fillU, { from: from(FILL_R), to: fillTo(), ...sig })
      await c.moveTo(spot(2), { dur: 680, ...sig })
      await row
    }

    if (k === 3) {
      c.kind("point")
      const down = sink(ui.fillU, { to: from(FILL_R), ...sig })
      a.step(() => { wash(screen, 0); screen.removeAttribute("data-sub-sel"); setSubColor(INK_DEFAULT); ui.over.removeAttribute("data-measure") })
      await down
      a.step(() => showKeys(["⇧", "R"]))
      await a.wait(420)
      // ⇧R: the rulers come on and the page moves in by 20px.
      a.step(() => {
        ui.keys.querySelectorAll(".sk-keycap").forEach(cap => cap.setAttribute("data-press", ""))
        screen.dataset.beat = "3"
        ui.layers.show("rulers", { ms: 240 })
      })
      await a.wait(140)
      a.step(() => ui.keys.querySelectorAll(".sk-keycap").forEach(cap => cap.removeAttribute("data-press")))
      await a.wait(460)
      // Out of the top ruler, down to Y 240.
      const x = GUIDE.x + 960
      a.step(() => c.show())
      await c.moveTo(from({ x, y: 10, w: 0, h: 0 }), { dur: 700, ...sig })
      await c.press(null, sig)
      a.step(() => { setGuide(RULER); ui.over.setAttribute("data-guide", "") })
      const n = reduced.matches ? 1 : 30
      for (let i = 1; i <= n; i++) {
        const t = i / n
        const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
        const y = RULER + (GUIDE.to - RULER) * e
        a.step(() => { setGuide(y); c.at(from({ x, y, w: 0, h: 0 })) })
        await a.wait(28)
      }
      await a.wait(500)
      // ⌥ over the subtitle: the gap under the selected headline reads 24.
      await c.moveTo(from({ ...ALT_AT, w: 0, h: 0 }), { dur: 750, ...sig })
      a.step(() => showKeys(["⌥"]))
      await a.wait(300)
      a.step(() => {
        ui.keys.querySelector(".sk-keycap")?.setAttribute("data-press", "")
        ui.over.setAttribute("data-measure", "")
      })
      await a.wait(900)
    }
  }

  // ---------- the visitor's side: a slider over the drawn cell ----------
  //
  // The scene is inert (js/stages.js), so the control sits beside it, over
  // the cell's painted box, and drives the same state the act set.

  function makeControl() {
    const host = root.parentElement
    if (!host) return null
    const node = h("div", "pad-ctl")
    node.setAttribute("role", "slider")
    node.setAttribute("aria-label", "Bottom padding")
    node.setAttribute("aria-valuemin", "8")
    node.setAttribute("aria-valuemax", "32")
    node.hidden = true
    node.tabIndex = -1
    host.append(node)

    const near = v => SCRUB.reduce((a, b) => (Math.abs(b.px - v) < Math.abs(a.px - v) ? b : a)).px
    const set = v => {
      v = near(Math.max(8, Math.min(32, v)))
      if (v === pad) return
      pad = v
      setPad(v)
    }
    const index = () => SCRUB.findIndex(s => s.px === near(pad))

    node.addEventListener("keydown", e => {
      const d = { ArrowRight: 1, ArrowUp: 1, PageUp: 1, ArrowLeft: -1, ArrowDown: -1, PageDown: -1 }[e.key]
      if (d) set(SCRUB[Math.max(0, Math.min(SCRUB.length - 1, index() + d))].px)
      else if (e.key === "Home") set(SCRUB[0].px)
      else if (e.key === "End") set(SCRUB[SCRUB.length - 1].px)
      else return
      e.preventDefault()
      stage.cursor.hide()
    })
    // A sideways scrub, as the product's cells scrub: 4px of drag per pixel
    // of padding, snapped to the nearest spacing token.
    let drag = null
    node.addEventListener("pointerdown", e => {
      if (e.button !== 0) return
      drag = { x: e.clientX, from: pad, id: e.pointerId }
      node.setPointerCapture(e.pointerId)
      node.setAttribute("data-drag", "")
      stage.cursor.hide()
    })
    node.addEventListener("pointermove", e => {
      if (drag && e.pointerId === drag.id) set(drag.from + (e.clientX - drag.x) / 4)
    })
    const end = e => {
      if (!drag || e.pointerId !== drag.id) return
      drag = null
      node.removeAttribute("data-drag")
    }
    for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) node.addEventListener(type, end)
    // Pointing at the side lights it, as on the product's box.
    node.addEventListener("pointerenter", () => ui.box.cell.setAttribute("data-hover", ""))
    node.addEventListener("pointerleave", () => ui.box.cell.removeAttribute("data-hover"))
    node.addEventListener("focus", () => ui.box.cell.setAttribute("data-focus", ""))
    node.addEventListener("blur", () => ui.box.cell.removeAttribute("data-focus"))
    return node
  }

  // On only while beat 1 rests, over the cell's painted box.
  function syncControl() {
    if (!control) return
    const on = beat === 1
    control.hidden = !on
    control.tabIndex = on ? 0 : -1
    if (!on) return
    setPad(pad)
    requestAnimationFrame(() => {
      const host = control.parentElement
      if (!host || beat !== 1) return
      const a = ui.box.cell.getBoundingClientRect()
      const b = host.getBoundingClientRect()
      // At least 28 by 28, centered on the cell: the drawn cell is smaller.
      const w = Math.max(a.width, 28), hgt = Math.max(a.height, 28)
      Object.assign(control.style, { left: px(a.left - b.left - (w - a.width) / 2), top: px(a.top - b.top - (hgt - a.height) / 2), width: px(w), height: px(hgt) })
    })
  }

  control = makeControl()
  const run = director(stage, { render, rest, act, beats: meta.beats })
  const refit = new ResizeObserver(() => { fitCap(); syncControl() })
  refit.observe(root)
  return {
    get beat() { return run.beat },
    play: run.play,
    pause: run.pause,
    // Leaving beat 1 takes the control away at once; it comes back with the rest.
    set(k, opts) {
      if (control && k !== 1) { control.hidden = true; control.tabIndex = -1 }
      return run.set(k, opts)
    },
    destroy() {
      refit.disconnect()
      control?.remove()
      run.destroy()
    },
  }
}
