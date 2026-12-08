// Point at it. Leave a note. (#notes): three tabs walked by scroll, the
// notes stage (stages/notes.js) and its talk avatar. The stage says which
// unit is up and which corner the avatar tags (notes:tag); this script keeps
// the avatar on that corner while the unit lifts, glides it to the next unit
// in 480ms, and makes it smile on a save and read along while text types.

import { ready } from "../avatar/index.js"

const GLIDE = 480
// --ease-in-out, cubic-bezier(0.77, 0, 0.175, 1), solved for y at x = t.
function easeInOut(t) {
  const bez = (a, b, s) => 3 * a * s * (1 - s) ** 2 + 3 * b * s * s * (1 - s) + s ** 3
  let lo = 0
  let hi = 1
  for (let i = 0; i < 18; i++) {
    const mid = (lo + hi) / 2
    if (bez(0.77, 0.175, mid) < t) lo = mid
    else hi = mid
  }
  return bez(0, 1, (lo + hi) / 2)
}
// Its eyes rest on the unit's words, which lie away from the corner it tags.
const LOOK = { tl: [0.8, 0.55], tr: [-0.8, 0.55], bl: [0.75, -0.45], br: [-0.75, -0.45] }

export function setup(root, ctx) {
  const track = root.querySelector("[data-tabs]")
  const stageRoot = root.querySelector("[data-stage]")
  const frame = stageRoot?.closest(".frame")
  const host = frame?.querySelector('[data-avatar="notes"]')

  if (stageRoot && host) {
    let a = null
    let unit = null
    let corner = host.dataset.corner || "bl"
    let mid = null
    let from = null
    let t0 = 0
    let until = 0
    let entered = false

    // The avatar's middle sits out × size / 2 past the corner on both axes.
    const off = (c) => {
      const d = ((Number(host.dataset.out) || 0.32) * a.size) / 2
      return { x: c.includes("r") ? d : -d, y: c.includes("b") ? d : -d }
    }
    const look = (c) => a?.gaze(...LOOK[c])

    function target() {
      const f = frame.getBoundingClientRect()
      const r = unit.getBoundingClientRect()
      const o = off(corner)
      return {
        x: (corner.includes("r") ? r.right : r.left) - f.left + o.x,
        y: (corner.includes("b") ? r.bottom : r.top) - f.top + o.y,
      }
    }

    // Runs on the page's frame loop; asks for frames only while the unit
    // moves (its lift) or the avatar glides.
    function step() {
      if (!a || !unit) return
      const now = performance.now()
      const t = target()
      let m = t
      if (from) {
        const p = Math.min(1, (now - t0) / GLIDE)
        const e = easeInOut(p)
        m = { x: from.x + (t.x - from.x) * e, y: from.y + (t.y - from.y) * e }
        if (p >= 1) from = null
      }
      const o = off(corner)
      a.place({ x: m.x - o.x, y: m.y - o.y })
      mid = m
      if (!entered) {
        entered = true
        a.enter()
      }
      if (from || now < until) ctx.requestTick()
    }
    ctx.everyFrame(step)

    const follow = (ms) => {
      until = Math.max(until, performance.now() + ms)
      ctx.requestTick()
    }

    // The host's own distance outside the corner; a tag may ask for another.
    const out0 = host.dataset.out
    stageRoot.addEventListener("notes:tag", (event) => {
      const { el, corner: c, out, instant } = event.detail
      frame.toggleAttribute("data-tagged", Boolean(el))
      if (!el) {
        unit = null
        return
      }
      from = unit && mid && entered && !instant && !ctx.reduced.matches ? mid : null
      t0 = performance.now()
      unit = el
      corner = c
      // The kit re-reads its anchor (data-out with it) when data-corner is
      // set, before the next frame, where step() places it. The glide runs
      // between middles, so a new distance moves it no extra step.
      host.dataset.out = out ?? out0
      host.dataset.corner = c
      look(c)
      follow(instant ? 120 : 900)
    })
    stageRoot.addEventListener("notes:saved", () => a?.move())
    stageRoot.addEventListener("notes:type", (event) => {
      const p = event.detail?.p
      if (!a) return
      if (p == null) return look(corner)
      // The pupils follow the caret along the line.
      const x = corner.includes("r") ? -0.95 + 0.55 * p : 0.5 + 0.45 * p
      a.gaze(x, corner.includes("b") ? -0.45 : 0.55)
    })
    window.addEventListener("resize", () => unit && follow(400))

    ready("notes").then((handle) => {
      a = handle
      if (unit) {
        look(corner)
        follow(200)
      }
    })
  }

  if (track) ctx.tabs(track)
  if (stageRoot) ctx.stage(stageRoot)
}
