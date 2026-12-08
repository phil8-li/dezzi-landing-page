// The hero (#top): the headline with its cycling token, and the three planes
// (the app, the editor's panels, its toolbar) held apart in a gentle 3/4 view,
// then landed by scroll straight into Design like Figma's frame. The hero is
// the first view, so the entry imports this module directly.
//
// The hand-off to #edit lives here: measure() finds where #edit's frame sits
// once its stage pins, and handOff() fades #edit's title, tabs and frame in
// over the landed mock. js/edit.js calls ctx.measure() once its stage has
// swapped in, since the frame's height is the stage's from then on.

import { ready } from "../avatar/index.js"
import { $, $$, clamp, easeInOut, easeOut, lerp, range } from "./core.js"

let ctx = null // the page's runtime, set by setup()

const VIEW = { w: 1600, h: 1000 } // the CSS size the capture (edit-base) was taken at

/* ---------- The editor's toolbar, redrawn over the screenshots ---------- */

// Each [data-toolbar-slot] becomes a copy of the real toolbar, sized in the
// shot's own pixels, so it stays sharp as the hero's planes land and can show
// a state the screenshot under it does not (Notes pressed, a tooltip).
const toolbars = []
const TOOLBAR = { x: 618, y: 948, w: 364, h: 40 } // where the editor draws it at 1600x1000

function setupToolbars() {
  const template = $("#toolbar")
  if (!template) return
  for (const slot of $$("[data-toolbar-slot]")) {
    const tb = template.content.firstElementChild.cloneNode(true)
    slot.replaceWith(tb)
    toolbars.push({
      tb,
      chip: $("[data-tb-chip]", tb),
      tools: Object.fromEntries($$("[data-tool]", tb).map((tool) => [tool.dataset.tool, tool])),
      tour: slot.hasAttribute("data-tour"),
    })
  }
  placeToolbars()
  // The editor measures each tip and rounds its box up to a whole pixel.
  document.fonts.ready.then(() => {
    for (const tool of $$(".tb-tool[data-tip]")) {
      const width = Number.parseFloat(getComputedStyle(tool, "::after").width)
      if (!width) continue
      tool.style.setProperty("--tip-w", `${Math.ceil(width)}px`)
      tool.classList.add("is-sized")
    }
  })
}

function placeToolbars() {
  const at = TOOLBAR
  for (const { tb } of toolbars) {
    tb.style.left = `${at.x}px`
    tb.style.top = `${at.y}px`
  }
}

/** 0 = Inspect, 1 = Notes; fractions slide the accent square between them. */
function setToolbarMode(toolbar, value) {
  toolbar.chip.style.setProperty("--chip", value.toFixed(3))
  toolbar.tools.inspect.classList.toggle("is-on", value < 0.5)
  toolbar.tools.notes.classList.toggle("is-on", value >= 0.5)
}

function showTip(toolbar, name) {
  for (const [key, tool] of Object.entries(toolbar.tools)) tool.classList.toggle("show-tip", key === name)
}

/** On first load, the hero's toolbar shows what its two modes are, once. */
function tourToolbar() {
  const toolbar = toolbars.find((entry) => entry.tour)
  if (!toolbar || ctx.reduced.matches || window.scrollY > 40) return
  const end = () => {
    timers.forEach(clearTimeout)
    toolbar.tb.classList.remove("is-touring")
    setToolbarMode(toolbar, 0)
    showTip(toolbar, null)
    window.removeEventListener("scroll", onScroll)
  }
  const onScroll = () => window.scrollY > 40 && end()
  const timers = [
    setTimeout(() => {
      toolbar.tb.classList.add("is-touring")
      setToolbarMode(toolbar, 1)
      showTip(toolbar, "notes")
    }, 2000), // once the planes have drifted apart
    setTimeout(() => {
      setToolbarMode(toolbar, 0)
      showTip(toolbar, "inspect")
    }, 3600),
    setTimeout(() => showTip(toolbar, null), 4900),
    setTimeout(end, 5300), // after the tip has faded, so nothing snaps
  ]
  window.addEventListener("scroll", onScroll, { passive: true })
}

/** Keeps each 1600x1000 drawing layer scaled to the frame it sits in. */
function setupShotSpaces() {
  const spaces = $$("[data-shot-space]")
  if (!spaces.length) return
  const fit = () => {
    for (const space of spaces) space.style.setProperty("--k", String(space.parentElement.clientWidth / VIEW.w))
  }
  fit()
  const observer = new ResizeObserver(fit)
  for (const space of spaces) observer.observe(space.parentElement)
}

/* ---------- Scene: the hero ---------- */

// Three planes in a 3/4 view (app, panels, toolbar) lean toward the pointer at
// rest. Scroll turns them flat and lands them in order, every transform ending
// at none so they meet pixel for pixel, straight into Design like Figma's
// frame at its size and place; the same capture is under it (handOff).
function createHero(root) {
  const track = $("[data-hero]", root)
  if (!track) return null
  const copy = $("[data-hero-copy]", track)
  const film = $("[data-hero-film]", track)
  const stack = $("[data-stack]", track)
  const chrome = $("[data-plane-chrome]", track)
  const tools = $("[data-plane-tools]", track)
  const view = $(".plane-app .frame-view", track)
  const patch = $("[data-tb-patch]", track)
  // Three points on the app plane's top edge (its corners and the avatar's
  // place), read on screen each frame: the avatar stays flat, outside the
  // plane's 3D transform, and only its anchor follows the edge.
  const edge = Object.fromEntries($$("[data-edge]", track).map((node) => [node.dataset.edge, node]))
  const host = $("[data-avatar='hero']", root)
  // The edit section's host: the same avatar's second half.
  const editHost = $("#edit [data-avatar='edit']")
  const editRoot = editHost?.closest("#edit")
  const small = matchMedia("(max-width: 699.98px)")
  const GLIDE = [0.02, 0.34] // q: walks and scales in one continuous arc with TURN, so paws stay planted
  const XFADE = [0.56, 0.78] // f: edit dissolves in over the landed hero host (no hard cut or alpha dip)
  let avatar = null // the hero host's handle, once the kit has grown it
  let natural = null // hero fur { w, h } at its grown size (scale 1), to match edit's painted fur box
  let synced = false
  let along = -1 // where on the edge it holds now (0 to 1)
  let sized = 0 // its size now, while the walk draws it smaller than it was grown
  let last = null // the last scene frame's clocks, { q, f }
  // The landing's clock, q: its last beat ends at q 0.47, one screen in. The
  // next section's lead-in (data-lead, in vh) is that screen's last stretch.
  const LANDED = 0.47
  const next = $("#edit [data-tabs][data-lead]")
  const nextView = next && $("#edit-view", next)
  const nextFrame = nextView?.closest(".frame")
  const nextFade = next ? $$(".section-head, .switcher-tabs", next) : []
  let base = null // the mock's frame view, untransformed, relative to the stage
  let goal = { x: 0, y: 0, s: 1 } // the film transform that lands it in that frame
  // The resting pose (degrees; a phone turns less) and the planes' gaps (share of width).
  const POSES = {
    wide: { rx: 24, ry: 13, rz: -4 },
    narrow: { rx: 20, ry: 10, rz: -3 },
  }
  const DEPTH = { chrome: 0.09, tools: 0.2 }
  const LEAN = { x: 3, y: 2 } // pointer parallax, degrees
  const TURN = [0.01, 0.34] // rise and flatten share one window, so the stack grows in place
  let pose = POSES.wide
  let scale = 0.8
  let startY = 0
  let startX = 0
  let zChrome = 0
  let zTools = 0
  let toolbar = null
  let intro = 1 // planes drift apart once, on first load
  const lean = { x: 0, y: 0, tx: 0, ty: 0, frame: 0, last: 0 }

  const stackTransform = (rx, ry, rz, s) =>
    Math.abs(rx) + Math.abs(ry) + Math.abs(rz) < 0.01 && Math.abs(s - 1) < 0.0005
      ? "none"
      : `rotateX(${rx.toFixed(3)}deg) rotateY(${ry.toFixed(3)}deg) rotateZ(${rz.toFixed(3)}deg) scale(${s.toFixed(4)})`

  function measure() {
    toolbar = toolbars.find((entry) => tools.contains(entry.tb)) ?? null
    const width = stack.offsetWidth
    pose = width < 700 ? POSES.narrow : POSES.wide
    zChrome = width * DEPTH.chrome
    zTools = width * DEPTH.tools
    // Fit the separated stack, as drawn, between the copy and the fold.
    const saved = [film, stack, chrome, tools, toolbar?.tb].map((node) => node?.style.transform)
    edge.at?.style.setProperty("--at", "0.5")
    along = 0.5
    film.style.transform = "none"
    chrome.style.transform = `translate3d(0, 0, ${zChrome}px)`
    tools.style.transform = `translate3d(0, 0, ${zTools}px)`
    if (toolbar) toolbar.tb.style.transform = "scale(1.25)"
    // The tools plane itself is invisible: only its toolbar takes up room.
    const bounds = (s) => {
      stack.style.transform = stackTransform(pose.rx, pose.ry, pose.rz, s)
      const base = film.getBoundingClientRect()
      const rects = [stack, chrome, toolbar?.tb ?? tools].map((node) => node.getBoundingClientRect())
      // The avatar's head stands above the app plane's top edge: room for it too.
      const top = Math.min(...rects.map((r) => r.top), host ? point(edge.at).y - head() : Infinity) - base.top
      const bottom = Math.max(...rects.map((r) => r.bottom)) - base.top
      const left = Math.min(...rects.map((r) => r.left))
      const right = Math.max(...rects.map((r) => r.right))
      return { top, bottom, h: bottom - top, w: right - left, mid: (left + right) / 2 - (base.left + base.width / 2) }
    }
    const copyBottom = copy.offsetTop + copy.offsetHeight
    const fold = Math.min(film.parentElement.clientHeight, window.innerHeight - (track.getBoundingClientRect().top + window.scrollY)) - 16
    const roomTop = copyBottom + (host ? 56 : 48)
    const room = fold - roomTop
    let box = bounds(1)
    const roomW = window.innerWidth - (window.innerWidth < 700 ? 24 : 64)
    scale = clamp(Math.min(room / box.h, roomW / box.w), 0.4, 1)
    // Perspective makes the fit slightly non-linear; settle it in two passes.
    for (let i = 0; i < 2; i++) {
      box = bounds(scale)
      scale = clamp(scale * Math.min(room / box.h, roomW / box.w), 0.4, 1)
    }
    box = bounds(scale)
    ;[film, stack, chrome, tools, toolbar?.tb].forEach((node, i) => node && (node.style.transform = saved[i] ?? ""))
    // Centre what is drawn, not its box (the turn pushes it off axis). With
    // spare height, the head sits 64px under the headline and the copy moves
    // down so the two centre as one group.
    const spare = Math.max(0, room - box.h)
    const near = Math.min(8, spare)
    const copyTop = copy.offsetTop
    const group = roomTop - copyTop + near + box.h
    const lift = ctx.reduced.matches ? 0 : clamp((film.parentElement.clientHeight - group) / 2 - copyTop, 0, spare - near)
    copy.style.translate = lift > 0.5 ? `0 ${lift.toFixed(1)}px` : ""
    // Its entrance starts now, in place (css/top.css).
    if (!copy.classList.contains("is-placed")) {
      copy.classList.add("is-placed")
      for (const a of copy.getAnimations({ subtree: true })) if (a.animationName === "hero-rise") a.currentTime = 0
    }
    startY = roomTop + near + lift - (film.offsetTop + box.top)
    startX = -box.mid
    for (const node of [film, stack, chrome, tools]) node.style.transform = "none"
    const stageBox = film.parentElement.getBoundingClientRect()
    const filmBox = film.getBoundingClientRect()
    const viewBox = view.getBoundingClientRect()
    base = { fx: filmBox.left - stageBox.left, fy: filmBox.top - stageBox.top, ox: viewBox.left - filmBox.left, oy: viewBox.top - filmBox.top, w: viewBox.width }
    ;[film, stack, chrome, tools].forEach((node, i) => (node.style.transform = saved[i] ?? ""))
    film.style.transformOrigin = "0 0"
    // Where that frame sits once its stage pins. The stage (stages/edit.js) is
    // the same capture at the mock's 1.6, bare, so the mock lands on the whole
    // stage and the picture simply continues.
    if (nextView) {
      const pinned = $(".tabs-stage", next).getBoundingClientRect()
      const target = nextView.getBoundingClientRect()
      const s = target.width / base.w
      goal = { x: target.left - stageBox.left - base.fx - s * base.ox, y: target.top - pinned.top - base.fy - s * base.oy, s }
    }
  }

  /** The hand-off over the next section's lead-in: its title and tabs fade in
   *  over the landed mock, and its frame takes over in the same place. */
  function handOff(vh) {
    if (!next) return 0
    const box = next.getBoundingClientRect()
    const lead = (Number(next.dataset.lead) / 100) * vh
    const f = clamp(-box.top / lead)
    next.classList.toggle("is-waiting", box.top > 0.5)
    const rise = easeOut(range(f, 0.1, 0.7))
    for (const node of nextFade) {
      node.style.opacity = rise.toFixed(3)
      node.style.transform = rise < 1 ? `translate3d(0, ${(16 * (1 - rise)).toFixed(1)}px, 0)` : ""
    }
    // The stage (the same capture, same rect) comes up under the landed mock,
    // then the mock fades: only its rim is seen to go. The edit avatar in the
    // frame does not fade.
    const come = range(f, 0.6, 0.75).toFixed(3)
    for (const node of nextFrame.children) if (!node.matches("[data-avatar]")) node.style.opacity = come
    film.style.opacity = (1 - range(f, 0.82, 0.96)).toFixed(3)
    film.style.visibility = f >= 1 ? "hidden" : ""
    return f
  }

  function update(rect, vh) {
    const q = clamp((-rect.top / vh) * LANDED) // the landing's own progress

    // The copy steps back, and the film rises into the space it leaves.
    const leave = range(q, 0, 0.18)
    copy.style.transform = leave > 0 ? `translate3d(0, ${(-48 * easeOut(leave)).toFixed(1)}px, 0)` : ""
    copy.style.opacity = String(1 - easeOut(leave))
    copy.inert = leave > 0.6
    copy.style.visibility = leave >= 1 ? "hidden" : ""
    const turn = easeInOut(range(q, ...TURN))
    const y = lerp(startY, goal.y, turn)
    const x = lerp(startX, goal.x, turn)
    const fit = lerp(1, goal.s, turn)
    film.style.transform = Math.abs(x) + Math.abs(y) < 0.25 && Math.abs(fit - 1) < 0.0005 ? "none" : `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0) scale(${fit.toFixed(4)})`

    // The stack turns flat as it rises; the lean toward the pointer fades as scroll starts.
    const still = 1 - easeOut(range(q, 0, 0.04))
    const rx = pose.rx * (1 - turn) - lean.y * LEAN.y * still
    const ry = pose.ry * (1 - turn) + lean.x * LEAN.x * still
    stack.style.transform = stackTransform(rx, ry, pose.rz * (1 - turn), lerp(scale, 1, turn))

    // The panels land first, then the toolbar, which presses in once and settles.
    const panels = (1 - easeInOut(range(q, 0.06, 0.34))) * intro
    const bar = (1 - easeInOut(range(q, 0.14, 0.4))) * intro
    const settle = range(q, 0.4, 0.47)
    const press = 1 - 0.035 * Math.sin(Math.PI * settle)
    chrome.style.transform = panels * zChrome > 0.3 ? `translate3d(0, 0, ${(panels * zChrome).toFixed(1)}px)` : "none"
    tools.style.transform = bar * zTools > 0.3 ? `translate3d(0, 0, ${(bar * zTools).toFixed(1)}px)` : "none"
    chrome.style.setProperty("--lift", panels.toFixed(3))
    tools.style.setProperty("--lift", bar.toFixed(3))
    if (toolbar) {
      const s = lerp(1, 1.25, bar) * press
      toolbar.tb.style.transform = Math.abs(s - 1) > 0.0005 ? `scale(${s.toFixed(4)})` : ""
    }
    view.style.setProperty("--dim", (0.3 * panels).toFixed(3))
    // The capture's own toolbar hides while the drawn one floats.
    patch?.style.setProperty("--patch", range(bar, 0, 0.15).toFixed(3))
    last = { q, f: handOff(vh) }
    hold(last.q, last.f)
  }

  /* ---------- The avatar on the app plane's top edge ---------- */

  const size = () => Number((small.matches && host.dataset.sizeSm) || host.dataset.size)
  const head = () => 0.7 * size() // above the edge in a hold, to the fur's painted top
  const endSize = () => {
    const fallback = Number((small.matches && editHost?.dataset.sizeSm) || editHost?.dataset.size) || size()
    if (!natural && avatar && !sized) {
      const b = avatar.bounds()
      if (b?.width && b?.height) natural = { w: b.width, h: b.height }
    }
    const eb = ctx.avatar("edit")?.bounds()
    if (natural && eb?.width && eb?.height) return size() * Math.sqrt((eb.width / natural.w) * (eb.height / natural.h))
    return fallback
  }
  const endAt = () => {
    const at = Number.parseFloat(small.matches ? editHost?.dataset.atSm ?? editHost?.dataset.at : editHost?.dataset.at)
    return Number.isFinite(at) ? at : small.matches ? 0.6 : 0.74
  }
  const point = (node) => {
    const r = node.getBoundingClientRect()
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
  }

  /** Pins the hold's anchor on the edge's marked point, with the edge's slope. */
  function pin(show = 1) {
    const box = host.parentElement.getBoundingClientRect()
    const l = point(edge.l)
    const r = point(edge.r)
    const a = point(edge.at)
    const slope = (Math.atan2(r.y - l.y, r.x - l.x) * 180) / Math.PI
    avatar.place({ x: a.x - box.left, y: a.y - box.top, slope: Math.round(slope * 100) / 100, show })
  }

  /** Each scene frame: glides and scales smoothly along the edge with the planes,
   *  keeping paws planted, then dissolves cleanly into the edit host. */
  function hold(q, f) {
    if (!avatar) return
    const p = easeInOut(range(q, ...GLIDE))
    const at = lerp(0.5, endAt(), p)
    if (Math.abs(at - along) > 1e-4) edge.at.style.setProperty("--at", (along = at).toFixed(4))
    const px = lerp(size(), endSize(), p)
    if (p > 0 || sized) avatar.resize(px, { live: true })
    sized = p > 0 ? px : 0
    pin(1)
    swap(f)
  }

  function swap(f) {
    if (!editHost) {
      // No edit avatar on this page (a preview of the hero alone): it leaves with the mock.
      host.style.opacity = film.style.opacity
      host.style.visibility = f >= 1 ? "hidden" : ""
      return
    }
    const mix = range(f, ...XFADE)
    if (mix <= 0) {
      synced = false
      host.style.visibility = ""
      host.style.opacity = ""
      editRoot.setAttribute("data-await-avatar", "")
      editHost.style.opacity = ""
      editHost.style.pointerEvents = ""
      return
    }
    if (!synced) {
      synced = true
      ctx.avatar("edit")?.sync(avatar)
    }
    editRoot.removeAttribute("data-await-avatar")
    if (mix < 1) {
      host.style.visibility = ""
      // Edit reaches full opacity before hero fades out, so neither the fur
      // alpha dips nor the hero's outer tips snap off at the end of the dissolve.
      editHost.style.opacity = easeOut(range(mix, 0, 0.65)).toFixed(3)
      host.style.opacity = (1 - easeOut(range(mix, 0.45, 1))).toFixed(3)
      editHost.style.pointerEvents = "none"
    } else {
      host.style.visibility = "hidden"
      host.style.opacity = ""
      editHost.style.opacity = ""
      editHost.style.pointerEvents = ""
    }
  }

  /** Reduced motion: the planes rest flat; it holds at 50% with no travel, and
   *  the edit section shows its own avatar on its own frame. */
  function still() {
    if (!avatar) return
    edge.at.style.setProperty("--at", "0.5")
    along = 0.5
    if (sized) avatar.resize(size(), { live: true })
    sized = 0
    natural = null
    host.style.removeProperty("visibility")
    host.style.removeProperty("opacity")
    pin(1)
    synced = false
    editRoot?.removeAttribute("data-await-avatar")
    editHost?.style.removeProperty("opacity")
    editHost?.style.removeProperty("pointer-events")
  }
  small.addEventListener?.("change", () => (natural = null))

  // The entrance: 300ms after the headline paints, once per load (the kit
  // rises it from behind the edge and lands the paws), then one blink.
  const born = performance.now()
  if (host) ready("hero").then((a) => {
    avatar = a
    const b = a.bounds()
    if (b?.width && b?.height) natural = { w: b.width, h: b.height }
    if (ctx.reduced.matches) still()
    else if (last) hold(last.q, last.f)
    else ctx.requestTick()
    setTimeout(() => {
      a.enter()
      if (!ctx.reduced.matches) setTimeout(() => a.move(), 700)
    }, Math.max(0, born + 300 - performance.now()))
  })

  /** On first load the planes drift apart, so the stack reads as layers. */
  function playIntro() {
    if (ctx.reduced.matches || window.scrollY > 40) return
    intro = 0
    const started = performance.now() + 420
    const step = (now) => {
      const t = range(now - started, 0, 1400)
      intro = 1 - (1 - t) ** 4 // a long ease-out: they float apart and come to rest
      ctx.requestTick()
      if (t < 1) requestAnimationFrame(step)
      else intro = 1
    }
    requestAnimationFrame(step)
  }

  /** At rest, the stack leans a few degrees toward a fine pointer. */
  function follow(now) {
    // Frame-rate independent smoothing: about 90% of the way in 400ms.
    const dt = lean.last ? Math.min(64, now - lean.last) : 16
    lean.last = now
    const k = 1 - Math.exp(-dt / 170)
    lean.x += (lean.tx - lean.x) * k
    lean.y += (lean.ty - lean.y) * k
    ctx.requestTick()
    const moving = Math.abs(lean.tx - lean.x) + Math.abs(lean.ty - lean.y) > 0.002
    lean.frame = moving ? requestAnimationFrame(follow) : 0
    if (!moving) lean.last = 0
  }

  const aim = (tx, ty) => {
    lean.tx = tx
    lean.ty = ty
    if (!lean.frame) lean.frame = requestAnimationFrame(follow)
  }

  window.addEventListener("pointermove", (event) => {
    if (!ctx.finePointer.matches || ctx.reduced.matches || event.pointerType !== "mouse") return
    if (window.scrollY > window.innerHeight * 0.1) return
    aim(clamp((event.clientX / window.innerWidth) * 2 - 1, -1, 1), clamp((event.clientY / window.innerHeight) * 2 - 1, -1, 1))
  }, { passive: true })
  // When the pointer leaves the window, the stack eases back to its pose.
  document.documentElement.addEventListener("mouseleave", () => aim(0, 0))

  function reset() {
    const picture = [...(nextFrame?.children ?? [])].filter((node) => !node.matches("[data-avatar]"))
    for (const node of [film, copy, stack, next, nextFrame, ...nextFade, ...picture]) node?.removeAttribute("style")
    patch?.style.removeProperty("--patch")
    for (const node of [chrome, tools]) {
      node.style.removeProperty("transform")
      node.style.removeProperty("--lift")
    }
    view.style.removeProperty("--dim")
    toolbar?.tb.style.removeProperty("transform")
    copy.inert = false
    still()
  }

  ctx.addScene(track, update)
  // Reduced motion has no scene frames: the still hold is placed on each measure.
  ctx.onMeasure(() => ctx.reduced.matches && still())
  return { measure, reset, playIntro }
}

// The hero's app token cycles the kinds of app Dezzi works on, on its
// own while the hero is on screen and on each click. The old word lifts out as
// the new one rises in, and the pill glides to the new width; the first line
// ends at a hard break, so only the second line ever moves.
function setupToken() {
  const token = $("[data-token]")
  if (!token) return
  const words = $(".token-words", token)
  const art = $(".token-art", token)
  const KINDS = [["vibe-coded", "Sparkles"], ["React", "Code"], ["Angular", "Component"], ["HTML", "Code"]]
  const ease = "cubic-bezier(0.23, 1, 0.32, 1)"
  let at = 0
  let timer = 0
  let held = false
  let seen = false

  function advance() {
    at = (at + 1) % KINDS.length
    const old = $(".token-word:last-child", words)
    const from = words.offsetWidth
    const word = document.createElement("span")
    word.className = "token-word"
    word.textContent = KINDS[at][0]
    words.append(word)
    $("use", art).setAttribute("href", `assets/icons.svg#i-${KINDS[at][1]}`)
    if (ctx.reduced.matches) return old.remove()
    old.setAttribute("aria-hidden", "true")
    old.animate({ opacity: [1, 0], transform: ["none", "translateY(-0.32em)"], filter: ["none", "blur(4px)"] }, { duration: 240, easing: "cubic-bezier(0.4, 0, 1, 1)", fill: "forwards" }).finished.then(() => old.remove(), () => old.remove())
    word.animate({ opacity: [0, 1], transform: ["translateY(0.32em)", "none"], filter: ["blur(4px)", "none"] }, { duration: 460, delay: 90, easing: ease, fill: "backwards" })
    words.animate({ width: [`${from}px`, `${word.offsetWidth}px`] }, { duration: 560, easing: "cubic-bezier(0.65, 0, 0.35, 1)" })
    art.animate({ transform: ["scale(0.6)", "none"] }, { duration: 560, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)" })
  }

  function schedule() {
    clearTimeout(timer)
    if (!held && seen && !document.hidden && !ctx.reduced.matches) timer = setTimeout(() => {
      if (!token.closest("[inert]")) advance()
      schedule()
    }, 2600)
  }

  const hold = (on) => () => ((held = on), schedule())
  token.addEventListener("click", () => (advance(), schedule()))
  token.addEventListener("pointerenter", hold(true))
  token.addEventListener("pointerleave", hold(false))
  token.addEventListener("focus", hold(true))
  token.addEventListener("blur", hold(false))
  document.addEventListener("visibilitychange", schedule)
  ctx.reduced.addEventListener("change", schedule)
  new IntersectionObserver(([entry]) => ((seen = entry.isIntersecting), schedule()), { threshold: [0, 1] }).observe(token)
}

let hero = null
function measureHero() {
  hero?.measure()
}

export function setup(root, runtime) {
  ctx = runtime
  hero = createHero(root)
  setupToolbars()
  setupShotSpaces()
  setupToken()
  ctx.onMeasure(measureHero)
  ctx.reduced.addEventListener("change", () => {
    if (ctx.reduced.matches) hero?.reset()
  })
  hero?.playIntro()
  tourToolbar()
  return { measure: measureHero }
}
