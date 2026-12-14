// The avatar's drawing for the landing page: the app's own v3 ultra-fine
// generator (generator.js, built from src/core/avatar.ts) plus what the page
// adds: five extra moods on the same Pixar eye rig, silky paws grown with the
// same needle/hairline engine, three marks, and a finer giant coat for the
// footer. Strings only, no DOM: runtime.js mounts them.
import * as G from "./generator.js"

const {
  V, POSES, H1, tier, tierCache, placed, eyeCenters, contourLoops, smoothPath, simplifyLoop,
  Hair, needle, hairline, mulberry32, sdEllipse, smin, n1, LADDER, clamp, lerp, norm, add, sub,
  mul, perp, rot, smoothstep, hairLight, layerMarkup, avatarSvg, avatarView, avatarCss, accentRamp,
  AVATAR_EMOTIONS, AVATAR_TONES, ACCENT_COLORS, EYE_RX, EYE_RY, BLINK, BLINK_B,
} = G

// ─── moods: the direction's table (## Avatar, Moods) ───
// Uses v3's asymmetric Pixar eye rig; app moods keep their native rig values.
const BASE = POSES.idle
export const MOODS = {
  idle: { pose: POSES.idle, body: "" },
  greet: { pose: POSES.greet, body: "translateY(-4%) scale(.98,1.03)" },
  aim: {
    pose: { ...BASE, look: V(-0.55, -0.9), lidTop: [0.28, 0.22], lidBottom: [0.24, 0.2], tilt: [7, 5], eyeScale: [1.02, 0.99], irisScale: 0.92, pupilDilate: 0.84, converge: 2, glint: 0.72, glintScale: 1.04 },
    body: "rotate(-7deg)",
  },
  // calm, glance and note keep the lids following the gaze: calm's lower lids
  // lift softly (content), glance stays open on its sideways look (interested),
  // note looks down toward the words.
  calm: {
    pose: { ...BASE, look: V(0, 0.12), lidTop: [0.18, 0.16], lidBottom: [0.25, 0.23], tilt: [-4, -3], eyeScale: [1.02, 1.03], irisScale: 1.02, pupilDilate: 1.1, converge: 0.5, glint: 0.68, glintScale: 1.03 },
    body: "rotate(4deg)",
  },
  glance: {
    pose: { ...BASE, look: V(0.98, 0.42), lidTop: [-0.02, -0.01], lidBottom: [0.16, 0.14], tilt: [-1, 1], eyeScale: [1.07, 1.05], irisScale: 1.02, pupilDilate: 1.12, converge: 1, glint: 0.85, glintScale: 1.06 },
    body: "rotate(5deg)",
  },
  note: {
    form: "talk",
    pose: { ...BASE, look: V(0.8, 0.55), lidTop: [0.12, 0.1], lidBottom: [0.06, 0.05], tilt: [1, -1], eyeScale: [1.05, 1.03], irisScale: 1.02, pupilDilate: 1.08, converge: 1.5, glint: 0.78, glintScale: 1.04 },
    body: "rotate(4deg)",
  },
  think: { pose: POSES.think, body: "rotate(7deg)" },
  happy: { pose: POSES.happy, body: "translateY(-8%) scale(.96,1.06)", mark: "sparks" },
  wink: {
    pose: { ...BASE, look: V(0, 0.05), lidTop: [0.01, 1], lidBottom: [0.08, 0.36], tilt: [-2, -2], eyeScale: [1.06, 1.04], irisScale: 1.04, pupilDilate: 1.16, converge: 1, glint: 0.95, glintScale: 1.1 },
    body: "rotate(-6deg)",
  },
  sleep: { pose: POSES.sleep, body: "rotate(6deg) scale(1.05,.93)", mark: "zz" },
  oops: { pose: POSES.oops, body: "translateX(-2%) scale(1.08)", mark: "shock" },
}
// Passing faces used mid-move: wink with both eyes open, and sleeper half awake.
const PASSING = {
  wink0: { ...MOODS.wink.pose, lidTop: [0.01, 0.01], lidBottom: [0.12, 0.12] },
  drowsy: { ...BASE, look: V(-0.1, 0.25), lidTop: [0.46, 0.42], lidBottom: [0.12, 0.1], tilt: [-4, -3], pupilDilate: 0.95, glint: 0.35 },
}
for (const [name, pose] of Object.entries({ ...Object.fromEntries(Object.entries(MOODS).map(([k, m]) => [k, m.pose])), ...PASSING })) {
  POSES[name] = pose
  if (!AVATAR_EMOTIONS.includes(name)) AVATAR_EMOTIONS.push(name)
}
export const formOf = (mood, form) => form || MOODS[mood]?.form || "point"
export const BLINK_TOP = BLINK
export const BLINK_BOT = BLINK_B
export const poseOf = (mood) => POSES[mood] ?? BASE

// ─── geometry: fractions of the avatar's box (avatarView, centered on optical middle) ───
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

export function eyeLow(form, size, mood, pivot) {
  const dt = coatFor(form, size)
  const at = placed(form)
  const view = avatarView(form)
  const e = eyeCenters(form, dt.eyeScale)
  const k = e.scale * Math.max(...(POSES[mood]?.eyeScale ?? [1, 1]))
  const map = poseMap(MOODS[mood]?.body ?? "", pivot)
  let low = -Infinity
  for (const c of [e.l, e.r])
    for (let i = 0; i < 64; i++) {
      const a = (i / 64) * 2 * Math.PI
      const p = at.toCanvas(V(c.x + Math.cos(a) * EYE_RX * k, c.y + Math.sin(a) * EYE_RY * k))
      low = Math.max(low, map((p.x - view.x) / view.size, (p.y - view.y) / view.size).y)
    }
  return low
}

// ─── coats ───
// v3's H1 already grows 13,500+ ultra-fine hairs; past 400px the giant refines
// spacing and stroke width slightly further so strands stay ~1px on screen at 880px.
export function coatFor(form, size) {
  const view = avatarView(form)
  const upp = view.size / size
  if (size <= 400) return tier(upp)
  const k = clamp(upp * 1.15, 0.86, 1)
  const w = k * 0.9
  return {
    ...H1,
    key: "giant" + Math.round(k * 100),
    u: 2.1,
    eyeScale: 1,
    fuzz: [H1.fuzz[0] * k, H1.fuzz[1], H1.fuzz[2] * w, H1.fuzz[3]],
    prim: [H1.prim[0] * k, H1.prim[1], H1.prim[2] * w, H1.prim[3]],
    rim: [H1.rim[0], H1.rim[1] * w],
    guard: [H1.guard[0] * k, H1.guard[1], H1.guard[2] * w, H1.guard[3], H1.guard[4]],
    needle: H1.needle * w,
    sheen: [H1.sheen[0], H1.sheen[1] * w],
    wisp: [H1.wisp[0], H1.wisp[1] * w, H1.wisp[2] * w, H1.wisp[3]],
    clump: [H1.clump[0] * k, H1.clump[1]],
  }
}

function withCoat(dt, fn) {
  if (!dt.key.startsWith("giant")) return fn()
  const had = tierCache.has(2.1)
  const prev = tierCache.get(2.1)
  tierCache.set(2.1, dt)
  try {
    return fn()
  } finally {
    if (had) tierCache.set(2.1, prev)
    else tierCache.delete(2.1)
  }
}

// One live avatar as SVG markup: v3's full ultra-fine coat, Pixar 3D eyes,
// feathered lid fur and 4-zone hair rig, with the coat wrapped in `.av-coat`
// so bounds and pointer hit-testing measure fur only, never clipped lid paths.
export function drawing(form, size, mood = "idle") {
  const dt = coatFor(form, size)
  let svg = withCoat(dt, () => avatarSvg({ form, size, emotion: mood, className: "av-svg" }))
  svg = svg
    .replace(/(<g class="de-av-hover"[^>]*>)/, '$1<g class="av-coat">')
    .replace(/(<g transform="translate\([^)]+\) rotate\([^)]+\) scale\([^)]+\)">)/, "</g>$1")
  return svg
}

// ─── paws: grown with v3's silky needle + hairline engine ───
const pawCache = new Map()
const into = (b, k, p) => {
  let h = b.get(k)
  if (!h) b.set(k, (h = new Hair()))
  h.push(p)
}
const bucketSorted = (b) =>
  [...b.entries()]
    .filter(([, h]) => h.d)
    .sort((x, y) => x[0] - y[0])
    .map(([k, h]) => ({ tone: LADDER[k % 16], d: h.d }))

export function paws(form, size, ledge) {
  const dt = coatFor(form, size)
  const key = [form, dt.key, ledge].join(":")
  let inner = pawCache.get(key)
  const view = avatarView(form)
  if (!inner) {
    const g = geometry(form)
    const u = view.size
    const mx = view.x + g.eyes.x * u
    const y0 = view.y + (ledge + 0.03) * u
    const rx = 0.145 * u
    const ry = 0.095 * u
    const pl = V(mx - 0.25 * u, y0)
    const pr = V(mx + 0.25 * u, y0)
    const sdf = (p) => smin(sdEllipse(p, pl, rx, ry), sdEllipse(p, pr, rx, ry), 8)
    const box = { x0: pl.x - rx - 40, y0: y0 - ry - 52, x1: pr.x + rx + 40, y1: y0 + ry + 40 }
    const zero = V(0, 0)
    const normal = (p) => norm(V(sdf(V(p.x + 2, p.y)) - sdf(V(p.x - 2, p.y)), sdf(V(p.x, p.y + 2)) - sdf(V(p.x, p.y - 2))))
    const flow = (p) => norm(add(mul(norm(sub(p, V(p.x < mx ? pl.x : pr.x, y0 + 88))), 0.72), mul(normal(p), 0.28)))
    const lightAt = (p, dir, e, jit) => {
      const N = normal(p)
      const L = hairLight(dir.x, dir.y, N.x, N.y, e)
      const away = Math.max(0, N.x * 0.58 + N.y * 0.81)
      const topBias = 1 - 0.18 * clamp((p.y - (y0 - 14)) / 72, 0, 1)
      const v = (0.18 + 0.54 * L.diff + 0.26 * L.s1 + 0.12 * L.s2) * topBias * (0.86 + 0.14 * e) * (1 - 0.3 * smoothstep(0.5, 0.96, e) * away)
      return { v: clamp(lerp(0.5, v + jit, dt.range), 0, 1), away }
    }
    const growPaw = (p, d, L, curl) => {
      const tip = add(p, mul(d, L))
      const c = add(add(p, mul(d, L * 0.5)), mul(perp(d), curl * L * 0.32))
      return { c, t: tip }
    }
    const under = smoothPath(
      contourLoops(sdf, box, dt.cell, Math.max(dt.inset * 0.55, -10)).map((lp) => simplifyLoop(lp, dt.rdp, 3)),
      (v) => Math.round(v).toString(),
    )
    const back = new Map()
    const prim = new Map()
    const guards = new Map()
    const wisps = new Map()
    const rnd = mulberry32(31)
    if (dt.fuzz.length) {
      const [sp, fl] = dt.fuzz
      for (let y = box.y0; y <= box.y1; y += sp * 0.866)
        for (let x = box.x0; x <= box.x1; x += sp) {
          const p = V(x + (rnd() - 0.5) * sp * 0.9, y + (rnd() - 0.5) * sp * 0.9)
          const d0 = sdf(p)
          if (d0 > -3) continue
          const e = smoothstep(-58, -2, d0)
          const d = rot(flow(p), (rnd() - 0.5) * 0.38)
          const sh = lightAt(p, d, e, (rnd() - 0.5) * 0.1)
          const st = growPaw(p, d, fl * 0.64 * (0.65 + 0.35 * e) * (0.75 + 0.5 * rnd()), (rnd() - 0.5) * 0.24)
          into(back, clamp(Math.round((sh.v - 0.1) * 8), Math.max(dt.lo, 1), 3), hairline(p, st.c, st.t, zero))
        }
    }
    const [sp, pln, pw, bands] = dt.prim
    const pSp = sp * 0.88
    const pLen = pln * 0.66
    const pW = pw * 0.86
    for (let y = box.y0, row = 0; y <= box.y1; y += pSp * 0.866, row++)
      for (let x = box.x0 + (row & 1) * pSp * 0.5; x <= box.x1; x += pSp) {
        const p = V(x + (rnd() - 0.5) * pSp * 0.9, y + (rnd() - 0.5) * pSp * 0.9)
        const d0 = sdf(p)
        if (d0 > -2) continue
        const e = smoothstep(-58, -2, d0)
        const d = rot(flow(p), (rnd() - 0.5) * 0.34)
        const L = pLen * (0.56 + 0.44 * e) * (0.74 + 0.52 * rnd())
        const W = pW * (0.76 + 0.48 * rnd())
        const curl = (rnd() - 0.5) * 0.24
        const sh = lightAt(p, d, e, (rnd() - 0.5) * dt.noise * 2)
        const st = growPaw(p, d, L, curl)
        const band = Math.min(bands - 1, Math.floor(clamp((p.y - box.y0) / (box.y1 - box.y0), 0, 0.999) * bands))
        const ti = clamp(Math.round(sh.v * 8), dt.lo, Math.min(dt.hi, sh.away > 0.34 && e > 0.8 ? 3 : 6))
        into(prim, band * 16 + ti, needle(p, st.c, st.t, W, zero))
      }
    const [gsp, gln, gw, gop] = dt.guard
    const gSp = gsp * 0.9
    for (let y = box.y0; y <= box.y1; y += gSp * 0.866)
      for (let x = box.x0; x <= box.x1; x += gSp) {
        const p = V(x + (rnd() - 0.5) * gSp * 0.92, y + (rnd() - 0.5) * gSp * 0.92)
        const d0 = sdf(p)
        if (d0 > -2) continue
        const e = smoothstep(-58, -2, d0)
        const d = rot(flow(p), (rnd() - 0.5) * 0.32)
        const L = gln * 0.64 * (0.56 + 0.44 * e) * (0.76 + 0.48 * rnd())
        const sh = lightAt(p, d, e, (rnd() - 0.5) * dt.noise * 2)
        const r0 = add(p, mul(d, L * 0.16))
        const st = growPaw(r0, d, L * 0.84, (rnd() - 0.5) * 0.26)
        const gi = clamp(Math.round((sh.v + 0.06) * 8), Math.max(dt.lo, 2), Math.min(6, dt.hi))
        into(guards, gi, hairline(r0, st.c, st.t, zero))
        if (dt.wisp.length && e > 0.66 && sh.away < 0.35 && rnd() < dt.wisp[0] * 0.55) {
          const st2 = growPaw(add(p, mul(d, L * 0.2)), rot(d, (rnd() - 0.5) * 0.24), L * 0.92, (rnd() - 0.5) * 0.32)
          into(wisps, Math.min(6, gi + 1), hairline(r0, st2.c, st2.t, zero))
        }
      }
    const layers = [
      ...(dt.fuzz.length ? [{ width: dt.fuzz[2], opacity: dt.fuzz[3], paths: bucketSorted(back) }] : []),
      ...bucketSorted(prim),
      ...(guards.size ? [{ width: gw, opacity: gop, paths: bucketSorted(guards) }] : []),
      ...(dt.wisp.length && wisps.size ? [{ width: dt.wisp[1], opacity: dt.wisp[3], paths: bucketSorted(wisps) }] : []),
    ]
    inner = `<path class="de-av-k600" d="${under}"/>` + layerMarkup(layers, (tone) => `class="de-av-${tone}"`, (tone) => `class="de-av-t-${tone}"`)
    pawCache.set(key, inner)
  }
  return `<svg class="av-paws-svg" viewBox="${n1(view.x)} ${n1(view.y)} ${n1(view.size)} ${n1(view.size)}" width="${size}" height="${size}" aria-hidden="true">${inner}</svg>`
}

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

export function cursor(form = "point") {
  const view = G.cursorView(form)
  const hot = G.avatarHotSpot(form, 32, view)
  return avatarSvg({ form, size: 32, emotion: "idle", edge: true, view, className: "av-cursor" })
    .replace("<svg ", `<svg data-hot-x="${hot.x}" data-hot-y="${hot.y}" style="translate:${-hot.x}px ${-hot.y}px;pointer-events:none" `)
}

// ─── color ───
const ROLES = { "#4a5df9": "#798cff #90a3ff", "#ff4d3d": "#fd6251 #e12b20 #ff8271", "#ff8a1f": "#fe8c2a", "#f5b700": "", "#1fb86a": "#2abe6f", "#12a5b8": "#32b6c9", "#8b5cf6": "#a081fd #8656f0 #ae98fd", "#f0489b": "#fe55a7 #d72d86 #fd7bb4" }
export function accentBase(hex) {
  const h = String(hex).trim().toLowerCase()
  const id = ACCENT_COLORS.find((a) => a.id === h)
  if (id) return id.hex
  for (const [base, roles] of Object.entries(ROLES)) if (h === base || roles.split(" ").includes(h)) return base
  return /^#[0-9a-f]{6}$/.test(h) ? h : "#4a5df9"
}
export const tones = (hex) => {
  const ramp = accentRamp(accentBase(hex))
  return AVATAR_TONES.map((t) => [`--de-av-${t}`, ramp[t]])
}
export { ACCENT_COLORS }

// ─── stylesheet ───
export function css() {
  const wink = `.de-avatar[data-emotion="wink"] .de-av-side-r`
  return (
    avatarCss() +
    // Wink closes the right eye into happy's tapered crease with full lid fur; left eye stays open.
    `${wink} .de-av-arc-happy{opacity:1;transition:opacity 70ms 8ms ease-out}` +
    `${wink} :is(.de-av-lid--r,.de-av-lid--b,.de-av-smile)>path:not([class]){opacity:0;transition:opacity 90ms 110ms}` +
    `${wink} :is(.de-av-sclera,.de-av-lid-edge){visibility:hidden;transition:visibility 0s 110ms}` +
    `${wink} .de-av-pupil{visibility:hidden;transition:transform 140ms cubic-bezier(.22,1,.36,1),visibility 0s 110ms}` +
    `${wink} .de-av-eye>ellipse{opacity:0;transition:opacity 110ms linear}` +
    `${wink} .de-av-cheek{transform:translateY(calc(var(--av-lb-e)*var(--av-lkb,1)*-42px)) scale(calc(1 + var(--av-lb-e)*var(--av-lkb,1)*.18))}` +
    `.av-svg.av-wink .de-av-side-r :is(.de-av-arc-happy,.de-av-sclera,.de-av-pupil,.de-av-lid-edge,.de-av-eye>ellipse){transition:none}` +
    // runtime.js plays body moves, blinks and working loops; v3's silky 4-zone hair sway,
    // gentle float (on floating hugs) and reactive .de-av-fx follow-through stay alive while on screen.
    `.av-svg :is(.de-av-body,.de-av-pupil,.de-av-blink,.de-av-blink-b,.de-av-glint,.de-av-cheek){animation:none!important}` +
    `.av-svg[data-av-live] .de-av-fur{animation:de-av-hair 4.8s cubic-bezier(.37,0,.63,1) calc(var(--av-lag) - 4.8s) infinite}` +
    `.av-svg[data-av-float] .de-av-hover{animation:de-av-float 9.6s cubic-bezier(.37,0,.63,1) infinite}` +
    `.av-svg .de-av-eye{transition-duration:var(--av-es-ms,150ms)}` +
    `.av-svg .de-av-lid{transition-duration:var(--av-lid-ms,110ms);transition-timing-function:var(--av-lid-ease,cubic-bezier(.32,.72,0,1))}` +
    `.av-svg :is(.de-av-pupil,.de-av-glint){transition-duration:var(--av-eye-ms,140ms);transition-timing-function:var(--av-eye-ease,cubic-bezier(.22,1,.36,1))}` +
    // The host and its layers.
    `.avatar[data-avatar]{pointer-events:none;-webkit-tap-highlight-color:transparent}` +
    `.av-inline{display:inline-block;position:relative;vertical-align:middle;flex:none}` +
    `.av-hug{position:absolute;z-index:1}` +
    `.av-layer,.av-win,.av-cnt,.av-body,.av-lean,.av-pose,.av-move,.av-paws{position:absolute;inset:0;display:block}` +
    `.av-win{overflow:hidden}` +
    `.av-lean{transition:transform 250ms cubic-bezier(.23,1,.32,1)}` +
    `.av-pose{transition:transform 250ms cubic-bezier(.34,1.2,.64,1) 60ms}` +
    // On the giant footer avatar (rise), mood changes stay grounded in the body and read through eyes + 4-zone hair.
    `[data-hug="rise"] .av-pose{transition:transform 280ms cubic-bezier(.23,1,.32,1) 40ms}` +
    `.av-svg[data-emotion="wink"] .de-av-fur-a .de-av-fx{transform:rotate(calc(var(--av-sd)*1.8deg));transition:transform 360ms cubic-bezier(.34,1.4,.64,1) 20ms}` +
    `.av-svg[data-emotion="wink"] .de-av-fur-c .de-av-fx{transform:rotate(calc(var(--av-sd)*-2.2deg));transition:transform 320ms cubic-bezier(.34,1.4,.64,1) 30ms}` +
    `.av-svg[data-emotion="wink"] .de-av-fur-b .de-av-fx{transform:rotate(calc(var(--av-sd)*1.2deg));transition:transform 420ms cubic-bezier(.22,1,.36,1) 50ms}` +
    `[data-hug="rise"] .av-svg[data-emotion="happy"] .de-av-fx{animation:de-av-fluff 540ms cubic-bezier(.22,1,.36,1) calc(var(--av-lag)*.25)}` +
    `[data-hug="rise"] .av-svg[data-emotion="think"] .de-av-fur-d .de-av-fx{transform:rotate(calc(var(--av-sd)*1.2deg));transition:transform 520ms cubic-bezier(.22,1,.36,1) 90ms}` +
    `[data-hug="rise"] .av-svg[data-emotion="oops"] .de-av-fx{transform:rotate(calc(var(--av-sd)*-1.4deg)) scale(1.01);animation:de-av-startle 500ms cubic-bezier(.22,1,.36,1) calc(var(--av-lag)*.12)}` +
    `.av-svg,.av-paws-svg,.av-mark{position:absolute;left:0;top:0;display:block;overflow:visible}` +
    `.av-svg .av-coat>path:first-child{pointer-events:auto;cursor:default}` +
    `.av-still .av-svg .av-coat>path:first-child,.avatar[data-pending] .av-svg .av-coat>path:first-child{pointer-events:none}` +
    `.av-mark{pointer-events:none;opacity:0;transform:translateY(4%);transition:opacity 150ms linear,transform 250ms cubic-bezier(.23,1,.32,1)}` +
    `[data-face="happy"] .av-mark--sparks,[data-face="oops"] .av-mark--shock,[data-face="sleep"]:not([data-woke]) .av-mark--zz{opacity:1;transform:none}` +
    `.av-rm *{transition:none!important;animation:none!important}.av-rm .de-av-fx{transform:none!important}` +
    `@media (prefers-reduced-motion:reduce){.avatar[data-avatar] *{transition:none!important;animation:none!important}}`
  )
}
