// The avatar's drawing for the landing page: the app's own generator
// (generator.js, built from src/core/avatar.ts) plus what the page adds to
// the character: five moods on the same eye rig, lid fur, a bolder shut-eye
// stroke, two paws grown by the same coat routine, three marks, and a finer
// coat for the footer's giant. Strings only, no DOM: index.js mounts them.
import * as G from "./generator.js"

const { V, POSES, OPEN, HERO, placed, detail, coat, eyeCenters, contourLoops, smoothPath, strandPath, mulberry32, sdEllipse, smin, n1, avatarSvg, avatarView, avatarCss, accentRamp, AVATAR_EMOTIONS, AVATAR_TONES, ACCENT_COLORS, EYE_RX, EYE_RY, LID_TRAVEL } = G
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))

// ─── moods: the direction's table (## Avatar, Moods) ───
// A mood is rig values, one still body pose and at most one mark.
export const MOODS = {
  idle: { pose: {}, body: "" },
  greet: { pose: { look: V(0, 0.05), eyeScale: 1.2, pupilScale: 1.2 }, body: "translateY(-4%) scale(.98,1.03)" },
  aim: { pose: { look: V(-0.55, -0.9), lidTop: 0.3, lidBottom: 0.24, tilt: 6, pupilScale: 0.84 }, body: "rotate(-7deg)" },
  // calm, glance and note are the direction's rows as written. The lids follow
  // the look: calm's lower lids push up (content), glance has no top lid on its
  // sideways look (interested, not side-eye), note's top lid follows its eyes
  // down to the words.
  calm: { pose: { look: V(0, 0.12), lidTop: 0.24, lidBottom: 0.3, tilt: -4, eyeScale: 1.02, pupilScale: 1.1 }, body: "rotate(4deg)" },
  glance: { pose: { look: V(0.98, 0.42), lidBottom: 0.22, eyeScale: 1.06 }, body: "rotate(5deg)" },
  note: { form: "talk", pose: { look: V(0.8, 0.55), lidTop: 0.16, eyeScale: 1.04, pupilScale: 1.06 }, body: "rotate(4deg)" },
  think: { pose: { look: V(0.9, -0.8), pupilScale: 0.85 }, body: "rotate(7deg)" },
  happy: { pose: { lidTop: 1, arc: -1 }, body: "translateY(-8%) scale(.96,1.06)", mark: "sparks" },
  wink: { pose: { look: V(0, 0.05), eyeScale: 1.04 }, body: "rotate(-6deg)" },
  sleep: { pose: { lidTop: 1, arc: 1 }, body: "rotate(6deg) scale(1.05,.93)", mark: "zz" },
  oops: { pose: { look: V(0, 0), lidTop: 0.16, tilt: -11, eyeScale: 1.13, pupilScale: 0.6 }, body: "translateX(-2%) scale(1.08)", mark: "shock" },
}
// Faces a move passes through, never a host's mood: the wink with both eyes
// open (its move re-winks) and a sleeper half awake (its move wakes it).
const PASSING = { wink0: { look: V(0, 0.05), eyeScale: 1.04 }, drowsy: { look: V(-0.1, 0.25), lidTop: 0.5, lidBottom: 0.12, tilt: -4 } }
for (const [name, pose] of Object.entries({ ...Object.fromEntries(Object.entries(MOODS).map(([k, m]) => [k, m.pose])), ...PASSING })) {
  POSES[name] = { ...OPEN, ...pose }
  if (!AVATAR_EMOTIONS.includes(name)) AVATAR_EMOTIONS.push(name)
}
export const formOf = (mood, form) => form || MOODS[mood]?.form || "point"

// ─── geometry: fractions of the avatar's box (avatarView, centered on the optical middle) ───
const geoCache = new Map()
export function geometry(form) {
  if (geoCache.has(form)) return geoCache.get(form)
  const at = placed(form)
  const view = avatarView(form)
  const f = (p) => ({ x: (p.x - view.x) / view.size, y: (p.y - view.y) / view.size })
  const e = eyeCenters(form, 1)
  const eyeL = f(at.toCanvas(e.l))
  const eyeR = f(at.toCanvas(e.r))
  const b = at.bounds
  const g = {
    view,
    eyeL,
    eyeR,
    eyes: { x: (eyeL.x + eyeR.x) / 2, y: (eyeL.y + eyeR.y) / 2 },
    body: { x0: (b.x0 - view.x) / view.size, y0: (b.y0 - view.y) / view.size, x1: (b.x1 - view.x) / view.size, y1: (b.y1 - view.y) / view.size },
    angle: at.spec.angle,
  }
  g.feet = { x: (g.body.x0 + g.body.x1) / 2, y: g.body.y1 }
  geoCache.set(form, g)
  return g
}

/**
 * A still body pose as a function of a point, both in fractions of the box,
 * about `pivot`: the CSS transform list, applied right to left. Percentages
 * are of the box (the pose wrapper is the host's square).
 */
export function poseMap(body, pivot) {
  const ops = [...String(body).matchAll(/(translate[XY]|scale|rotate)\(([^)]*)\)/g)].map(([, f, a]) => [f, a.split(",").map((v) => parseFloat(v))])
  return (x, y) => {
    let u = x - pivot.x
    let v = y - pivot.y
    for (let i = ops.length - 1; i >= 0; i--) {
      const [f, a] = ops[i]
      if (f === "translateX") u += a[0] / 100
      else if (f === "translateY") v += a[0] / 100
      else if (f === "scale") (u *= a[0]), (v *= a[1] ?? a[0])
      else if (f === "rotate") {
        const t = (a[0] * Math.PI) / 180
        ;[u, v] = [u * Math.cos(t) - v * Math.sin(t), u * Math.sin(t) + v * Math.cos(t)]
      }
    }
    return { x: u + pivot.x, y: v + pivot.y }
  }
}

/**
 * The lowest point of either eye (its ring included) in a mood, as a fraction
 * of the box from its top: the mood's eye scale and its still body pose about
 * `pivot` (fractions) are counted. A back hug's ledge and a rise's floor keep
 * the eyes above their edge with it.
 */
export function eyeLow(form, size, mood, pivot) {
  const dt = coatFor(form, size)
  const at = placed(form)
  const view = avatarView(form)
  const e = eyeCenters(form, dt.eyeScale)
  const k = e.scale * (POSES[mood]?.eyeScale ?? 1)
  const R = pad(dt)
  const map = poseMap(MOODS[mood]?.body ?? "", pivot)
  let low = -Infinity
  for (const c of [e.l, e.r])
    for (let i = 0; i < 64; i++) {
      const a = (i / 64) * 2 * Math.PI
      const p = at.toCanvas(V(c.x + Math.cos(a) * (EYE_RX + R) * k, c.y + Math.sin(a) * (EYE_RY + R) * k))
      low = Math.max(low, map((p.x - view.x) / view.size, (p.y - view.y) / view.size).y)
    }
  return low
}

// ─── coats ───
/**
 * The coat for a size: the generator's own level, or past 400px the giant's,
 * whose strands stay near 5px wide on screen instead of growing to 12px:
 * smaller, thinner and four times as many at 880px.
 */
export function coatFor(form, size) {
  const view = avatarView(form)
  const upp = view.size / size
  if (size <= 400) return detail(upp)
  const k = clamp(upp * 0.6, 0.5, 1)
  // The tufts over each eye's rim shrink with the strands, and there are more of them, or they read as bites out of the eye.
  return { ...HERO, key: "giant" + Math.round(k * 100), spacing: HERO.spacing * k, width: HERO.width * k * 0.92, len: HERO.len * (0.9 + 0.1 * k), lashes: Math.round(120 / k), lashScale: 0.35 + 0.65 * k, tips: 0.55, fly: 0.34 }
}
// The generator picks HERO for every size over about 210px, and has no option
// for another coat. A giant borrows HERO's slot for one synchronous call; its
// own key keeps the generator's coat cache apart.
function withCoat(dt, fn) {
  if (!dt.key.startsWith("giant")) return fn()
  const saved = { ...HERO }
  Object.assign(HERO, dt)
  try {
    return fn()
  } finally {
    for (const k of Object.keys(HERO)) if (!(k in saved)) delete HERO[k]
    Object.assign(HERO, saved)
  }
}

// A drawing with a socket ring (the generator's levels under about 210px) draws
// the ring under the lids, inside the eye's clip, so it outlines only the white
// that shows. The clip, the lids and their travel grow by the ring's width.
const RING = 4
const pad = (dt) => (dt.socket ? RING : 0)

const furCache = new Map()
/**
 * Fur on a lid, in the eye's own frame, so a closing lid reads as fur, not a
 * flat shape (80px and up). The top lid's strands hang down to its edge; the
 * bottom lid's grow up to its edge. In the coat's tones, darker and shorter
 * near the edge, and every tip stops a unit short of it (under the top lid's
 * band): tips that crossed it read as a stepped, blocky edge, so a closing lid
 * shows a clean line and an open eye no stray hair.
 */
function lidFur(form, dt, side = "top") {
  const key = [form, dt.key, side].join(":")
  if (furCache.has(key)) return furCache.get(key)
  const unit = 1 / (placed(form).spec.scale * dt.eyeScale)
  const edge = EYE_RY + pad(dt)
  const rnd = mulberry32(side === "top" ? 77 : 91)
  const sp = dt.spacing * unit * 0.9
  const L0 = dt.len * unit * 0.5
  const W0 = dt.width * unit * 0.85
  const tones = ["k300", "k400", "k400", "k500", "k500", "k600"]
  const by = new Map()
  const up = side === "bottom"
  // The bottom lid shows at most a third of the eye: fur on its upper band only.
  const depth = up ? 64 : 128
  for (let r = depth; r >= 4; r -= sp * 0.866)
    for (let x = -EYE_RX - 18; x <= EYE_RX + 18; x += sp) {
      // r: how far the root sits from the lid's edge, into the lid.
      const p = V(x + (rnd() - 0.5) * sp, (up ? 1 : -1) * (edge + r + (rnd() - 0.5) * sp))
      const t = (rnd() - 0.5) * 0.7 + (p.x / EYE_RX) * 0.28
      const room = Math.abs(p.y) - edge
      // Shorter near the lid's edge, so no tip passes it.
      const L = Math.min(L0 * (0.7 + 0.6 * rnd()), room - 1)
      if (L < 4) continue
      const W = W0 * (0.75 + 0.5 * rnd())
      const tone = tones[clamp(Math.round((1 - room / depth) * 3 + rnd() * 2.6), 0, 5)]
      by.set(tone, (by.get(tone) ?? "") + strandPath({ p, dir: V(Math.sin(t), up ? -Math.cos(t) : Math.cos(t)), L, W, curl: (rnd() - 0.5) * 0.5 }))
    }
  const out = [...by].map(([tone, d]) => `<path class="de-av-${tone}" d="${d}"/>`).join("")
  furCache.set(key, out)
  return out
}

/** The shut-eye stroke: 3% of the drawing, never under 2.4px, in the eye's own units. */
const strokeUnits = (form, size, dt) => Math.max(2.4, size * 0.03) / (dt.eyeScale * placed(form).spec.scale * (size / avatarView(form).size))

/**
 * One live avatar as SVG markup: the app's drawing, its eye groups named
 * (de-av-e--l, de-av-e--r: the wink poses one eye), fur on the lids from 80px,
 * and the page's wider shut-eye strokes. It paints with the tone classes and
 * poses by data-emotion, as the app's does.
 */
export function drawing(form, size, mood = "idle") {
  const dt = coatFor(form, size)
  let svg = withCoat(dt, () => avatarSvg({ form, size, emotion: mood, className: "av-svg" }))
  let side = 0
  svg = svg.replace(/<g class="de-av-eye">/g, () => `<g class="de-av-eye de-av-e--${side++ ? "r" : "l"}">`)
  const R = pad(dt)
  if (R) {
    // The socket ring moves under the lids, inside a clip grown to hold it (av-sk:
    // the lids' travel grows with it in css()), so a lid covers the ring too.
    svg = svg.replace(
      /<g class="de-av-eye (de-av-e--[lr])">(<ellipse rx="(\d+)" ry="(\d+)" class="de-av-k600"\/>)<clipPath id="([^"]+)"><ellipse rx="\d+" ry="\d+"\/><\/clipPath><g clip-path="url\(#\5\)">/g,
      `<g class="de-av-eye $1 av-sk"><clipPath id="$5"><ellipse rx="$3" ry="$4"/></clipPath><g clip-path="url(#$5)">$2`,
    )
    svg = svg
      .split(`y="${-EYE_RY - 300}" width`).join(`y="${-EYE_RY - R - 300}" width`)
      .split(`y="${-EYE_RY - 11}" width`).join(`y="${-EYE_RY - R - 11}" width`)
      .split(`y="${EYE_RY}" width`).join(`y="${EYE_RY + R}" width`)
  }
  if (!R) {
    // With no socket ring the white fills the eye's clip, which the lids share: where two shapes
    // meet one anti-aliased edge, the white leaked around a closed lid as a grey ring. It sits
    // one device pixel (at 2x) inside the clip, so a lid covers its edge.
    const inset = clamp(0.5 / (dt.eyeScale * placed(form).spec.scale * (size / avatarView(form).size)), 0.8, 3)
    svg = svg.split(`<ellipse rx="${EYE_RX}" ry="${EYE_RY}" fill=`).join(`<ellipse rx="${n1(EYE_RX - inset)}" ry="${n1(EYE_RY - inset)}" fill=`)
  }
  if (size >= 80) {
    // Both lids in the coat's tone around the eye, each with fur: the socket ring's k600 where
    // the coat has one; in the hero's and the giant's finer coat the app's own lid tone (k500),
    // since k600 read there as a darker plate set into the fur.
    const LIDTONE = dt.socket ? "k600" : dt.lid
    const top = lidFur(form, dt, "top")
    const bottom = lidFur(form, dt, "bottom")
    svg = svg
      .replace(/(<g class="de-av-lid de-av-lid--[lr]"><rect [^>]*?)class="de-av-k\d+"\/>/g, `$1class="de-av-${LIDTONE}"/>${top}`)
      .replace(/(<g class="de-av-lid de-av-lid--b"><rect [^>]*?)class="de-av-k\d+"\/>/g, `$1class="de-av-${LIDTONE}"/>${bottom}`)
  }
  svg = svg.replace("<svg ", `<svg style="--av-stroke:${n1(strokeUnits(form, size, dt))}" `)
  // The page's wider, deeper shut-eye strokes, from 64px. Smaller, the eyes sit
  // so close that wide arcs join into one line: the app's narrower ones stay.
  if (size < 64) return svg
  return svg.split('d="M-30 4Q0 30 30 4"').join('d="M-40 2Q0 42 40 2"').split('d="M-30 0H30"').join('d="M-38 0H38"')
}

const pawCache = new Map()
/**
 * Two paws: coat tufts on a ledge `ledge` (a fraction of the box from its
 * top), centered 0.03 under it, 0.25 left and right of the eyes' midpoint,
 * each 0.29 wide and 0.19 tall. Grown by the app's coat routine with the
 * avatar's own density, so they share its strands, light and tones.
 */
export function paws(form, size, ledge) {
  const dt = coatFor(form, size)
  const key = [form, dt.key, ledge].join(":")
  let inner = pawCache.get(key)
  const view = avatarView(form)
  if (!inner) {
    const g = geometry(form)
    const u = view.size
    const mx = view.x + g.eyes.x * u
    const y = view.y + (ledge + 0.03) * u
    const rx = 0.145 * u
    const ry = 0.095 * u
    const pl = V(mx - 0.25 * u, y)
    const pr = V(mx + 0.25 * u, y)
    const sdf = (p) => smin(sdEllipse(p, pl, rx, ry), sdEllipse(p, pr, rx, ry), 8)
    const box = { x0: pl.x - rx - 40, y0: y - ry - 60, x1: pr.x + rx + 40, y1: y + ry + 40 }
    // Strands flow up and out from under the edge, lit from above: fingers of fur over the card.
    const fur = coat({
      sdf, box, seed: 31, spacing: dt.spacing * 0.9, len: dt.len * 0.62, width: dt.width * 0.9, reach: 60, origin: V(mx, y + 140),
      bands: Math.min(dt.bands, 10), tips: dt.tips, fly: dt.fly * 0.5, inner: 1, tones: dt.tones,
      lenScale: () => 1, skip: () => false, shade: (p) => 1 - 0.18 * clamp((p.y - (y - 10)) / 60),
    })
    inner = `<path class="de-av-${dt.under}" d="${smoothPath(contourLoops(sdf, box, dt.cell, dt.inset))}"/>` + fur.map((s) => `<path class="de-av-${s.tone}" d="${s.d}"/>`).join("")
    pawCache.set(key, inner)
  }
  return `<svg class="av-paws-svg" viewBox="${n1(view.x)} ${n1(view.y)} ${n1(view.size)} ${n1(view.size)}" width="${size}" height="${size}" aria-hidden="true">${inner}</svg>`
}

/**
 * A mark beside the head, on the side away from the tip, in the coat's light
 * tones: sparks (happy), shock lines (oops), two drawn z's (sleep). In px of
 * the avatar's box; it keeps its place and size with motion off.
 */
export function mark(kind, form, size) {
  const g = geometry(form)
  const s = size
  const w = n1(Math.max(1.6, s * 0.026))
  const line = (x1, y1, x2, y2, tone = "k200") => `<path d="M${n1(x1 * s)} ${n1(y1 * s)}L${n1(x2 * s)} ${n1(y2 * s)}" class="de-av-t-${tone}"/>`
  let d = ""
  if (kind === "sparks") {
    const cx = g.eyeR.x + 0.2
    const cy = g.body.y0 + 0.07
    for (const [deg, r0, len] of [[-70, 0.1, 0.07], [-30, 0.12, 0.1], [10, 0.12, 0.09], [48, 0.1, 0.065]]) {
      const t = (deg * Math.PI) / 180
      d += line(cx + Math.sin(t) * r0, cy - Math.cos(t) * r0, cx + Math.sin(t) * (r0 + len), cy - Math.cos(t) * (r0 + len))
    }
  } else if (kind === "shock") {
    const cx = g.eyes.x + 0.12
    const top = g.body.y0 - 0.02
    d = line(cx - 0.1, top - 0.01, cx - 0.14, top - 0.12) + line(cx + 0.02, top - 0.04, cx + 0.02, top - 0.16) + line(cx + 0.14, top - 0.01, cx + 0.19, top - 0.11)
  } else if (kind === "zz") {
    const z = (x, y, k, tone) => `<path d="M${n1(x * s)} ${n1(y * s)}h${n1(k * s)}l${n1(-k * s)} ${n1(k * s)}h${n1(k * s)}" class="de-av-t-${tone}"/>`
    const x = g.eyeR.x + 0.22
    const y = g.body.y0 + 0.02
    d = z(x, y, 0.11, "k200") + z(x + 0.15, y - 0.13, 0.075, "k300")
  }
  return `<svg class="av-mark av-mark--${kind}" width="${s}" height="${s}" viewBox="0 0 ${s} ${s}" fill="none" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`
}

/**
 * The product's avatar cursor for a built demo, 32px, live: it paints with the
 * tone properties (it follows the accent) and can take data-emotion="press".
 * `translate` puts its hot spot (the tip, or the tail's end) on the point the
 * element's top-left corner is placed at.
 */
export function cursor(form = "point") {
  const view = G.cursorView(form)
  const hot = G.avatarHotSpot(form, 32, view)
  return avatarSvg({ form, size: 32, emotion: "idle", edge: true, view, className: "av-cursor" })
    .replace("<svg ", `<svg data-hot-x="${hot.x}" data-hot-y="${hot.y}" style="translate:${-hot.x}px ${-hot.y}px;pointer-events:none" `)
}

// ─── color ───
// The product's accents and the page roles each sets (ring, fill, text in dark),
// so a page role's hex finds the accent whose ramp the coat is painted in.
const ROLES = { "#4a5df9": "#798cff #90a3ff", "#ff4d3d": "#fd6251 #e12b20 #ff8271", "#ff8a1f": "#fe8c2a", "#f5b700": "", "#1fb86a": "#2abe6f", "#12a5b8": "#32b6c9", "#8b5cf6": "#a081fd #8656f0 #ae98fd", "#f0489b": "#fe55a7 #d72d86 #fd7bb4" }
export function accentBase(hex) {
  const h = String(hex).trim().toLowerCase()
  const id = ACCENT_COLORS.find((a) => a.id === h)
  if (id) return id.hex
  for (const [base, roles] of Object.entries(ROLES)) if (h === base || roles.split(" ").includes(h)) return base
  return /^#[0-9a-f]{6}$/.test(h) ? h : "#4a5df9"
}
/** The eleven tone properties for an accent, as [name, value] pairs. */
export const tones = (hex) => {
  const ramp = accentRamp(accentBase(hex))
  return AVATAR_TONES.map((t) => [`--de-av-${t}`, ramp[t]])
}
export { ACCENT_COLORS }

// ─── the stylesheet ───
/** The app's rig and moves, plus what the page adds. Injected once by index.js. */
export function css() {
  const ramp = accentRamp("#4a5df9")
  const shut = ["press", "happy", "sleep"].map((e) => `.de-avatar[data-emotion="${e}"]`).join(",")
  const wink = `.de-avatar[data-emotion="wink"] .de-av-e--r`
  const hide = "visibility:hidden;transition:visibility 0s 110ms"
  const travel = 2 * (EYE_RY + RING)
  return (
    avatarCss() +
    ["k50", "k200", "k300"].map((t) => `.de-av-${t}{fill:var(--de-av-${t},${ramp[t]})}.de-av-t-${t}{stroke:var(--de-av-${t},${ramp[t]})}`).join("") +
    // An eye whose ring sits under its lids (av-sk): the lids travel the ring's height too.
    `.av-sk .de-av-lid--l{transform:rotate(var(--av-tilt)) translateY(calc(var(--av-lt)*${travel}px))}` +
    `.av-sk .de-av-lid--r{transform:rotate(calc(var(--av-tilt)*-1)) translateY(calc(var(--av-lt)*${travel}px))}` +
    `.av-sk .de-av-lid--b{transform:translateY(calc(var(--av-lb)*-${travel}px))}` +
    // Lid fur sits between the lid's two rects: the edge band hides by ~.
    `:is(${shut}) .de-av-lid>rect~rect{${hide}}` +
    // The wink's shut eye is happy's: the lid's fur and the arc; the white, the pupil, the ring and the band leave.
    `${wink} .de-av-lid--r{transform:translateY(${LID_TRAVEL}px)}${wink}.av-sk .de-av-lid--r{transform:translateY(${travel}px)}${wink} .de-av-arc{opacity:.85;transform:scaleY(-1)}` +
    `${wink} :is([clip-path]>ellipse,.de-av-pupil,.de-av-lid>rect~rect){${hide}}${wink}>ellipse{opacity:0}` +
    `.av-svg :is(.de-av-arc,.de-av-flat){stroke-width:var(--av-stroke)}` +
    // Eyes the rig grows past 1.1 would sit under the rim tufts drawn for their rest size: the tufts step aside.
    `.av-svg .de-av-body>g~path{transition:opacity 150ms linear}.av-svg:is([data-emotion="greet"],[data-emotion="oops"],[data-wide]) .de-av-body>g~path{opacity:0}` +
    `.av-svg .de-av-eye{transition-duration:var(--av-es-ms,150ms)}` +
    // Moves are played by index.js, once each: the app's own loops and keyframes stay off.
    `.av-svg :is(.de-av-body,.de-av-pupil,.de-av-blink){animation:none!important}` +
    `.av-svg .de-av-lid{transition-duration:var(--av-lid-ms,110ms);transition-timing-function:var(--av-lid-ease,cubic-bezier(.32,.72,0,1))}` +
    // A shut stroke leaves the moment its eye opens (the white is back at once, so a fading stroke
    // would cross it); it fades in only as a lid lands on a shut face.
    `.av-svg :is(.de-av-arc,.de-av-flat){transition:none}` +
    `.av-svg:is(${["press", "happy", "sleep"].map((e) => `[data-emotion="${e}"]`).join(",")}) :is(.de-av-arc,.de-av-flat),.av-svg[data-emotion="wink"] .de-av-e--r .de-av-arc{transition:opacity 110ms linear}` +
    // A blink (runtime.js, blink()): the ring leaves at once; when the lids meet (av-shut) the eye
    // is the press's shut frame: the white, the pupil and the band leave at once, and the flat
    // stroke shows on the line where the top lid's band landed (it follows the top lid's tilt).
    // --av-sb is that line, held while the lids start back to the mood's own.
    `.av-svg .de-av-eye{--av-h:${EYE_RY}px}.av-svg .av-sk{--av-h:${EYE_RY + RING}px}` +
    `.av-svg.av-blink .de-av-eye>ellipse{opacity:0;transition:none}` +
    `.av-svg.av-shut :is([clip-path]>ellipse,.de-av-pupil,.de-av-lid>rect~rect){visibility:hidden}` +
    `.av-svg.av-shut .de-av-flat{opacity:.85}` +
    // Opening, the stroke holds 1ms and leaves. The open's first frame (its time 0) still shows the
    // lids at their meeting line, and without the hold that frame is a bare seam between the stroke
    // and the white; any later frame has the lids moving and no stroke.
    `.av-svg.av-blink:not(.av-shut) .de-av-flat{transition:opacity 0s 1ms,transform 0s 1ms}` +
    `.av-svg.av-shut .de-av-e--l .de-av-flat{transform:rotate(var(--av-tilt)) translateY(calc((1 - 2 * var(--av-sb, var(--av-lb))) * var(--av-h) - 5.5px))}` +
    `.av-svg.av-shut .de-av-e--r .de-av-flat{transform:rotate(calc(var(--av-tilt) * -1)) translateY(calc((1 - 2 * var(--av-sb, var(--av-lb))) * var(--av-h) - 5.5px))}` +
    // The wink's eye swaps whole when its lids meet (runtime.js, winkShut()): no fade, no delay.
    `.av-svg.av-wink .de-av-e--r :is(.de-av-arc,[clip-path]>ellipse,.de-av-pupil,.de-av-lid>rect~rect){transition:none}` +
    // The wink move opens that eye from the meeting line (wink0): the arc and the hidden band hold
    // for the open's first frame, as the blink's stroke does.
    `.av-svg[data-emotion="wink0"] .de-av-e--r :is(.de-av-arc,.de-av-lid>rect~rect){transition:opacity 0s 1ms,visibility 0s 1ms}` +
    `.av-svg .de-av-pupil{transition-duration:var(--av-eye-ms,150ms);transition-timing-function:var(--av-eye-ease,cubic-bezier(.22,1,.36,1))}` +
    // The host and its layers.
    `.avatar[data-avatar]{pointer-events:none;-webkit-tap-highlight-color:transparent}` +
    `.av-inline{display:inline-block;position:relative;vertical-align:middle;flex:none}` +
    `.av-hug{position:absolute;z-index:1}` +
    `.av-layer,.av-win,.av-cnt,.av-body,.av-lean,.av-pose,.av-move,.av-paws{position:absolute;inset:0;display:block}` +
    `.av-win{overflow:hidden}` +
    `.av-lean{transition:transform 250ms cubic-bezier(.23,1,.32,1)}` +
    `.av-pose{transition:transform 250ms cubic-bezier(.34,1.2,.64,1) 60ms}` +
    `.av-svg,.av-paws-svg,.av-mark{position:absolute;left:0;top:0;display:block;overflow:visible}` +
    `.av-svg .de-av-body>path:first-child{pointer-events:auto;cursor:default}` +
    `.av-still .av-svg .de-av-body>path:first-child{pointer-events:none}` +
    // Before its entrance a host cannot be seen, so it takes no pointer either (Avatar rule 1:
    // an unseen move would end another avatar's move).
    `.avatar[data-pending] .av-svg .de-av-body>path:first-child{pointer-events:none}` +
    `.av-mark{pointer-events:none;opacity:0;transform:translateY(4%);transition:opacity 150ms linear,transform 250ms cubic-bezier(.23,1,.32,1)}` +
    `[data-face="happy"] .av-mark--sparks,[data-face="oops"] .av-mark--shock,[data-face="sleep"]:not([data-woke]) .av-mark--zz{opacity:1;transform:none}` +
    `@media (prefers-reduced-motion:reduce){.avatar[data-avatar] *{transition:none!important;animation:none!important}}`
  )
}
