// The footer (#footer): the giant avatar rising out of the page's bottom edge,
// selected like a layer, and the inspector beside it that restyles it: Color
// (the product's eight accents, through ctx.accent, so the whole page and
// every avatar follow), Size and Mood. Nothing is kept: a reload is Indigo,
// the default size and idle.

let ctx = null // the page's runtime, set by setup()
const $ = (selector, scope = document) => scope.querySelector(selector)

const MOODS = { idle: "Idle", happy: "Happy", think: "Think", wink: "Wink", oops: "Oops", sleep: "Sleep" }
const PAD = 8 // the selection frame around the coat's drawn bounds
const EDGE = 16 // the frame stops this far inside the screen's sides
const TAG = 9 + 22 // the tag's gap above the frame, and its height
const GAP = 24 // between the inspector and the tag, when it sits above
const phone = matchMedia("(max-width: 699.98px)")
const stacked = matchMedia("(max-width: 1000px)") // the band stacked, the inspector above the giant
const RANGE = { phone: [240, 480, 440], wide: [480, 960, 880] }

// A drawn slider over a native range input. A press sets the value whose thumb
// center is under the pointer, then drags; the input keeps the keyboard.
// `change` gets numbers; `done` runs when a drag ends.
function slider(track, change, done) {
  const input = $("input", track)
  const show = () => track.style.setProperty("--p", (input.value - input.min) / (input.max - input.min))
  const seek = (event) => {
    const style = getComputedStyle(track)
    const edge = parseFloat(style.getPropertyValue("--inset")) + parseFloat(style.getPropertyValue("--knob-w")) / 2
    const box = track.getBoundingClientRect()
    const p = ctx.clamp((event.clientX - box.left - edge) / (box.width - 2 * edge))
    const [min, max, step] = [input.min, input.max, input.step].map(Number)
    const value = String(min + Math.round((p * (max - min)) / step) * step)
    if (value === input.value) return
    input.value = value
    input.dispatchEvent(new Event("input", { bubbles: true }))
  }
  track.addEventListener("pointerdown", (event) => {
    input.focus({ preventScroll: true })
    track.setPointerCapture(event.pointerId)
    track.dataset.dragging = track.dataset.pointer = ""
    seek(event)
  })
  track.addEventListener("pointermove", (event) => track.hasPointerCapture(event.pointerId) && seek(event))
  // The press keeps focus on the input instead of moving it to the page.
  track.addEventListener("mousedown", (event) => event.preventDefault())
  for (const type of ["pointerup", "pointercancel"]) {
    track.addEventListener(type, () => {
      if (!("dragging" in track.dataset)) return
      delete track.dataset.dragging
      done()
    })
  }
  input.addEventListener("input", () => (show(), change(Number(input.value))))
  // Chrome marks a script-focused range :focus-visible; the ring waits for a key.
  for (const type of ["keydown", "blur"]) input.addEventListener(type, () => delete track.dataset.pointer)
  show()
  return show
}

// The color wheel: a strip of swatches dragged under a fixed frame, as in
// graphicalui.com's theme panel. The eight accents run twice round the strip,
// so the 236px window is always full; the accent under the frame is the page's.
function wheel(form) {
  const box = $("[data-wheel]", form)
  const picker = $("input", box)
  const output = $(".tweak-label output", form)
  const list = ctx.accent.list
  const k = list.length
  const n = 2 * k
  const W = 24 // one swatch, in px
  const chips = Array.from({ length: n }, (_, i) => {
    const chip = document.createElement("span")
    chip.style.background = list[i % k].hex
    $(".wheel-window", box).append(chip)
    return chip
  })
  const wrap = (i, m) => ((i % m) + m) % m
  let pos = Math.max(0, list.indexOf(ctx.accent.get())) // fractional while it moves
  let shown = -1
  let tween = 0

  function paint() {
    for (const [i, chip] of chips.entries()) {
      const d = wrap(i - pos + n / 2, n) - n / 2
      chip.style.transform = `translateX(${(d * W - W / 2).toFixed(2)}px)`
    }
    const i = wrap(Math.round(pos), k)
    if (i === shown) return
    shown = i
    const accent = list[i]
    // The page's tokens, the hero's blinds and every avatar follow (js/core.js).
    if (ctx.accent.get() !== accent) ctx.accent.set(accent.id)
    box.style.setProperty("--wheel", accent.hex)
    picker.value = i
    picker.setAttribute("aria-valuetext", accent.name)
    output.value = accent.name
  }

  // Settles on swatch `to`: exactly there (a tap), or on the nearest swatch of
  // that accent (a key, or the accent set elsewhere).
  function settle(to, nearest = false) {
    cancelAnimationFrame(tween)
    const from = pos
    const goal = nearest ? from + (wrap(to - from + k / 2, k) - k / 2) : to
    if (ctx.reduced.matches) return (pos = wrap(goal, n)), paint()
    const start = performance.now()
    const step = (now) => {
      const t = Math.min(1, (now - start) / 380)
      pos = from + (goal - from) * (1 - (1 - t) ** 3)
      paint()
      if (t < 1) tween = requestAnimationFrame(step)
      else (pos = wrap(goal, n)), paint()
    }
    tween = requestAnimationFrame(step)
  }

  let drag = null
  box.addEventListener("pointerdown", (event) => {
    cancelAnimationFrame(tween)
    box.setPointerCapture(event.pointerId)
    drag = { x: event.clientX, pos, moved: false }
    box.dataset.dragging = ""
  })
  box.addEventListener("pointermove", (event) => {
    if (!drag) return
    const dx = event.clientX - drag.x
    if (Math.abs(dx) > 3) drag.moved = true
    pos = drag.pos - dx / W
    paint()
  })
  const release = (event) => {
    if (!drag) return
    delete box.dataset.dragging
    // A tap picks the swatch under it; a drag lands on the nearest one.
    const r = box.getBoundingClientRect()
    settle(drag.moved ? Math.round(pos) : Math.round(pos + (event.clientX - r.left - r.width / 2) / W))
    drag = null
  }
  box.addEventListener("pointerup", release)
  box.addEventListener("pointercancel", release)
  picker.addEventListener("input", () => settle(Number(picker.value), true))
  ctx.accent.onChange((accent) => {
    const i = list.indexOf(accent)
    if (i !== shown && !drag) settle(i, true)
  })
  paint()
}

export function setup(root, runtime) {
  ctx = runtime
  const stage = $(".footer-stage", root) || root
  const band = $(".footer-band", root)
  const form = $("[data-tweak]", root)
  const host = $('[data-avatar="footer"]', root)
  const sel = $("[data-sel]", root)
  const sizeInput = $('input[name="size"]', form)
  const sizeOut = $("output", sizeInput.closest("label"))
  const track = sizeInput.closest(".tweak-track")
  let giant = null
  let shown = -1 // the share of the body above the bottom edge, as applied
  let lastLag = -1
  let regrow = 0

  form.addEventListener("submit", (event) => event.preventDefault())
  wheel(form)

  const final = () => (phone.matches ? 0.7 : 0.63)
  let geo = null // the coat at `final`, in px of .footer-stage, and the px it moves per unit of show
  let ceiling = 0 // the highest the frame's top may go at rest (keeps room for the tag + parallax)

  // The coat's drawn bounds: the strands' own paths, not the eyes' clipped lids.
  function coat() {
    let [l, t, r, b] = [Infinity, Infinity, -Infinity, -Infinity]
    for (const path of giant.el.querySelectorAll(".de-av-body > path")) {
      const q = path.getBoundingClientRect()
      if (!q.width) continue
      ;[l, t, r, b] = [Math.min(l, q.left), Math.min(t, q.top), Math.max(r, q.right), Math.max(b, q.bottom)]
    }
    return { l, t, r, b }
  }
  function capture() {
    giant.show(final())
    const a = coat()
    giant.show(final() - 0.1)
    const b = coat()
    giant.show(Math.max(0, shown))
    const box = stage.getBoundingClientRect()
    geo = { left: a.l - box.left, right: a.r - box.left, top: a.t - box.top, unit: (b.t - a.t) / 0.1 }
  }

  // At rest it shows 63% (70% on phones); a giant grown past the room sinks
  // instead, so its tag never clips the top edge or meets the inspector.
  const rest = () => final() - Math.max(0, ceiling - (geo.top - PAD)) / geo.unit

  // Linear three-layer scroll parallax as #footer enters the viewport (p: 0 -> 1,
  // settling at 0px at the bottom of the page). Staying linear keeps the depth
  // separation vivid the whole time .footer-band and the giant are on screen
  // together: the giant drifts slower in back, the inspector floats mid-depth,
  // and the bottom menu glides faster in front across the giant's lower fur.
  function parallaxLag(top = root.getBoundingClientRect().top, vh = innerHeight) {
    if (ctx.reduced.matches) return 0
    const p = ctx.clamp((vh - top) / Math.max(1, root.offsetHeight))
    return p >= 0.996 ? 0 : 1 - p
  }
  function target(lag = parallaxLag()) {
    const r = rest()
    if (!lag) return r
    const maxShift = stacked.matches ? 36 : 64
    const floorTop = stacked.matches ? form.offsetTop + form.offsetHeight + GAP : 4
    const roomAbove = Math.max(0, geo.top + (final() - r) * geo.unit - PAD - TAG - floorTop)
    const shift = Math.min(maxShift, roomAbove)
    return Math.min(0.92, r + (shift / geo.unit) * lag)
  }
  function paintParallax(lag) {
    if (Math.abs(lag - lastLag) < 0.0005) return
    lastLag = lag
    const menuShift = stacked.matches ? 64 : 110
    const tweakShift = stacked.matches ? 18 : 28
    if (band) band.style.transform = lag > 0.004 ? `translate3d(0, ${(menuShift * lag).toFixed(1)}px, 0)` : ""
    form.style.transform = lag > 0.004 ? `translate3d(0, ${(-tweakShift * lag).toFixed(1)}px, 0)` : ""
  }
  function show(f = target()) {
    shown = f
    giant.show(f)
    frame()
  }

  // The selection: the coat's drawn bounds plus 8px, extending down behind the
  // bottom menu so the menu occludes it cleanly as parallax moves.
  function frame() {
    const h = stage.offsetHeight
    const left = Math.max(EDGE, geo.left - PAD)
    const right = Math.min(stage.clientWidth - EDGE, geo.right + PAD)
    const top = geo.top + (final() - shown) * geo.unit - PAD
    sel.style.width = `${right - left}px`
    sel.style.height = `${h - top + 160}px`
    sel.style.transform = `translate(${left}px, ${top}px)`
  }

  // After a regrow or a mood's pose (250ms), the frame eases to the new bounds.
  let easing = 0
  function settle() {
    sel.classList.add("is-easing")
    capture()
    show()
    clearTimeout(easing)
    easing = setTimeout(() => {
      capture()
      show()
      easing = setTimeout(() => sel.classList.remove("is-easing"), 260)
    }, 280)
  }

  // Lays out on the giant inside .footer-stage. Wide, the giant sits above the
  // bottom menu with room for its tag + parallax; stacked, .footer-stage grows
  // under the inspector to hold the giant at its rest.
  function measure() {
    if (!giant) return
    capture()
    const room = stacked.matches ? Math.ceil(stage.offsetHeight - geo.top + PAD + TAG + GAP + 44) : 0
    root.style.setProperty("--giant-room", `${room}px`)
    capture()
    ceiling = stacked.matches ? form.offsetTop + form.offsetHeight + GAP + TAG + 44 : TAG + 32
    if (stacked.matches) form.style.left = form.style.top = form.style.right = ""
    else {
      const top = geo.top - PAD + (final() - rest()) * geo.unit
      const maxTop = Math.max(88, stage.offsetHeight - form.offsetHeight - 28)
      form.style.left = `${Math.min(stage.clientWidth - 32 - form.offsetWidth, geo.right + PAD + 28)}px`
      form.style.top = `${Math.round(ctx.clamp(top + 96, 88, maxTop))}px`
      form.style.right = "auto"
    }
    const lag = parallaxLag()
    lastLag = -1
    paintParallax(lag)
    show(target(lag))
    ctx.requestTick()
  }

  ctx.addScene(root, (rect, vh) => {
    if (!geo) return
    const lag = parallaxLag(rect.top, vh)
    paintParallax(lag)
    const f = target(lag)
    if (Math.abs(f - shown) > 0.0005) show(f)
  })
  ctx.reduced.addEventListener("change", () => {
    if (!geo) return
    const lag = parallaxLag()
    lastLag = -1
    paintParallax(lag)
    show(target(lag))
  })

  // Size: a transform while it moves, the coat grown again 150ms after.
  const grow = () => {
    clearTimeout(regrow)
    regrow = setTimeout(() => {
      if (!giant || "dragging" in track.dataset) return
      giant.resize(Number(sizeInput.value))
      giant.show(shown)
      settle()
    }, 150)
  }
  const paintSize = slider(track, (value) => {
    sizeOut.value = value
    if (!giant) return
    giant.resize(value, { live: true })
    capture()
    show()
    if (!("dragging" in track.dataset)) grow()
  }, grow)
  function range() {
    const [min, max, value] = phone.matches ? RANGE.phone : RANGE.wide
    Object.assign(sizeInput, { min, max })
    sizeInput.value = sizeOut.value = value
    paintSize()
    return value
  }
  range()
  phone.addEventListener("change", () => {
    const px = range()
    if (giant) giant.resize(px), measure()
  })

  // Mood: the eyes change first, the pose follows (the kit's own timing).
  form.addEventListener("change", (event) => {
    const input = event.target
    if (input.name !== "mood" || !giant) return
    $(".tweak-label output", input.closest(".tweak-field")).value = MOODS[input.value]
    giant.set(input.value)
    giant.show(shown) // a mood with a mark grows the coat again, at data-show
    settle()
  })

  // The brand's avatar blinks once when its link is pointed at. The kit plays its
  // own move 50ms after the pointer reaches the body, which cut the link's blink
  // with a second one. So the link is the one pointing: it disarms the kit's hover
  // move until the pointer leaves the link, also when the pointer goes from the
  // body to the word and back (the kit re-arms on the body's leave, and
  // pointerover reaches the host before the body's pointerenter).
  const brand = $(".footer-brand", root)
  let pointing = false
  brand.addEventListener("pointerenter", (event) => {
    const a = ctx.avatar("footer-brand")
    if (!a || event.pointerType === "touch") return
    pointing = true
    a.move()
    a.armed = false
  })
  brand.addEventListener("pointerleave", () => {
    pointing = false
    const a = ctx.avatar("footer-brand")
    if (a) a.armed = true
  })
  $('[data-avatar="footer-brand"]', root).addEventListener("pointerover", () => {
    const a = ctx.avatar("footer-brand")
    if (a && pointing) a.armed = false
  })

  // What the visitor set before the giant was grown comes first.
  const start = (handle) => {
    giant = handle
    const px = Number(sizeInput.value)
    if (px !== giant.size) giant.resize(px)
    const mood = $('input[name="mood"]:checked', form).value
    if (mood !== giant.mood) giant.set(mood)
    measure()
    sel.classList.add("is-on")
  }
  ctx.onMeasure(measure)
  // A late font or a wrap changes the band's height, and with it the room.
  let height = 0
  new ResizeObserver(() => {
    if (Math.abs(root.offsetHeight - height) < 0.5) return
    height = root.offsetHeight
    measure()
  }).observe(root)
  const ready = ctx.avatar("footer")
  if (ready) start(ready)
  else host.addEventListener("avatar:ready", (event) => start(event.detail), { once: true })
}
