// The shared runtime. createCore() builds the `ctx` every section's
// setup(root, ctx) receives; js/README.md documents each field.

export const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value))
export const range = (value, start, end) => clamp((value - start) / (end - start))
export const lerp = (a, b, t) => a + (b - a) * t
export const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
export const easeOut = (t) => 1 - (1 - t) ** 3
export const $ = (selector, scope = document) => scope.querySelector(selector)
export const $$ = (selector, scope = document) => [...scope.querySelectorAll(selector)]

/** A pinned track's tabs and their weights (data-weights on its tablist, one number per tab; default 1 each). */
export function trackShape(track) {
  const list = $('[role="tablist"]', track)
  const tabs = $$('[role="tab"]', track)
  const beats = Number(track.dataset.stageBeats) || 0
  const weights = (list?.dataset.weights || "").split(/\s+/).map(Number).filter((n) => n > 0)
  while (weights.length < tabs.length) weights.push(1)
  const total = tabs.length ? weights.slice(0, tabs.length).reduce((a, b) => a + b, 0) : 1
  // A weighted tab counts as that many stretches; a track with no tabs may
  // ask for more (data-stage-stretches).
  const stretches = tabs.length ? total : Number(track.dataset.stageStretches) || beats + 1
  return { list, tabs, beats, weights, total, stretches }
}

/** Sets --tabs on every [data-tabs] track under `scope`. The entry runs it before any section script. */
export function sizeTracks(scope = document) {
  for (const track of $$("[data-tabs]", scope)) track.style.setProperty("--tabs", trackShape(track).stretches)
}

// The product's eight accents in its order, from the Dezzi app:
// `ACCENT_COLORS` in src/core/accent-colors.ts (id, name, hex) and the `dark`
// entry of `ACCENT_SETS` in src/core/tokens.ts: ring -> --accent,
// fill -> --accent-fill, on -> --accent-on, text -> --accent-text (4.5:1 or
// more on #000 in all eight).
export const ACCENTS = [
  ["indigo", "Indigo", "#4a5df9", "#798cff", "#4a5df9", "#ffffff", "#90a3ff"],
  ["red", "Red", "#ff4d3d", "#fd6251", "#e12b20", "#ffffff", "#ff8271"],
  ["orange", "Orange", "#ff8a1f", "#ff8a1f", "#ff8a1f", "#0c1014", "#fe8c2a"],
  ["yellow", "Yellow", "#f5b700", "#f5b700", "#f5b700", "#0c1014", "#f5b700"],
  ["green", "Green", "#1fb86a", "#1fb86a", "#1fb86a", "#0c1014", "#2abe6f"],
  ["teal", "Teal", "#12a5b8", "#12a5b8", "#12a5b8", "#0c1014", "#32b6c9"],
  ["violet", "Violet", "#8b5cf6", "#a081fd", "#8656f0", "#ffffff", "#ae98fd"],
  ["pink", "Pink", "#f0489b", "#fe55a7", "#d72d86", "#ffffff", "#fd7bb4"],
].map(([id, name, hex, ring, fill, on, text]) => Object.freeze({ id, name, hex, ring, fill, on, text }))

/** `applyAccent(hex)` is the avatar kit's; every accent set calls it. */
export function createCore({ applyAccent = () => {} } = {}) {
  const reducedQuery = window.matchMedia("(prefers-reduced-motion: reduce)")
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)")

  // On a change, sections' listeners run before anything is measured again.
  const motionListeners = new Set()
  const reduced = {
    get matches() { return reducedQuery.matches },
    get media() { return reducedQuery.media },
    addEventListener(type, fn) { if (type === "change") motionListeners.add(fn) },
    removeEventListener(type, fn) { if (type === "change") motionListeners.delete(fn) },
    query: reducedQuery, // the real MediaQueryList, for code that needs one (backgrounds.js)
  }

  const scenes = new Map() // element -> { update, active }
  const frameHooks = []
  let ticking = false

  const sceneObserver = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const scene = scenes.get(entry.target)
      if (!scene) continue
      scene.active = entry.isIntersecting
      // One last frame on leaving, so a scene rests at its start or end.
      if (!scene.active && !reducedQuery.matches) scene.update(entry.target.getBoundingClientRect(), window.innerHeight)
    }
    requestTick()
  }, { rootMargin: "25% 0px 25% 0px" })

  function addScene(element, update) {
    if (!element) return
    scenes.set(element, { update, active: false })
    sceneObserver.observe(element)
  }

  function requestTick() {
    if (ticking) return
    ticking = true
    requestAnimationFrame(tick)
  }

  function tick() {
    ticking = false
    const vh = window.innerHeight
    for (const hook of frameHooks) hook(vh)
    if (reducedQuery.matches) return
    for (const [element, scene] of scenes) if (scene.active) scene.update(element.getBoundingClientRect(), vh)
  }

  const arrivals = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue
      arrivals.unobserve(entry.target)
      entry.target.classList.add("is-in")
      entry.target.dispatchEvent(new CustomEvent("arrive"))
    }
  }, { threshold: 0.2, rootMargin: "0px 0px -8% 0px" })

  const onArrive = (element, run) => {
    if (!element) return
    element.addEventListener("arrive", run, { once: true })
    arrivals.observe(element)
  }

  const measures = []
  function measure() {
    for (const fn of measures) fn()
    requestTick()
  }

  const root = document.documentElement.style
  const accentListeners = new Set()
  let accent = ACCENTS[0]
  // An id, an index, or one of an accent's own colors.
  const findAccent = (key) => {
    if (typeof key === "number") return ACCENTS[key] ?? null
    const text = String(key ?? "").trim().toLowerCase()
    return ACCENTS.find((a) => a.id === text || a.hex === text || a.ring === text) ?? null
  }
  function setAccent(key) {
    const next = findAccent(key)
    if (!next) return accent
    accent = next
    root.setProperty("--accent", next.ring)
    root.setProperty("--accent-fill", next.fill)
    root.setProperty("--accent-on", next.on)
    root.setProperty("--accent-text", next.text)
    root.setProperty("--accent-glow", `color-mix(in srgb, ${next.ring} 18%, transparent)`)
    // backgrounds.js retints the WebGL blinds on this event: [ink, fill].
    dispatchEvent(new CustomEvent("accent", { detail: [next.ring, next.fill] }))
    try {
      applyAccent(next.hex)
    } catch (error) {
      console.warn("Avatar accent off:", error)
    }
    for (const fn of accentListeners) fn(next)
    return accent
  }

  const ctx = {
    reduced,
    finePointer,
    clamp, range, lerp, easeOut, easeInOut, $, $$,
    addScene,
    requestTick,
    everyFrame: (fn) => frameHooks.push(fn),
    onArrive,
    measure,
    onMeasure: (fn) => measures.push(fn),
    accent: {
      list: ACCENTS,
      get: () => accent,
      set: setAccent,
      onChange: (fn) => (accentListeners.add(fn), () => accentListeners.delete(fn)),
    },
    avatar: () => null, // replaced by the entry with the avatar kit's lookup
  }

  // Each heading word lights as it rises, later the further right it sits.
  const headings = []

  function setupHeadings(scope) {
    for (const heading of $$("h2:not(.visually-hidden)", scope)) {
      splitWords(heading)
      const words = $$(".w", heading)
      const entry = { heading, marks: [] }
      entry.measure = () => {
        const box = heading.getBoundingClientRect()
        entry.marks = words.map((word) => {
          const r = word.getBoundingClientRect()
          return { word, y: r.top + r.height / 2 - box.top, x: (r.left - box.left) / Math.max(1, box.width), lit: -1 }
        })
      }
      entry.measure()
      headings.push(entry)
      addScene(heading, (rect, vh) => {
        for (const mark of entry.marks) {
          const start = vh * (1 - 0.06 * mark.x)
          const end = vh * (0.86 - 0.06 * mark.x)
          const lit = Math.round(range(rect.top + mark.y, start, end) * 100) / 100
          if (lit === mark.lit) continue
          mark.lit = lit
          mark.word.style.setProperty("--lit", lit)
        }
      })
    }
  }

  function setupReveals(scope) {
    for (const element of $$("[data-rise]", scope)) onArrive(element, () => {})
    for (const list of $$("[data-reveal]", scope)) onArrive(list, () => {})
  }

  function setupGlow(scope) {
    if (!finePointer.matches || reducedQuery.matches) return
    for (const frame of $$("[data-glow]", scope)) {
      let pending = false
      let last = null
      frame.addEventListener("pointermove", (event) => {
        last = event
        if (pending) return
        pending = true
        requestAnimationFrame(() => {
          pending = false
          const rect = frame.getBoundingClientRect()
          frame.style.setProperty("--x", `${last.clientX - rect.left}px`)
          frame.style.setProperty("--y", `${last.clientY - rect.top}px`)
        })
      })
      frame.addEventListener("pointerenter", () => frame.classList.add("is-lit"))
      frame.addEventListener("pointerleave", () => frame.classList.remove("is-lit"))
    }
  }

  function setupCopy(scope) {
    for (const button of $$("[data-copy]", scope)) {
      const label = button.getAttribute("aria-label")
      let reset = 0
      button.addEventListener("click", async () => {
        const code = button.closest("[data-copy-root]")?.querySelector("code")
        if (!code && !button.dataset.copyText) return
        // Comment lines are for reading, not for pasting into a shell.
        const lines = code ? $$(".t-cmd", code).map((line) => line.textContent) : []
        const text = button.dataset.copyText ?? (lines.length ? lines.join("\n") : code.textContent.split("\n").filter((line) => !line.trim().startsWith("#")).join("\n").trim())
        if (!(await copyText(text))) return
        // copy:done and copy:reset bubble, so a section can answer a copy.
        const again = button.classList.contains("is-copied")
        button.classList.add("is-copied")
        button.setAttribute("aria-label", "Copied")
        if (!again) button.dispatchEvent(new CustomEvent("copy:done", { bubbles: true, detail: { text } }))
        clearTimeout(reset)
        reset = setTimeout(() => {
          button.classList.remove("is-copied")
          button.setAttribute("aria-label", label)
          button.dispatchEvent(new CustomEvent("copy:reset", { bubbles: true }))
        }, 1600)
      })
    }
  }

  /** Everything above, for the markup under `scope`: run once, by the entry. */
  let sharedOnce = false
  function setupShared(scope = document) {
    if (!sharedOnce) measures.push(() => { for (const entry of headings) entry.measure() })
    sharedOnce = true
    setupHeadings(scope)
    setupReveals(scope)
    setupGlow(scope)
    setupCopy(scope)
  }

  reducedQuery.addEventListener("change", (event) => {
    for (const fn of motionListeners) fn(event)
    if (reducedQuery.matches) {
      for (const entry of headings) for (const mark of entry.marks) {
        mark.word.style.removeProperty("--lit")
        mark.lit = -1
      }
    }
    measure()
  })
  // Focus moved by Tab scrolls at once, so its ring is never off screen
  // (WCAG 2.4.7); a pointer or wheel gives in-page links their glide back.
  const html = document.documentElement
  addEventListener("keydown", (event) => { if (event.key === "Tab") html.style.scrollBehavior = "auto" }, true)
  const glide = () => html.style.removeProperty("scroll-behavior")
  addEventListener("pointerdown", glide, true)
  addEventListener("wheel", glide, { capture: true, passive: true })
  window.addEventListener("scroll", requestTick, { passive: true })
  window.addEventListener("resize", measure)
  document.fonts?.ready.then(measure)

  // Every load starts in Indigo (the :root tokens).
  setAccent(0)

  return { ctx, setupShared }
}

/** Wraps each word of a heading so it can brighten on its own beat. */
export function splitWords(heading) {
  let index = 0
  const walk = (node) => {
    for (const child of [...node.childNodes]) {
      if (child.nodeType === Node.TEXT_NODE) {
        const fragment = document.createDocumentFragment()
        for (const part of child.textContent.split(/(\s+)/)) {
          if (!part) continue
          if (/^\s+$/.test(part)) {
            fragment.append(part)
            continue
          }
          const word = document.createElement("span")
          word.className = "w"
          word.style.setProperty("--i", index++)
          word.textContent = part
          fragment.append(word)
        }
        child.replaceWith(fragment)
      } else if (child.nodeType === Node.ELEMENT_NODE && child.tagName !== "KBD") {
        walk(child)
      }
    }
  }
  walk(heading)
  heading.classList.add("words")
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const area = document.createElement("textarea")
    area.value = text
    area.setAttribute("readonly", "")
    area.style.cssText = "position:fixed;opacity:0;pointer-events:none"
    document.body.append(area)
    area.select()
    const ok = document.execCommand("copy")
    area.remove()
    return ok
  }
}
