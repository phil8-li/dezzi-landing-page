// The lab page's script: writes the specimens (each an avatar host the kit
// grows), then wires the buttons to the handles the way a section script does.
import { initAvatars, applyAccent, ready, cursorMarkup, loadKit } from "./index.js"
import { MOODS, ACCENT_COLORS } from "./draw.js"

await loadKit()

const $ = (s, r = document) => r.querySelector(s)
const host = (name, attrs) =>
  `<span class="avatar" data-avatar="${name}" ${Object.entries(attrs).filter(([, v]) => v != null && v !== false).map(([k, v]) => (v === true ? `data-${k}` : `data-${k}="${v}"`)).join(" ")} aria-hidden="true"></span>`

// The section each mood is used in, and its size there (1440, then under 700px).
const SHIPS = {
  idle: ["hero, nav, start, footer", 224, 132, [24, 32, 120, 88, 224, 132]],
  greet: ["mac", 360, 200, [360, 200]],
  aim: ["edit, agent's Pick", 140, 132, [140, 132, 112, 104]],
  calm: ["system", 132, 96, [132, 96]],
  glance: ["canvas", 128, 96, [128, 96]],
  note: ["notes", 120, 88, [120, 88]],
  think: ["agent's Send", 112, 104, [112, 104, 32]],
  happy: ["agent's Review", 112, 104, [112, 104, 32]],
  wink: ["start, after a copy", 120, 88, [120, 88, 32]],
  sleep: ["private", 96, 72, [96, 72, 32]],
  oops: ["contribute", 120, 88, [120, 88, 32]],
}
const LINE = {
  idle: "Ready: pupils toward the tip",
  greet: "It arrives and looks at you",
  aim: "Inspect: narrowed on its target",
  calm: "Every value matches a token",
  glance: "It looks across every page",
  note: "The bubble reads what you write",
  think: "Your agent is working",
  happy: "It worked",
  wink: "You copied the command",
  sleep: "Hidden: nothing to do",
  oops: "Something broke",
}

/* Moods at their shipping size */
$("[data-moods]").innerHTML = Object.entries(SHIPS).map(([mood, [where, size]]) =>
  `<div class="cell${size > 200 ? " wide" : ""}"><div class="stage" style="--s:${size}px;--s-sm:${SHIPS[mood][2]}px">${host("mood-" + mood, { mood, size, "size-sm": SHIPS[mood][2] })}</div><div><b>${mood}</b><small>${LINE[mood]} · ${size}px · ${where}</small></div></div>`).join("")

/* Hugs on a card and on a screenshot */
const CARD = (inner, extra = "") => `<div class="card" data-hug-target ${extra}>${inner}</div>`
const SHOT = (inner) => `<div class="shot" data-hug-target>${inner}</div>`
const T = { h: "<h3>Report a bug</h3><p>What you did and what happened. About 2 minutes.</p>", mac: "<h3>As a Mac app</h3><p>Keep it in your Dock, next to your other tools.</p>", zero: `<div class="big">0</div><p>Accounts, API keys, analytics or model calls.</p>`, note: "<h3>Make the headline bigger</h3><p>⌘↵ to send now</p>" }
const HUGS = [
  ["hold", "card", "agent · 112px at 68%", CARD(T.h + host("hold-card", { mood: "idle", size: 112, hug: "hold", at: 0.68, "at-sm": 0.6, "size-sm": 104 })), 120],
  ["hold", "screenshot", "hero · 224px at 50% (edit: 140px at 74%)", SHOT(host("hold-shot", { mood: "idle", size: 224, hug: "hold", at: 0.5, "size-sm": 132 })), 170],
  ["peek", "card", "contribute · 120px at 74%", CARD(T.h + host("peek-card", { mood: "oops", size: 120, hug: "peek", at: 0.74, "size-sm": 88 })), 110],
  ["peek", "screenshot", "system · 132px at 10%", SHOT(host("peek-shot", { mood: "calm", size: 132, hug: "peek", at: 0.1, "at-sm": 0.14, "size-sm": 96 })), 90],
  ["perch", "card", "start · 120px on the top-right corner", CARD(T.mac + host("perch-card", { mood: "idle", size: 120, hug: "perch", corner: "tr", "size-sm": 88 })), 100],
  // At 62% the perched fur keeps 6px from the capture's nav labels (its feet sink 0.18s into the capture).
  ["perch", "screenshot", "canvas · 128px at 62%, looking left", SHOT(host("perch-shot", { mood: "glance", size: 128, hug: "perch", at: 0.62, "at-sm": 0.64, look: "-0.98,0.42", "size-sm": 96 })), 100],
  ["tag", "card", "notes · 120px on the top-left corner", CARD(T.note + host("tag-card", { form: "talk", mood: "note", size: 120, hug: "tag", corner: "tl", out: 0.32, "size-sm": 88 }), 'style="max-width:340px;padding-left:64px"'), 90, 80],
  ["tag", "screenshot", "notes · 88px on the top-left corner", SHOT(host("tag-shot", { form: "talk", mood: "note", size: 88, hug: "tag", corner: "tl", out: 0.32 })), 70, 64],
  ["inside", "card", "private · 96px inside the 0 fact", CARD(T.zero + host("inside-card", { mood: "sleep", size: 96, hug: "inside", "size-sm": 72 })), 30],
  ["inside", "screenshot", "72px inside the capture's corner", SHOT(host("inside-shot", { mood: "sleep", size: 72, hug: "inside" })), 30],
  ["behind", "card", "200px behind a card", CARD(T.mac + host("behind-card", { mood: "greet", size: 200, hug: "behind", at: 0.5 })), 160],
  ["behind", "screenshot", "mac · 360px behind the window", SHOT(host("behind-shot", { mood: "greet", size: 360, hug: "behind", at: 0.5, "size-sm": 200 })), 270],
  ["rise", "band", "footer · from the bottom edge, 63% shown", `<div class="footer-band" data-hug-target><p>A band of text stays clear of the coat.</p>${host("rise-card", { mood: "idle", size: 400, hug: "rise", show: 0.63, at: 0.62, "size-sm": 300 })}</div>`, 10],
  ["rise", "screenshot", "the same rise over a capture", `<div class="footer-band is-shot" data-hug-target>${host("rise-shot", { mood: "happy", size: 400, hug: "rise", show: 0.5, at: 0.5, "size-sm": 300 })}</div>`, 10],
]
/* A tag on a unit near the screen's side: under 700px wide this card sits 20px from the edge, and the tag slides along it to keep its coat 8px inside the screen */
$("[data-edge]").innerHTML = `<section class="edge"><header><b>tag · a unit near the screen's side</b><small>notes · 88px on the top-left corner, data-out 0.32</small></header>${CARD(T.note + host("tag-edge", { form: "talk", mood: "note", size: 88, hug: "tag", corner: "tl", out: 0.32 }))}</section>`
$("[data-hugs]").innerHTML = HUGS.map(([hug, on, what, body, room, left = 0]) =>
  `<section class="hug"><header><b>${hug} · ${on}</b><small>${what}</small></header><div class="room" style="--room:${room}px;padding-left:${left}px">${body}</div></section>`).join("")

/* Every size it ships at */
$("[data-sizes]").innerHTML = Object.entries(SHIPS).flatMap(([mood, [, , , sizes]]) =>
  sizes.map((size, i) => `<div class="cell${size > 200 ? " wide" : ""}" style="--h:${Math.max(150, Math.min(size, 360) + 70)}px"><div class="stage">${host(`size-${mood}-${size}-${i}`, { mood, size, form: MOODS[mood].form })}</div><div><b>${mood}</b><small>${size}px</small></div></div>`)).join("")

/* Pointer and lane demos */
$("[data-pointer]").innerHTML = [
  `<section class="hug"><header><b>Agent: a mood per beat</b><small>hold · set(), work()</small></header>
    <div class="room" style="--room:130px">${CARD("<h3>Your agent · Working</h3><p>Editing src/app/page.tsx</p>" + host("lab-agent", { mood: "idle", size: 112, hug: "hold", at: 0.68, enter: "none", "size-sm": 104 }))}</div>
    <div class="lab-controls" data-agent>${["idle", "think", "happy", "aim"].map((m) => `<button type="button" data-mood="${m}">${m}</button>`).join("")}</div></section>`,
  `<section class="hug"><header><b>Notes: a tag that glides</b><small>tag · glide(), move()</small></header>
    <div class="room" style="--room:80px;gap:24px;align-items:flex-start">${CARD("<h3>Make the headline bigger</h3>" + host("lab-notes", { form: "talk", mood: "note", size: 88, hug: "tag", corner: "tl", enter: "none" }), 'data-unit="1" style="padding-left:56px"')}${CARD("<h3>Use the brand blue</h3>", 'data-unit="2" style="padding-left:56px;margin-top:40px"')}</div>
    <div class="lab-controls" data-notes><button type="button" data-go="2">Next unit</button><button type="button" data-go="1">Back</button><button type="button" data-save>Save the note</button></div></section>`,
  `<section class="hug"><header><b>Hero: placed by a scene</b><small>place({ x, y, slope }) each frame, enter()</small></header>
    <div class="room" data-scene style="--room:200px;height:480px;align-items:flex-start;padding-top:0">
      <div class="shot" data-plane style="position:absolute;left:15%;top:190px;width:70%;transform-origin:50% 0"></div>
      ${host("lab-hero", { mood: "idle", size: 224, hug: "hold", enter: "manual", "size-sm": 132 })}
    </div>
    <div class="lab-controls"><label style="color:var(--text-2);font-size:13px">Slope <input type="range" min="-8" max="8" step="0.25" value="3.25" data-slope></label><label style="color:var(--text-2);font-size:13px">Along <input type="range" min="0.2" max="0.8" step="0.01" value="0.5" data-along></label><button type="button" data-lab-enter>Play the entrance</button></div></section>`,
  `<section class="hug"><header><b>Start: a wink on copy</b><small>perch · set("wink") on copy:done</small></header>
    <div class="room" style="--room:110px">${CARD("<h3>As a Mac app</h3><p>Keep it in your Dock.</p>" + host("lab-start", { mood: "idle", size: 120, hug: "perch", corner: "tr", enter: "none" }))}</div>
    <div class="lab-controls"><button type="button" data-copy>Copy the command</button><button type="button" data-greet>Mac: play the greeting</button></div></section>`,
].join("")

/* Cursors */
$("[data-cursors]").innerHTML = ["point", "talk"].map((form) => `<div class="cell"><div class="stage" style="position:relative"><span style="position:relative;display:block;width:1px;height:1px">${cursorMarkup(form)}<i style="position:absolute;left:-7px;top:0;width:14px;height:1px;background:#f43"></i><i style="position:absolute;left:0;top:-7px;width:1px;height:14px;background:#f43"></i></span></div><div><b>${form}</b><small>cursorMarkup("${form}")</small></div></div>`).join("")

/* Reduced-motion stills */
$("[data-reduced]").innerHTML = Object.keys(MOODS).map((mood) => `<div class="cell"><div class="stage">${host("still-" + mood, { mood, size: 96, form: MOODS[mood].form, motion: "off" })}</div><div><b>${mood}</b><small>96px, motion off</small></div></div>`).join("")

/* The giant */
const PICK = ["idle", "happy", "think", "wink", "oops", "sleep"]
$("[data-giant]").innerHTML = `<div class="giant" data-hug-target><div class="band"><b>Edit your running app like a Figma file.</b><p>Your coding agent puts every change in your source code.</p></div><div class="frame" data-frame hidden></div>${host("footer", { mood: "idle", size: 880, hug: "rise", show: 0.63, "size-sm": 440, "show-sm": 0.7 })}</div>
  <div class="lab-controls"><label style="color:var(--text-2);font-size:13px">Size <input type="range" min="480" max="960" step="10" value="880" data-lab-size> <output data-size-out>880px</output></label>
  <label style="color:var(--text-2);font-size:13px">Shown <input type="range" min="0.63" max="1" step="0.01" value="0.63" data-lab-shown></label><button type="button" data-rise>Play the rise</button>
  <span role="radiogroup" aria-label="Mood" style="display:inline-flex;gap:4px">${PICK.map((m, i) => `<button type="button" role="radio" aria-checked="${i === 0}" aria-label="${m}" data-pick="${m}" style="width:40px;height:40px;padding:0;display:grid;place-items:center">${host("pick-" + m, { mood: m, size: 32, still: true })}</button>`).join("")}</span></div>`

/* Accent switcher */
const accents = $("[data-accents]")
accents.insertAdjacentHTML("beforeend", ACCENT_COLORS.map((a, i) => `<button type="button" aria-pressed="${i === 0}" data-hex="${a.hex}"><i style="background:${a.hex}"></i>${a.name}</button>`).join(""))
accents.addEventListener("click", (e) => {
  const b = e.target.closest("button[data-hex]")
  if (!b) return
  for (const x of accents.querySelectorAll("button")) x.setAttribute("aria-pressed", String(x === b))
  applyAccent(b.dataset.hex)
  document.documentElement.style.setProperty("--accent-ring", b.dataset.hex)
})

initAvatars()

/* Wiring, as a section script would */
ready("lab-agent").then((a) => {
  $("[data-agent]").addEventListener("click", (e) => {
    const m = e.target.closest("button")?.dataset.mood
    if (!m) return
    a.set(m)
    a.work(m === "think")
    if (m === "happy") a.move()
    for (const b of $("[data-agent]").children) b.setAttribute("aria-pressed", String(b.dataset.mood === m))
  })
})
ready("lab-notes").then((a) => {
  $("[data-notes]").addEventListener("click", (e) => {
    const b = e.target.closest("button")
    if (!b) return
    if (b.dataset.go) a.glide($(`[data-unit="${b.dataset.go}"]`), { corner: "tl" })
    if (b.hasAttribute("data-save")) a.move()
  })
})
ready("lab-start").then((a) => {
  let timer
  $("[data-copy]").addEventListener("click", () => {
    a.set("wink") // the page: on copy:done
    clearTimeout(timer)
    timer = setTimeout(() => a.set("idle"), 1800) // the page: on copy:reset
  })
})
ready("behind-shot").then((a) => $("[data-greet]").addEventListener("click", () => a.greeting()))

// The hero's scene: the plane turns; the avatar's hold follows its top edge every frame.
ready("lab-hero").then((a) => {
  const scene = $("[data-scene]")
  const plane = $("[data-plane]", scene)
  const slope = $("[data-slope]")
  const along = $("[data-along]")
  const update = () => {
    const deg = +slope.value
    plane.style.transform = `rotate(${deg}deg)`
    const w = plane.offsetWidth
    const t = +along.value
    // The plane's top edge, turned about its top middle: the point at `t` along it.
    const r = (deg * Math.PI) / 180
    const dx = (t - 0.5) * w
    a.place({ x: plane.offsetLeft + w / 2 + dx * Math.cos(r), y: plane.offsetTop + dx * Math.sin(r), slope: deg })
  }
  slope.addEventListener("input", update)
  along.addEventListener("input", update)
  addEventListener("resize", update)
  update()
  $("[data-lab-enter]").addEventListener("click", () => {
    a.show(0)
    requestAnimationFrame(() => (a.show(1), a.enter()))
  })
  new IntersectionObserver(([e], o) => e.isIntersecting && (o.disconnect(), a.enter()), { threshold: 0.6 }).observe(scene)
})

// The giant: size, shown, mood; the frame follows the coat's drawn bounds.
ready("footer").then((a) => {
  const box = $(".giant")
  const frame = $("[data-frame]")
  // The coat's drawn bounds plus 8px, never closer than 16px to the sides of the screen or
  // of this box (the lab's stand-in for the footer, which spans the screen on the page).
  const drawFrame = () => {
    const b = a.bounds()
    const r = box.getBoundingClientRect()
    if (!b) return
    const vw = document.documentElement.clientWidth
    const x = r.left + box.clientLeft
    const left = Math.max(16, r.left + 16, b.left - 8) - x
    const right = Math.min(vw - 16, r.right - 16, b.right + 8) - x
    Object.assign(frame.style, { left: left + "px", top: b.top - r.top - box.clientTop - 8 + "px", width: right - left + "px", height: b.height + 16 + "px" })
    frame.hidden = false
  }
  requestAnimationFrame(drawFrame)
  // The size control takes the size the giant ships at: data-size, or data-size-sm under 700px.
  const size = $("[data-lab-size]")
  const phone = matchMedia("(max-width: 699px)")
  const sizeRange = () => {
    const [min, max] = phone.matches ? [240, 480] : [480, 960]
    Object.assign(size, { min, max })
    size.value = a.size
    $("[data-size-out]").textContent = a.size + "px"
  }
  sizeRange()
  phone.addEventListener("change", () => setTimeout(() => (sizeRange(), shownRange(), drawFrame()), 0))
  let regrow
  size.addEventListener("input", () => {
    a.resize(+size.value, { live: true })
    $("[data-size-out]").textContent = size.value + "px"
    frame.hidden = true
    clearTimeout(regrow)
    regrow = setTimeout(() => (a.resize(+size.value), shownRange(), requestAnimationFrame(drawFrame)), 150)
  })
  // Shown starts at the kit's floor: below it an eye would sit under the bottom edge.
  const shown = $("[data-lab-shown]")
  const shownRange = () => {
    shown.min = a.showFloor().toFixed(2)
    shown.value = Math.max(+shown.min, +shown.value)
    a.show(+shown.value)
  }
  shownRange()
  shown.addEventListener("input", () => (a.show(+shown.value), drawFrame()))
  // The footer's entrance, scroll-linked there: from 25% shown to the rest, eased out.
  $("[data-rise]").addEventListener("click", () => {
    const from = 0.25
    const to = +shown.value
    const t0 = performance.now()
    frame.hidden = true
    const step = (now) => {
      const p = Math.min(1, (now - t0) / 900)
      a.show(from + (to - from) * (1 - Math.pow(1 - p, 3)))
      if (p < 1) requestAnimationFrame(step)
      else drawFrame()
    }
    requestAnimationFrame(step)
  })
  document.querySelector("[role=radiogroup]").addEventListener("click", (e) => {
    const b = e.target.closest("[data-pick]")
    if (!b) return
    for (const x of b.parentElement.children) x.setAttribute("aria-checked", String(x === b))
    a.set(b.dataset.pick)
  })
})
