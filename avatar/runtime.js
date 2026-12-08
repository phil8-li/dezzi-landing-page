/**
 * The avatar kit's runtime: grows each host and drives it. index.js loads this
 * (with draw.js and generator.js) the first time a page has an avatar host, and
 * re-exports its calls; README.md is the manual.
 *
 * A host is grown when it comes within a screen of the viewport, one per task.
 * Off screen it does no work: no timers, no frames, and the kit's one pointer
 * listener is attached only while an avatar is on screen.
 */
import { MOODS, formOf, geometry, drawing, paws, mark, cursor, tones, css, eyeLow } from "./draw.js"

// Where the target's top edge crosses the avatar's box (from its top, in its
// size) for the hugs that put the body behind the target. The body is cut at
// that line, so it reads as behind whatever stacking the page has. A peek's
// ledge is the least of these: it sinks per mood until both eyes clear it.
const LEDGE = { hold: 0.76, peek: 0.66, behind: 0.82 }
// How far (in the avatar's size) the lowest eye stays above an edge that cuts the body.
const CLEAR = 0.03
// A blink closes the top lid onto a bottom lid raised at least this far (README, What the pointer does: Blinks).
const BLINK_LB = 0.35
// calm's slow blink eases in and out over each 250ms half, so it reads as slow (the app's lid curve is front-loaded).
const SLOW_LID = "cubic-bezier(.45,0,.55,1)"
// Where in a close the lids are nine tenths shut: 0.37 of the time on the app's curve
// (.32,.72,0,1), 0.78 on SLOW_LID. A blink's shut frame starts there (blink(), winkShut()).
const LAND_APP = 0.4
const LAND_EVEN = 0.8
// The mirror on SLOW_LID: the lids are still less than a tenth open at 0.2 of an even open, so
// the shut frame stays until then. The app's curve is past that within a frame; there the
// stroke holds for the open's first frame in CSS (draw.js, av-blink).
const LIFT_EVEN = 0.2
// The rise's floor is the highest any mood needs, so a mood change never moves the body.
const riseFloors = new Map()
function riseFloor(form, size, g) {
  const key = form + ":" + size
  if (!riseFloors.has(key)) {
    const low = Math.max(...Object.keys(MOODS).filter((m) => formOf(m) === form).map((m) => eyeLow(form, size, m, g.feet)))
    riseFloors.set(key, Math.min(1, (low + CLEAR - g.body.y0) / (g.body.y1 - g.body.y0)))
  }
  return riseFloors.get(key)
}
const HUGS = ["hold", "peek", "behind", "perch", "tag", "inside", "rise"]
// Moods whose eyes keep to their own business when a pointer comes near: think is busy (its move
// flicks to you), sleep and happy have their eyes shut.
const NO_FOLLOW = new Set(["think", "sleep", "happy"])
// Moods whose still lean follows a per-placement look to the other side.
const MIRRORS = new Set(["aim", "glance", "note"])
const EASE_OUT = "cubic-bezier(.23,1,.32,1)"
const SPRING = "cubic-bezier(.34,1.2,.64,1)"
const IN_OUT = "cubic-bezier(.77,0,.175,1)"
// Per-keyframe curves on a linear run: the hop peaks at 35%, lands at 70%; the shake grows by 12%.
const HOP = (k = 1) => [{ transform: "none", easing: EASE_OUT }, { offset: 0.35, transform: `translateY(${-7 * k}%) scale(${1 - 0.03 * k},${1 + 0.05 * k})`, easing: "cubic-bezier(.55,0,1,.45)" }, { offset: 0.7, transform: `scale(${1 + 0.04 * k},${1 - 0.05 * k})`, easing: SPRING }, { transform: "none" }]
const SHAKE = [{ transform: "none", easing: EASE_OUT }, { offset: 0.12, transform: "scale(1.06)", easing: "ease-in-out" }, { offset: 0.4, transform: "translateX(-3%)", easing: "ease-in-out" }, { offset: 0.7, transform: "translateX(3%)", easing: EASE_OUT }, { transform: "none" }]
const SQUASH = [{ transform: "none" }, { offset: 0.4, transform: "scale(1.04,.96)" }, { transform: "none" }]

const coatBoxes = new Map() // form:size -> the strands' box in fractions of the drawing
const handles = new Map() // name -> handle
const known = new WeakSet()
const visible = new Set()
const waiting = new Map() // name -> [resolve]
const mm = (q) => (typeof matchMedia === "function" ? matchMedia(q) : { matches: false, addEventListener() {} })
const reducedQuery = mm("(prefers-reduced-motion: reduce)")
const smallQuery = mm("(max-width: 699px)")
let styled = false
let playing = null // the one move running on the page
let follower = null // the one avatar following the pointer
let pointer = null
let frame = 0

/* ---------- The calls the page has ---------- */

/** Upgrade every [data-avatar] host under `root` as it comes near the viewport. Safe to call again. */
export function initAvatars(root = document) {
  if (typeof document === "undefined") return root
  if (!styled) {
    styled = true
    const style = document.createElement("style")
    style.dataset.avatarKit = ""
    style.textContent = css()
    document.head.append(style)
    reducedQuery.addEventListener("change", () => {
      for (const h of handles.values()) h.motionChanged()
      listen()
    })
    smallQuery.addEventListener("change", () => {
      for (const h of handles.values()) if (h.el.dataset.sizeSm || h.el.dataset.atSm || h.el.dataset.showSm) h.rebuild()
    })
  }
  const hosts = root.matches?.("[data-avatar]") ? [root] : [...root.querySelectorAll("[data-avatar]")]
  for (const el of hosts) {
    if (known.has(el)) continue
    known.add(el)
    if (nearObserver) nearObserver.observe(el)
    else createHandle(el)
  }
  return root
}

/** Paint every avatar under `target` in an accent (a product accent's hex or id, or a page role's hex): custom properties only, no coat is redrawn. */
export function applyAccent(hex, target = document.documentElement) {
  for (const [name, value] of tones(hex)) target.style.setProperty(name, value)
  return target
}

/** The handle of the mounted avatar named `name`, or null. */
export function avatar(name) {
  return handles.get(name) ?? null
}

/** The product's avatar cursor for a built demo: SVG markup, 32px, painted with the tone properties. */
export function cursorMarkup(form = "point") {
  return cursor(form === "talk" ? "talk" : "point")
}

/** The handle, once the avatar named `name` is mounted. */
export function ready(name) {
  const h = handles.get(name)
  if (h) return Promise.resolve(h)
  return new Promise((resolve) => waiting.set(name, [...(waiting.get(name) ?? []), resolve]))
}

/* ---------- Growing: one host per task, when it comes within a screen ---------- */

const queue = []
let pumping = false
const IO = typeof IntersectionObserver === "function"
const nearObserver = IO
  ? new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue
        nearObserver.unobserve(target)
        queue.push(target)
      }
      pump()
    }, { rootMargin: "100% 0px 100% 0px" })
  : null

// A big coat (the hero, the Mac, the giant) is grown in a task of its own and goes into the
// page in the next, so no task holds both the coat's generation and its parsing.
const warmed = new WeakSet()
function pump() {
  if (pumping || !queue.length) return
  pumping = true
  setTimeout(() => {
    pumping = false
    const el = queue[0]
    const size = Math.round(parseFloat((smallQuery.matches && el?.dataset.sizeSm) || el?.dataset.size) || 96)
    if (el?.isConnected && size > 200 && !warmed.has(el)) {
      warmed.add(el)
      const mood = MOODS[el.dataset.mood] ? el.dataset.mood : "idle"
      drawing(formOf(mood, el.dataset.form), size, mood)
    } else {
      queue.shift()
      if (el?.isConnected) createHandle(el)
    }
    pump()
  }, 0)
}

const seenObserver = IO
  ? new IntersectionObserver((entries) => {
      for (const entry of entries) entry.target.__av?.seen(entry)
      listen()
      listenResize()
    }, { threshold: [0, 0.5] })
  : null

// One resize listener while an avatar is on screen: hosts whose place reads the layout
// (a tag near the screen's side, a back hug near a rounded corner) are placed again.
let resizing = false
let resizeFrame = 0
function listenResize() {
  const want = visible.size > 0
  if (want === resizing) return
  resizing = want
  ;(want ? addEventListener : removeEventListener)("resize", onResize, { passive: true })
}
function onResize() {
  if (!resizeFrame)
    resizeFrame = requestAnimationFrame(() => {
      resizeFrame = 0
      for (const h of visible) h.relayout()
    })
}

/* ---------- One avatar ---------- */

function createHandle(el) {
  const name = el.dataset.avatar
  const num = (key, fallback) => {
    const sm = smallQuery.matches ? el.dataset[key + "Sm"] : undefined
    const v = parseFloat(sm ?? el.dataset[key])
    return Number.isFinite(v) ? v : fallback
  }
  const h = { el, name, mood: MOODS[el.dataset.mood] ? el.dataset.mood : "idle", restLook: null, ptrLook: null, moveLook: null, working: el.hasAttribute("data-working"), entered: false, armed: true, loops: [] }
  el.__av = h
  let parts = {}
  let target = null
  let g, s, hug, ledge, anchor, vis
  let showFrac = 1
  let slope = 0
  let placed = null
  let pre = false

  const reduced = () => reducedQuery.matches || el.dataset.motion === "off"
  const anim = (node, frames, options) => (node && !reduced() ? node.animate(frames, options) : null)

  function read() {
    h.form = formOf(h.mood, el.dataset.form)
    s = Math.round(num("size", 96))
    hug = HUGS.includes(el.dataset.hug) ? el.dataset.hug : null
    g = geometry(h.form)
    ledge = hug === "peek" ? peekLedge(h.mood) : LEDGE[hug] ?? null
    showFrac = num("show", hug === "rise" ? 0.63 : 1)
    const look = (el.dataset.look || "").split(",").map(Number)
    if (look.length === 2 && look.every(Number.isFinite)) h.restLook = { x: look[0], y: look[1] }
    target = el.parentElement?.closest("[data-hug-target]") ?? null
    h.size = s
    h.hug = hug
    anchor = anchorPoint()
    // The body's visible height in a back hug (ledge to its top), or its whole height rising.
    vis = ledge != null ? (ledge - g.body.y0) * s : (g.body.y1 - g.body.y0) * s
  }

  // A peek shows only the tip and the eyes: its ledge sinks below 0.66 just as far as
  // this mood's lowest eye needs (its eye scale and still pose counted), plus CLEAR.
  function peekLedge(mood) {
    let L = LEDGE.peek
    for (let i = 0; i < 3; i++) L = Math.max(LEDGE.peek, eyeLow(h.form, s, mood, { x: 0.5, y: L }) + CLEAR)
    return Math.round(L * 1000) / 1000
  }
  // A rise's share of the body above the edge, from the lane's value: its rest (data-show)
  // never cuts an eye. Below the floor, the rest is raised to it and lower values scale with
  // it, so a scroll-linked rise to the rest still rises and lands with both eyes in view.
  function riseShow(f) {
    const rest = num("show", 0.63)
    const top = Math.max(rest, riseFloor(h.form, s, g))
    if (top <= rest || rest <= 0 || rest >= 1) return f
    return f <= rest ? (f * top) / rest : top + ((f - rest) * (1 - top)) / (1 - rest)
  }

  // The point a hug pins to its target, in px of the avatar's box.
  function anchorPoint() {
    const corner = el.dataset.corner || ""
    if (ledge != null) return { x: 0.5 * s, y: ledge * s }
    if (hug === "perch") return { x: corner ? (corner.includes("r") ? (g.body.x1 - 0.06) * s : (g.body.x0 + 0.06) * s) : 0.5 * s, y: (g.body.y1 - 0.18) * s }
    if (hug === "tag") {
      const d = (num("out", 0.32) * s) / 2
      return { x: 0.5 * s + (corner.includes("r") ? -d : d), y: 0.5 * s + (corner.includes("b") ? -d : d) }
    }
    if (hug === "rise") return { x: 0.5 * s, y: g.body.y0 * s }
    return { x: 0.5 * s, y: 0.5 * s }
  }

  // Where the host sits in its target, as CSS that holds when the target resizes.
  function position() {
    const st = el.style
    st.width = st.height = s + "px"
    if (!hug) return
    if (placed) {
      st.left = st.top = "0px"
      // Whole device pixels: a host placed by a scene draws exactly like one placed by CSS (the hero to edit hand-off).
      const px = (v) => Math.round(v * devicePixelRatio) / devicePixelRatio
      const cb = hug === "tag" ? el.offsetParent : null
      const dx = cb ? tagInset(cb.getBoundingClientRect().left + cb.clientLeft + placed.x - anchor.x) : 0
      st.transform = `translate(${px(placed.x - anchor.x + dx)}px,${px(placed.y - anchor.y)}px)`
      return
    }
    st.transform = ""
    const corner = el.dataset.corner || ""
    if (hug === "inside") return Object.assign(st, { left: `calc(100% - ${24 + s}px)`, top: "34px" })
    if ((hug === "perch" || hug === "tag") && corner) {
      const right = corner.includes("r")
      const dx = hug === "tag" && target ? tagInset(target.getBoundingClientRect()[right ? "right" : "left"] + (right ? -target.clientLeft : target.clientLeft) - anchor.x) : 0
      st.left = right ? `calc(100% - ${anchor.x - dx}px)` : `${dx - anchor.x}px`
      st.top = corner.includes("b") ? `calc(100% - ${anchor.y}px)` : `${-anchor.y}px`
      return
    }
    // A hold is left where data-at says: the hero walks to the edit host's data-at and swaps
    // there (js/top.js), so moving the edit host would make the hand-off jump.
    const at = (hug === "peek" || hug === "behind") && target ? clampAt(num("at", 0.5)) : num("at", 0.5)
    st.left = `calc(${at * 100}% - ${anchor.x}px)`
    st.top = hug === "rise" ? `calc(100% - ${anchor.y}px)` : `${-anchor.y}px`
  }
  // Positions that read the page's layout (a tag near the screen's side, a back hug near its
  // target's rounded corner) are placed again when the window resizes, while on screen.
  h.relayout = () => !placed && (hug === "tag" || ((hug === "peek" || hug === "behind") && target)) && position()

  // A tag keeps its coat 8px inside the viewport: where the room beside its unit is less than
  // its overhang, it slides along the unit's edge toward the unit (px, toward the unit). It
  // keeps its height, so it covers no more of the unit's padding than it did.
  function tagInset(boxLeft) {
    const c = coatBox()
    if (!Number.isFinite(c.w)) return 0
    const right = (el.dataset.corner || "").includes("r")
    const vw = document.documentElement.clientWidth
    const need = right ? boxLeft + (c.x + c.w) * s - (vw - 8) : 8 - (boxLeft + c.x * s)
    return Math.max(0, need) * (right ? -1 : 1)
  }
  // A peek's or a behind's coat stays inside its target's top edge by the target's corner
  // radius: the cut line at the ledge never hangs in the air beside a rounded corner.
  function clampAt(at) {
    const c = coatBox()
    const W = target.clientWidth
    if (!Number.isFinite(c.w) || !W) return at
    const cs = getComputedStyle(target)
    const r = Math.max(parseFloat(cs.borderTopLeftRadius) || 0, parseFloat(cs.borderTopRightRadius) || 0)
    const lo = (r - c.x * s + anchor.x) / W
    const hi = (W - r - (c.x + c.w) * s + anchor.x) / W
    return lo > hi ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, at))
  }

  function build() {
    read()
    const mood = h.mood
    const pivot = ledge != null ? anchor : { x: g.feet.x * s, y: g.feet.y * s }
    const o = `transform-origin:${pivot.x}px ${pivot.y}px`
    const marks = ["sparks", "zz", "shock"].filter((k) => k === "sparks" || MOODS[mood].mark === k)
    const inner =
      `<span class="av-body"><span class="av-lean" style="${o}"><span class="av-pose" style="${o}"><span class="av-move" style="${o}">` +
      drawing(h.form, s, mood) + marks.map((k) => mark(k, h.form, s)).join("") +
      `</span></span></span></span>`
    let back = inner
    if (ledge != null) {
      // The window: everything above the ledge line, turned with the edge's slope. A quarter
      // of the size on each side covers the lean, the poses, the marks and the moves; a wider
      // box (it was 3s) ran past a phone's edge and scrolled the page sideways (mac, contribute).
      const H = (ledge + 0.9) * s
      const side = 0.25 * s
      back = `<span class="av-win" style="left:${-side}px;top:${ledge * s - H}px;width:${s + 2 * side}px;height:${H}px;transform-origin:50% 100%">` +
        `<span class="av-cnt" style="left:${side}px;top:${H - ledge * s}px;width:${s}px;height:${s}px;transform-origin:${anchor.x}px ${anchor.y}px">${inner}</span></span>`
    }
    const front = hug === "hold" ? `<span class="av-layer av-front"><span class="av-paws" style="transform-origin:${anchor.x}px ${anchor.y}px">${paws(h.form, s, ledge)}</span></span>` : ""
    return `<span class="av-layer av-back">${back}</span>${front}`
  }

  function attach(markup) {
    el.classList.remove("av-hug", "av-inline")
    el.classList.add(hug ? "av-hug" : "av-inline")
    el.classList.toggle("av-rm", el.dataset.motion === "off")
    if (hug && target && getComputedStyle(target).position === "static") target.style.position = "relative"
    el.innerHTML = markup
    const q = (sel) => el.querySelector(sel)
    parts = {
      svg: q(".av-svg"), body: q(".av-body"), lean: q(".av-lean"), pose: q(".av-pose"), move: q(".av-move"), win: q(".av-win"), cnt: q(".av-cnt"),
      paws: q(".av-paws"), back: q(".av-back"), front: q(".av-front"), hit: q(".av-svg .de-av-body>path"), pupils: [...el.querySelectorAll(".de-av-pupil")],
    }
    // A squash pivots on the paws in a hold and on the feet elsewhere: in the drawing's own units.
    if (ledge != null) {
      const vb = parts.svg.viewBox.baseVal
      q(".av-svg .de-av-body").style.transformOrigin = `${vb.x + (anchor.x / s) * vb.width}px ${vb.y + (anchor.y / s) * vb.height}px`
    }
    position()
    applySlope()
    applyShow()
    face(h.mood)
    applyPose(h.mood)
    applyLook()
    h.coatBox = null
    parts.hit?.addEventListener("pointerenter", onEnter)
    parts.hit?.addEventListener("pointerleave", onLeave)
    parts.hit?.addEventListener("pointerdown", onDown)
    if (pre) hide()
  }

  // The coat's drawn box in fractions of the drawing: the strands only (the body's direct
  // paths), never the eyes' lid rects, which reach far past the fur. One per form and size.
  function coatBox() {
    const key = h.form + ":" + s
    if (coatBoxes.has(key)) return coatBoxes.get(key)
    let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity]
    for (const path of parts.svg.querySelectorAll(".de-av-body>path")) {
      const b = path.getBBox()
      if (!b.width && !b.height) continue
      ;[x0, y0, x1, y1] = [Math.min(x0, b.x), Math.min(y0, b.y), Math.max(x1, b.x + b.width), Math.max(y1, b.y + b.height)]
    }
    const vb = parts.svg.viewBox.baseVal
    const box = { x: (x0 - vb.x) / vb.width, y: (y0 - vb.y) / vb.height, w: (x1 - x0) / vb.width, h: (y1 - y0) / vb.height }
    if (Number.isFinite(box.w)) coatBoxes.set(key, box)
    return box
  }

  /* --- what shows --- */

  function face(emotion, faceAttr = emotion) {
    if (parts.svg) parts.svg.dataset.emotion = emotion
    el.dataset.face = faceAttr
  }
  let posed = null // the mood whose still pose shows (a play() or a press shows another for a moment)
  function applyPose(mood) {
    posed = mood
    if (!parts.pose) return
    const body = MOODS[mood]?.body || ""
    const pose = mirrored(mood) ? body.replace(/rotate\((-?[\d.]+)deg\)/, (_, d) => `rotate(${-d}deg)`) : body
    if (parts.pose.style.transform !== pose) parts.pose.style.transform = pose
  }
  // The still lean goes toward the look (direction, Moods): when a rest gaze (data-look,
  // gaze(), look()) or a tag on a right corner puts aim's, glance's or note's look on the
  // other side, the lean mirrors with it. A lean away from the look reads as over the shoulder.
  const tagRight = () => hug === "tag" && (el.dataset.corner || "").includes("r")
  function ownLook(mood) {
    const own = MOODS[mood]?.pose.look
    return own && MIRRORS.has(mood) ? own : null
  }
  function mirrored(mood) {
    const own = ownLook(mood)
    if (!own) return false
    const x = h.restLook ? h.restLook.x : tagRight() ? -own.x : own.x
    return Math.abs(x) >= 0.2 && Math.sign(x) !== Math.sign(own.x)
  }
  // The rest gaze: the lane's, else a right-corner tag's mirrored look, else the mood's own (CSS).
  function restGaze() {
    if (h.restLook) return h.restLook
    const own = ownLook(h.mood)
    return own && tagRight() ? { x: -own.x, y: own.y } : null
  }
  // The rig values a move overrides for a moment: custom properties on the drawing.
  function rig(props) {
    const st = parts.svg?.style
    if (!st) return
    for (const k of ["--av-lt", "--av-lb", "--av-sb", "--av-es", "--av-es-ms", "--av-lid-ms", "--av-lid-ease", "--av-eye-ms", "--av-eye-ease"]) if (!props || !(k in props)) st.removeProperty(k)
    if (props) for (const [k, v] of Object.entries(props)) st.setProperty(k, v)
  }
  // The pupils: a move's look, else the pointer's (when following), else the rest gaze, else the mood's own.
  function applyLook(ms, ease) {
    const look = h.moveLook ?? (h.ptrLook && !NO_FOLLOW.has(h.mood) ? h.ptrLook : null) ?? restGaze()
    applyPose(posed ?? h.mood)
    for (const p of parts.pupils ?? []) {
      const st = p.style
      ms ? st.setProperty("--av-eye-ms", ms + "ms") : st.removeProperty("--av-eye-ms")
      ease ? st.setProperty("--av-eye-ease", ease) : st.removeProperty("--av-eye-ease")
      if (look) {
        st.setProperty("--av-lx", look.x.toFixed(2))
        st.setProperty("--av-ly", look.y.toFixed(2))
      } else {
        st.removeProperty("--av-lx")
        st.removeProperty("--av-ly")
      }
    }
  }
  function applyShow() {
    if (!parts.body || pre) return
    const y = hug === "rise" ? -riseShow(showFrac) * vis : ledge != null ? (1 - showFrac) * vis : 0
    parts.body.style.transform = y ? `translate3d(0,${y.toFixed(1)}px,0)` : ""
    // The paws land only once the body is up.
    if (parts.paws) parts.paws.style.opacity = showFrac >= 0.98 ? "" : "0"
  }
  function applySlope() {
    if (parts.win) parts.win.style.transform = slope ? `rotate(${slope}deg)` : ""
    if (parts.cnt) parts.cnt.style.transform = slope ? `rotate(${-slope}deg)` : ""
    if (parts.paws) parts.paws.style.transform = slope ? `rotate(${slope}deg)` : ""
  }
  // Before its entrance a host is hidden, so it never shows at rest and then jumps.
  function hide() {
    if (ledge != null) parts.body.style.transform = `translate3d(0,${vis}px,0)`
    else parts.back.style.opacity = "0"
    if (parts.paws) parts.paws.style.opacity = "0"
  }
  // Look values for a viewport point, in the face's own frame (the eye line leans with the form).
  function lookAt(x, y, saturate = 0.9) {
    const r = el.getBoundingClientRect()
    const dx = x - (r.left + g.eyes.x * r.width)
    const dy = y - (r.top + g.eyes.y * r.height)
    const d = Math.hypot(dx, dy) || 1
    const far = Math.min(1, d / (r.width * saturate))
    const t = (-g.angle * Math.PI) / 180
    return { x: ((dx * Math.cos(t) - dy * Math.sin(t)) / d) * far, y: ((dx * Math.sin(t) + dy * Math.cos(t)) / d) * far, dx, w: r.width }
  }

  /* --- loops: think while a run works; sleep breathes twice when it arrives --- */

  function stopLoops() {
    for (const a of h.loops) a.cancel()
    h.loops = []
  }
  function loops(arrived = false) {
    const live = visible.has(h) && !reduced() && !el.hasAttribute("data-still")
    if (h.mood === "think" && h.working) {
      if (!h.loops.length && live) {
        const turn = Array.from({ length: 9 }, (_, i) => ({ translate: `${(Math.sin((i * Math.PI) / 4) * 6).toFixed(1)}px ${(-Math.cos((i * Math.PI) / 4) * 9).toFixed(1)}px` }))
        h.loops = parts.pupils.map((p) => p.animate(turn, { duration: 1400, iterations: Infinity }))
      } else for (const a of h.loops) live ? a.play() : a.pause()
      return
    }
    if (h.mood === "sleep" && !arrived) {
      if (!live) stopLoops()
      return
    }
    stopLoops()
    if (arrived && h.mood === "sleep" && live) {
      const a = anim(parts.move, [{ transform: "none" }, { transform: "scale(1.025,.975)" }, { transform: "none" }], { duration: 4000, iterations: 2, easing: "ease-in-out" })
      if (a) h.loops = [a]
    }
  }

  /* --- moves: one at a time on the whole page --- */

  function startMove(fn, kind = "move") {
    if (playing) playing.end()
    const timers = []
    const anims = []
    const ends = []
    const run = {
      h,
      at: (ms, f) => timers.push(setTimeout(f, ms)),
      anim: (node, frames, options) => {
        const a = anim(node, frames, options)
        if (a) anims.push(a)
      },
      onEnd: (f) => ends.push(f),
      // Ends at its last frame: a new move elsewhere, the avatar leaving the screen, or its own clock.
      end() {
        if (run.done) return
        run.done = true
        timers.forEach(clearTimeout)
        // A body move cut short eases home in 120ms rather than jumping to its last frame.
        for (const a of anims) {
          const node = a.effect?.target
          if (a.playState !== "running" || !node) continue
          const from = getComputedStyle(node).transform
          a.cancel()
          if (from && from !== "none") node.animate([{ transform: from }, { transform: "none" }], { duration: 120, easing: "ease-out" })
        }
        for (const f of ends) f()
        if (playing === run) playing = null
      },
    }
    playing = run
    fn(run)
    el.dispatchEvent(new CustomEvent("avatar:" + kind, { bubbles: true, detail: { name, mood: h.mood } }))
    return run
  }
  const finish = (run, ms) => run.at(ms, () => run.end())
  // A blink: close, a shut frame, open. The top lid closes onto a bottom lid raised to at least
  // BLINK_LB (calm's already sits near it), so the lid's dark band travels down and lands as a
  // closed line where the lids meet, never as a sliver at the foot of an empty socket.
  // When the lids land the eye is the press's shut frame (av-shut): the white, the pupil and the
  // band leave at once and the flat stroke shows on the meeting line. Opening, they are back at
  // once, as the lids lift. 180ms by default: close 70, shut 30, open 80.
  // `land`: the share of the close at which the lids are nine tenths of the way (LAND_APP on the
  // app's front-loaded curve, LAND_EVEN on an even one). From there the stroke covers what is
  // left of the gap; waiting for the end of the close showed a thin line, then a sliver, then the
  // stroke. `lift` is the same on the way out (LIFT_EVEN): calm's even open otherwise shows the
  // bare seam for three frames before the white.
  function blink(run, at, { close = 70, shut = 30, open = 80, ease, land = LAND_APP, lift = 0 } = {}) {
    const lb = Math.max(MOODS[h.mood]?.pose.lidBottom ?? 0, BLINK_LB)
    const curve = ease ? { "--av-lid-ease": ease } : {}
    // --av-sb holds the meeting line for the stroke while the lids already head back to the mood's.
    const sb = { "--av-sb": String(lb) }
    run.at(at, () => (rig({ "--av-lt": String(1 - lb), "--av-lb": String(lb), "--av-lid-ms": close + "ms", ...curve, ...sb }), parts.svg?.classList.add("av-blink")))
    run.at(at + Math.round(close * land), () => parts.svg?.classList.add("av-shut"))
    const unshut = () => (parts.svg?.classList.remove("av-shut"), parts.svg?.style.removeProperty("--av-sb"))
    // With no lift the shut frame ends in the same step the lids start back, so the stroke's CSS hold
    // and the lids' move begin on one frame.
    run.at(at + close + shut, () => (rig({ "--av-lid-ms": open + "ms", ...curve, ...sb }), lift ? 0 : unshut()))
    if (lift) run.at(at + close + shut + Math.round(open * lift), unshut)
    run.at(at + close + shut + open, () => parts.svg?.classList.remove("av-blink"))
    run.onEnd(() => parts.svg?.classList.remove("av-blink", "av-shut"))
  }
  // The wink's right eye, shut by the blink's rule: its lid closes onto a raised bottom lid
  // (70ms), and when they meet the wink face swaps in whole (av-wink: the arc appears and the
  // white, the pupil and the band leave at once, with no lid travel left to show).
  const winkEye = () => parts.svg?.querySelector(".de-av-e--r")
  function winkLids(on) {
    const st = winkEye()?.style
    if (!st) return
    if (on) st.setProperty("--av-lt", String(1 - BLINK_LB)), st.setProperty("--av-lb", String(BLINK_LB))
    else st.removeProperty("--av-lt"), st.removeProperty("--av-lb")
  }
  // A transition starts from the last style computed: read it, so a snap and the move after it are two steps.
  const flushLids = () => winkEye() && getComputedStyle(winkEye().querySelector(".de-av-lid")).transform
  function winkShut(at, t0) {
    parts.svg?.classList.add("av-wink")
    at(t0, () => (winkLids(true), rig({ "--av-lid-ms": "70ms" })))
    at(t0 + Math.round(70 * LAND_APP), () => (rig({ "--av-lid-ms": "0ms" }), face(h.mood === "wink" ? "wink" : h.mood), winkLids(false)))
  }
  function winkDone() {
    winkLids(false)
    parts.svg?.classList.remove("av-wink")
  }
  // set("wink") (start's copy moment): the right eye shuts by the same rule, on its own timers.
  let winkTimers = []
  function winkIn() {
    winkOff()
    face("wink0", "wink")
    winkShut((ms, f) => winkTimers.push(setTimeout(f, ms)), 0)
    winkTimers.push(setTimeout(() => (rig(null), winkDone()), 110))
  }
  function winkOff() {
    if (!winkTimers.length) return
    winkTimers.forEach(clearTimeout)
    winkTimers = []
    rig(null)
    winkDone()
  }
  const towardPointer = () => h.ptrLook ?? { x: 0, y: 0.05 }
  function eyesTo(look, ms, ease) {
    h.moveLook = look
    applyLook(ms, ease)
  }

  // Each mood's move when pointed at or tapped (direction, Pointer vocabulary). Each is 600ms or less.
  const MOVES = {
    idle: (r) => (blink(r, 0), finish(r, 280)),
    greet: (r) => (blink(r, 0), blink(r, 300), finish(r, 560)),
    aim: (r) => {
      rig({ "--av-lt": ".45", "--av-lb": ".32", "--av-lid-ms": "150ms" })
      eyesTo(towardPointer(), 150)
      r.at(550, () => (rig({ "--av-lid-ms": "250ms" }), eyesTo(null, 250, EASE_OUT)))
      finish(r, 820)
    },
    // One slow blink: closes over 250ms, a shut frame, opens over 250ms, on an even curve.
    calm: (r) => (blink(r, 0, { close: 250, shut: 40, open: 250, ease: SLOW_LID, land: LAND_EVEN, lift: LIFT_EVEN }), finish(r, 580)),
    // It notices you: the eyes swing to the pointer and open wide (the lower lids drop, the eyes
    // grow to 1.12) in 150ms, hold 200ms, and settle back in 250ms. Its top lid is already open.
    glance: (r) => {
      parts.svg?.setAttribute("data-wide", "")
      rig({ "--av-lb": "0", "--av-es": "1.12", "--av-lid-ms": "150ms", "--av-es-ms": "150ms" })
      eyesTo(towardPointer(), 150)
      r.at(350, () => (rig({ "--av-lid-ms": "250ms", "--av-es-ms": "250ms" }), eyesTo(null, 250, EASE_OUT), parts.svg?.removeAttribute("data-wide")))
      r.onEnd(() => parts.svg?.removeAttribute("data-wide"))
      finish(r, 620)
    },
    note: (r) => {
      face("happy", "smile")
      r.anim(parts.move, HOP(0.43), { duration: 450, easing: "linear" })
      r.at(450, () => face(h.mood))
      finish(r, 600)
    },
    think: (r) => {
      for (const a of h.loops) a.pause()
      eyesTo(towardPointer(), 150)
      r.at(150, () => eyesTo(null, 150))
      r.onEnd(() => loops())
      finish(r, 300)
    },
    happy: (r) => (r.anim(parts.move, HOP(), { duration: 600, easing: "linear" }), finish(r, 600)),
    // The right eye opens from its wink and winks again (300ms). It opens from the lids' meeting
    // line, and shuts by the blink's rule (winkShut): no grey arc over the white, no empty socket.
    wink: (r) => {
      winkLids(true)
      rig({ "--av-lid-ms": "0ms" })
      face("wink0", "wink")
      flushLids()
      winkLids(false)
      rig({ "--av-lid-ms": "100ms" })
      winkShut(r.at, 160)
      r.onEnd(winkDone)
      finish(r, 300)
    },
    sleep: (r) => {
      rig({ "--av-lid-ms": "250ms" })
      face("drowsy", "sleep")
      el.dataset.woke = ""
      // Awake while the pointer stays; onLeave closes the eyes again.
      r.sleepy = true
      r.onEnd(() => (delete el.dataset.woke, face(h.mood), rig(null)))
      if (!h.over) r.at(1200, () => closeEyes(r))
    },
    oops: (r) => (r.anim(parts.move, SHAKE, { duration: 500, easing: "linear" }), finish(r, 500)),
  }
  function closeEyes(r) {
    rig({ "--av-lid-ms": "400ms" })
    face(h.mood, "sleep")
    r.at(150, () => delete el.dataset.woke)
    finish(r, 420)
  }
  function playMove() {
    return startMove((r) => {
      r.onEnd(() => {
        h.moveLook = null
        if (!r.sleepy) rig(null)
        face(h.mood)
        applyLook()
      })
      ;(MOVES[h.mood] ?? MOVES.idle)(r)
    })
  }

  /* --- the pointer on its body --- */

  let overTimer = 0
  let down = null
  function onEnter(e) {
    if (e.pointerType === "touch" || el.hasAttribute("data-pending")) return
    h.over = true
    clearTimeout(overTimer)
    if (!h.armed) return
    overTimer = setTimeout(() => {
      if (!h.over || !h.armed || down) return
      h.armed = false
      playMove()
    }, 50)
  }
  function onLeave(e) {
    if (e.pointerType === "touch") return
    h.over = false
    clearTimeout(overTimer)
    h.armed = true
    if (playing?.h === h && playing.sleepy) {
      const run = playing
      run.at(600, () => run === playing && closeEyes(run))
    }
  }
  function onDown(e) {
    if (e.button !== 0 || el.hasAttribute("data-pending")) return
    down = { x: e.clientX, y: e.clientY, t: performance.now(), type: e.pointerType }
    clearTimeout(overTimer)
    if (e.pointerType !== "touch") {
      if (playing) playing.end()
      if (!el.dataset.press) face("press", h.mood)
      el.dispatchEvent(new CustomEvent("avatar:press", { bubbles: true, detail: { name, mood: h.mood } }))
    }
    addEventListener("pointerup", onUp, { once: true })
    addEventListener("pointercancel", onCancel, { once: true })
  }
  function onCancel() {
    removeEventListener("pointerup", onUp)
    if (down && down.type !== "touch") face(h.mood)
    down = null
  }
  function onUp(e) {
    removeEventListener("pointercancel", onCancel)
    const d = down
    down = null
    if (!d) return
    if (d.type === "touch") {
      // A tap plays the mood's move once. A drag or a long press is a scroll, not a tap.
      if (performance.now() - d.t < 500 && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 10) playMove()
      return
    }
    if (el.dataset.press === "none") return
    if (el.dataset.press === "greet") return void h.greeting()
    release(performance.now() - d.t)
  }
  // Release: spring back, hop with sparks, hold the happy face, back to the mood.
  function release(heldMs) {
    startMove((r) => {
      const rm = reduced()
      const wait = rm ? Math.max(0, 180 - heldMs) : 0
      r.at(wait, () => {
        face("happy")
        if (rm) applyPose("happy")
        r.anim(parts.move, HOP(), { duration: 600, easing: "linear" })
      })
      r.onEnd(() => (face(h.mood), applyPose(h.mood)))
      finish(r, wait + 900)
    }, "release")
  }

  /* --- the handle's calls (README: "Calls") --- */

  Object.assign(h, {
    /** Show a mood until the next call: the eyes change first, the pose follows. */
    set(mood) {
      if (!MOODS[mood]) return h
      if (playing?.h === h) playing.end()
      winkOff()
      const was = h.mood
      h.mood = mood
      if (el.dataset.mood !== mood) el.dataset.mood = mood
      const mk = MOODS[mood].mark
      // A new form, a mark not drawn yet, or a peek whose ledge sinks for this mood's eyes: grown again.
      if (formOf(mood, el.dataset.form) !== h.form || (mk && !el.querySelector(".av-mark--" + mk)) || (hug === "peek" && peekLedge(mood) !== ledge)) {
        h.rebuild()
        // The new coat is in place: sleep's two breaths start now, as on the other path.
        if (was !== mood) loops(true)
        return h
      }
      // Into the wink, the right eye shuts by the blink's rule; with motion off it swaps at once.
      if (mood === "wink" && was !== "wink" && !reduced() && visible.has(h)) winkIn()
      else face(mood)
      applyPose(mood)
      applyLook()
      applyShow()
      if (was !== mood) loops(true)
      return h
    },
    /** Show a mood for a moment with its move (happy hops, oops shakes, greet blinks twice), then go back. */
    play(mood, ms) {
      if (!MOODS[mood]) return h
      startMove((r) => {
        face(mood)
        applyPose(mood)
        if (mood === "happy") r.anim(parts.move, HOP(), { duration: 600, easing: "linear" })
        if (mood === "oops") r.anim(parts.move, SHAKE, { duration: 500, easing: "linear" })
        if (mood === "greet") (blink(r, 300), blink(r, 600))
        r.onEnd(() => (face(h.mood), applyPose(h.mood), rig(null)))
        finish(r, ms ?? { happy: 900, oops: 1600, greet: 1600 }[mood] ?? 600)
      }, "play")
      return h
    },
    /** The mood's own pointer move, now. */
    move() {
      playMove()
      return h
    },
    /** Rest the eyes on a viewport point or an element (null: the mood's own look). The near pointer overrides it; it comes back after. */
    look(x, y) {
      if (x == null) h.restLook = null
      else {
        if (typeof x === "object") {
          const r = x.getBoundingClientRect()
          ;[x, y] = [r.left + r.width / 2, r.top + r.height / 2]
        }
        const l = lookAt(x, y, 0.6)
        h.restLook = { x: l.x, y: l.y }
      }
      applyLook(150)
      return h
    },
    /** Rest the eyes at rig values (-1 to 1 each, the mood table's units; null: the mood's own). */
    gaze(x, y) {
      h.restLook = x == null || !Number.isFinite(x) ? null : { x, y }
      applyLook(150)
      return h
    },
    /** think turns its eyes, one turn per 1.4s, only while this is on. */
    work(on = true) {
      h.working = !!on
      el.toggleAttribute("data-working", h.working)
      loops()
      return h
    },
    /** How much of the body shows over its edge (hold, peek, behind) or above the bottom edge (rise), 0 to 1. One transform: every frame is fine. */
    show(f) {
      if (!Number.isFinite(+f)) return h
      showFrac = Math.max(0, Math.min(1, +f))
      applyShow()
      return h
    },
    /**
     * rise: the least show() that keeps both eyes (in any mood) above the bottom edge, in
     * show()'s own units. A control that sets how much shows starts here. Below its rest
     * (data-show) the kit scales show() so the rest lands on the floor: see README, rise.
     */
    showFloor() {
      if (hug !== "rise") return 0
      const rest = num("show", 0.63)
      return Math.min(rest, riseFloor(h.form, s, g))
    },
    /** Pin the hug's anchor to (x, y), px in the host's containing block, with the edge's slope in degrees. Transforms only. */
    place({ x, y, slope: sl, show: sh } = {}) {
      if (x != null && y != null) placed = { x, y }
      if (sl != null && sl !== slope) {
        slope = sl
        applySlope()
      }
      if (sh != null) h.show(sh)
      position()
      return h
    },
    /** Back to the placement from data-at, data-corner. */
    unplace() {
      placed = null
      position()
      return h
    },
    /** The anchor's place on screen, { x, y, slope }: where a hand-off puts the other host. */
    anchor() {
      const r = el.getBoundingClientRect()
      const k = r.width / s
      return { x: r.left + anchor.x * k, y: r.top + anchor.y * k, slope }
    },
    /** Take another avatar's mood, gaze, lean and slope, so one host can replace the other unseen. */
    sync(other) {
      if (!other) return h
      h.set(other.mood)
      h.restLook = other.restLook
      h.ptrLook = other.ptrLook
      if (follower === other) follower = h
      applyLook()
      if (parts.lean) parts.lean.style.transform = other.el.querySelector(".av-lean")?.style.transform ?? ""
      h.place({ slope: other.slope() })
      return h
    },
    slope: () => slope,
    /** The hug's entrance (direction, Motion: Entrances, by hug), once. Resolves when it has landed. */
    enter() {
      h.entered = true
      const was = pre
      pre = false
      el.removeAttribute("data-pending")
      if (parts.back) parts.back.style.opacity = ""
      applyShow()
      if (reduced() || !was) return Promise.resolve(h).then(() => (loops(true), h))
      const as = []
      const kind = el.dataset.enter === "pop" ? "pop" : hug
      const rest = parts.body.style.transform || "none"
      if (kind === "hold" || kind === "peek" || kind === "pop") {
        const ms = { hold: 520, peek: 480, pop: 250 }[kind]
        as.push(parts.body.animate([{ transform: `translate3d(0,${vis}px,0)` }, { transform: rest }], { duration: ms, easing: kind === "pop" ? SPRING : EASE_OUT }))
        if (parts.paws) {
          as.push(parts.paws.animate([{ opacity: 0, translate: `0 ${(-0.06 * s).toFixed(1)}px` }, { opacity: 1, translate: "0 0" }], { delay: 400, duration: 140, easing: EASE_OUT, fill: "backwards" }))
          as.push(parts.move.animate(SQUASH, { delay: 440, duration: 220, easing: "ease-out" }))
        }
      } else if (kind === "behind") {
        as.push(parts.body.animate([{ transform: `translate3d(0,${0.6 * s}px,0)` }, { transform: rest }], { duration: 520, easing: SPRING }))
        setTimeout(() => h.greeting(true), 520)
      } else if (kind === "perch") {
        as.push(parts.move.animate([{ opacity: 0, transform: "translateY(-12px)" }, { offset: 0.55, opacity: 1, transform: "none" }, { offset: 0.75, transform: "scale(1.04,.96)" }, { transform: "none" }], { duration: 420, easing: "ease-out" }))
      } else if (kind === "tag") {
        parts.back.style.transformOrigin = `${anchor.x}px ${anchor.y}px`
        as.push(parts.back.animate([{ opacity: 0, transform: "scale(.6)" }, { opacity: 1, transform: "none" }], { duration: 250, easing: SPRING }))
      } else if (kind === "inside") {
        as.push(parts.back.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300 }))
      }
      return Promise.all(as.map((a) => a.finished)).catch(() => {}).then(() => (loops(true), h))
    },
    /** The greeting: a small arrival and two blinks, eyes on you (the Mac section, and its press with data-press="greet"). */
    greeting(blinksOnly = false) {
      startMove((r) => {
        if (!blinksOnly) r.anim(parts.move, [{ transform: "scale(.94)" }, { offset: 0.5, transform: "scale(1.03,1.04)" }, { transform: "none" }], { duration: 520, easing: SPRING })
        const t = blinksOnly ? 0 : 300
        blink(r, t)
        blink(r, t + 300)
        r.onEnd(() => rig(null))
        finish(r, t + 560)
      }, "greeting")
      return h
    },
    /** Move to another target (an element with data-hug-target), sliding there on the scroll ease. Options: corner, at, duration. */
    glide(next, { corner, at, duration = 600 } = {}) {
      const before = el.getBoundingClientRect()
      if (next && next !== target) next.append(el)
      if (corner) el.dataset.corner = corner
      if (at != null) el.dataset.at = String(at)
      read()
      position()
      const after = el.getBoundingClientRect()
      if (!reduced()) el.animate([{ translate: `${before.left - after.left}px ${before.top - after.top}px` }, { translate: "0 0" }], { duration, easing: IN_OUT })
      return h
    },
    /** A new size. live: a transform while a slider drags; otherwise the coat is grown again for the size. */
    resize(px, { live = false } = {}) {
      if (!live) return h.rebuild(px)
      for (const layer of [parts.back, parts.front]) {
        if (!layer) continue
        layer.style.transformOrigin = `${anchor.x}px ${anchor.y}px`
        layer.style.transform = `scale(${px / s})`
      }
      return h
    },
    /** The coat's drawn bounds (the strands' own box), in viewport px. */
    bounds() {
      if (!parts.svg) return null
      if (!h.coatBox) h.coatBox = coatBox()
      const c = h.coatBox
      // Not rendered (display: none): no box yet.
      if (!Number.isFinite(c.w)) return (h.coatBox = null)
      const r = parts.svg.getBoundingClientRect()
      return new DOMRect(r.left + c.x * r.width, r.top + c.y * r.height, c.w * r.width, c.h * r.height)
    },
    destroy() {
      if (playing?.h === h) playing.end()
      winkOff()
      stopLoops()
      seenObserver?.unobserve(el)
      visible.delete(h)
      handles.delete(name)
      attrObserver.disconnect()
      el.replaceChildren()
      known.delete(el)
    },

    // For the kit itself.
    rebuild(size) {
      if (size) {
        el.dataset.size = String(size)
        el.dataset.sizeSm = String(size)
      }
      if (playing?.h === h) playing.end()
      winkOff()
      stopLoops()
      attach(build())
      loops()
      return h
    },
    seen(entry) {
      const was = visible.has(h)
      if (entry.isIntersecting) {
        visible.add(h)
        if (!was) h.relayout() // the window may have changed while it was away
      }
      else {
        visible.delete(h)
        if (follower === h) h.unfollow()
        if (playing?.h === h) playing.end()
      }
      if (entry.intersectionRatio >= 0.5 && !h.entered && h.enterMode === "auto") h.enter()
      if (was !== visible.has(h)) loops()
    },
    hidden: () => (el.checkVisibility ? !el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) : false),
    reach() {
      if (hug === "rise" && target) return { box: target.getBoundingClientRect(), r: Infinity }
      const r = el.getBoundingClientRect()
      return { r: r.width * 1.5, cx: r.left + g.eyes.x * r.width, cy: r.top + g.eyes.y * r.height }
    },
    follow(x, y) {
      if (reduced()) return
      const l = lookAt(x, y)
      h.ptrLook = { x: l.x, y: l.y }
      if (!h.moveLook) applyLook(120)
      if (parts.lean) parts.lean.style.transform = `rotate(${(Math.max(-1, Math.min(1, l.dx / (l.w * 1.5))) * 4).toFixed(2)}deg)`
    },
    unfollow() {
      h.ptrLook = null
      if (follower === h) follower = null
      applyLook(250, EASE_OUT)
      if (parts.lean) parts.lean.style.transform = ""
    },
    motionChanged() {
      el.classList.toggle("av-rm", el.dataset.motion === "off")
      if (reduced()) {
        stopLoops()
        if (follower === h) h.unfollow()
      } else loops()
    },
  })

  // A lane may drive a host by its attributes as well as by calls.
  const attrObserver = new MutationObserver((records) => {
    for (const { attributeName: a } of records) {
      const v = el.getAttribute(a)
      if (a === "data-mood" && v !== h.mood) h.set(v)
      else if (a === "data-look") v ? h.gaze(...v.split(",").map(Number)) : h.gaze(null)
      else if (a === "data-show") h.show(parseFloat(v))
      else if (a === "data-working" && (v != null) !== h.working) h.work(v != null)
      else if (a === "data-at" || a === "data-corner") (read(), position(), applyLook())
      else if (a === "data-size" && +v !== s) h.rebuild()
    }
  })

  h.enterMode = el.hasAttribute("data-still") || !el.dataset.hug || el.dataset.hug === "rise" ? "none" : el.dataset.enter === "manual" ? "manual" : el.dataset.enter === "none" ? "none" : "auto"
  pre = h.enterMode !== "none" && !reduced()
  if (pre) el.dataset.pending = ""
  else h.entered = true
  attach(build())
  attrObserver.observe(el, { attributes: true, attributeFilter: ["data-mood", "data-look", "data-show", "data-working", "data-at", "data-corner", "data-size"] })
  handles.set(name, h)
  seenObserver?.observe(el)
  for (const resolve of waiting.get(name) ?? []) resolve(h)
  waiting.delete(name)
  el.dispatchEvent(new CustomEvent("avatar:ready", { bubbles: true, detail: h }))
  return h
}

/* ---------- The near pointer: one listener, only while an avatar is on screen ---------- */

let listening = false
function listen() {
  const want = visible.size > 0 && !reducedQuery.matches
  if (want === listening) return
  listening = want
  const method = want ? addEventListener : removeEventListener
  method("pointermove", onPointerMove, { passive: true })
  method("pointerout", onPointerOut, { passive: true })
  if (!want) follower?.unfollow()
}
function onPointerMove(e) {
  if (e.pointerType === "touch") return
  pointer = { x: e.clientX, y: e.clientY }
  if (!frame) frame = requestAnimationFrame(track)
}
function onPointerOut(e) {
  if (e.relatedTarget) return
  pointer = null
  follower?.unfollow()
}
// The nearest avatar in range follows; a small avatar's range wins over the giant's.
function track() {
  frame = 0
  if (!pointer) return
  let best = null
  let bestReach = Infinity
  let bestD = Infinity
  for (const h of visible) {
    const z = h.reach()
    let d = 0
    if (z.box) {
      const b = z.box
      if (pointer.x < b.left || pointer.x > b.right || pointer.y < b.top || pointer.y > b.bottom) continue
    } else {
      d = Math.hypot(pointer.x - z.cx, pointer.y - z.cy)
      if (d > z.r) continue
    }
    if ((z.r < bestReach || (z.r === bestReach && d < bestD)) && !h.hidden()) {
      best = h
      bestReach = z.r
      bestD = d
    }
  }
  if (follower && follower !== best) follower.unfollow()
  follower = best
  best?.follow(pointer.x, pointer.y)
}
