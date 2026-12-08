// Stages and the tab switcher, shared by the feature sections.
//
// Each [data-stage] is a hand-built demo (stages/<name>.js, see
// stages/README.md) with numbered beats: set(k) from k - 1 plays beat k's
// gesture, any other change jumps to its rest. A section mounts its stage with
// ctx.stage(root) when its script arrives, which is when the section comes
// within one screen; until then, and without script, its poster shows the
// payoff. The page keeps the beat it wants for each stage, so a beat chosen
// before the module arrives is the one it mounts on.
//
// ctx.tabs(track) is the pinned track: every tab owns a stretch of scroll,
// scrolling walks the tabs and their stage's beats, and choosing a tab scrolls
// to its stretch. The entry loads this module with the first section script,
// so it is not part of the first view; the tracks' heights are set up front by
// sizeTracks() in js/core.js, so the page is as tall before it arrives as after.

import { $, $$, clamp, easeInOut, range, trackShape } from "./core.js"

/* ---------- Tabs: the pill and the keys every tab set shares ---------- */

function movePill(pill, tab, animate, reduced) {
  if (!pill || !tab) return
  pill.classList.toggle("no-motion", !animate || reduced.matches)
  pill.style.transform = `translate(${tab.offsetLeft}px, ${tab.offsetTop}px) scaleX(${tab.offsetWidth / 100})`
  pill.style.height = `${tab.offsetHeight}px`
}

/** On a narrow screen the tab row scrolls; keep the chosen tab in view. */
function centerTab(tab, reduced) {
  const list = tab.parentElement
  if (list.scrollWidth > list.clientWidth) list.scrollTo({ left: tab.offsetLeft - (list.clientWidth - tab.offsetWidth) / 2, behavior: reduced.matches ? "instant" : "smooth" })
}

/** Scrolls to a share of a pinned track, after its lead-in. Pinned, the stage
 *  holds still and only the tab changes, so jump; from outside, travel there. */
function scrollTrack(track, share, lead = 0) {
  const rect = track.getBoundingClientRect()
  const pinned = rect.top <= 1 && rect.bottom >= window.innerHeight - 1
  window.scrollTo({ top: rect.top + window.scrollY + lead + (track.offsetHeight - window.innerHeight - lead) * share, behavior: pinned ? "instant" : "smooth" })
}

/** Click to choose; arrows, Home and End move along the tablist. */
function tabKeys(tabs, current, choose) {
  tabs.forEach((node, i) => {
    node.addEventListener("click", () => choose(i))
    node.addEventListener("keydown", (event) => {
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key]
      const to = step ? current() + step : { Home: 0, End: tabs.length - 1 }[event.key]
      if (to === undefined) return
      event.preventDefault()
      choose((to + tabs.length) % tabs.length, { focus: true })
    })
  })
}

/** ctx.stage and ctx.tabs, bound to the page's runtime. */
export function createStages(ctx) {
  const { reduced } = ctx
  const stages = new Map() // root -> { stage, wanted, shown, ready }
  let stageSheets = null

  const sheetLoaded = (link) =>
    link.sheet ? Promise.resolve() : new Promise((resolve) => {
      link.addEventListener("load", resolve, { once: true })
      link.addEventListener("error", resolve, { once: true })
    })

  /** The kit's two sheets, once, before the first stage mounts. */
  function loadStageSheets() {
    stageSheets ??= Promise.all(["stagekit.css", "look-dezzi.css"].map((name) => {
      const link = document.createElement("link")
      link.rel = "stylesheet"
      link.href = new URL(`../stages/${name}`, import.meta.url).href
      document.head.append(link)
      return sheetLoaded(link)
    }))
    return stageSheets
  }

  const entryFor = (root) => {
    if (!stages.has(root)) stages.set(root, { stage: null, wanted: -1, shown: null, ready: null })
    return stages.get(root)
  }

  function setStage(root, beat) {
    const entry = entryFor(root)
    if (entry.wanted === beat) return
    entry.wanted = beat
    if (entry.stage && entry.shown !== beat) {
      entry.shown = beat
      entry.stage.set(beat)
    }
  }

  async function mountStage(root) {
    const entry = entryFor(root)
    try {
      const [mod] = await Promise.all([import(`../stages/${root.dataset.stage}.js`), loadStageSheets()])
      entry.stage = mod.mount(root)
      // The drawn buttons and fields are a picture of the editor, not controls:
      // they take no focus or clicks, and the root's aria-label speaks for them.
      const scene = root.querySelector(":scope > .sk-scene")
      if (scene) scene.inert = true
      entry.shown = entry.wanted
      entry.stage.set(entry.wanted, { instant: true })
      // The module links its own sheet; the poster stays until that has applied,
      // so the swap is never to an unstyled scene.
      const pending = $$('link[rel="stylesheet"]').filter((link) => !link.sheet)
      await Promise.race([Promise.all(pending.map(sheetLoaded)), new Promise((r) => setTimeout(r, 3000))])
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
      root.classList.add("is-mounted")
      const poster = root.parentElement.querySelector(":scope > .stage-poster")
      if (poster) poster.hidden = true
      return handleFor(root)
    } catch (error) {
      console.warn(`Stage ${root.dataset.stage} off:`, error) // the poster stays
      return null
    }
  }

  // The stage's own handle, with set() going through the page's wanted beat.
  const handleFor = (root) => {
    const entry = entryFor(root)
    return {
      set: (beat, options) => (options?.instant ? ((entry.wanted = entry.shown = beat), entry.stage.set(beat, options)) : setStage(root, beat)),
      play: () => entry.stage.play?.(),
      pause: () => entry.stage.pause?.(),
      destroy: () => entry.stage.destroy?.(),
      get module() { return entry.stage },
    }
  }

  /** Mounts the stage named by root.dataset.stage, once; resolves to its handle, or null if it failed. */
  function stage(root) {
    const entry = entryFor(root)
    entry.ready ??= mountStage(root)
    return entry.ready
  }

  /* ---------- Feature tracks: scroll walks the tabs, and the tabs move the scroll ---------- */

  // Each feature section sits in a pinned track where every tab owns a
  // stretch of scroll: scrolling advances the tab, the pill and the stage's
  // beat, and the chosen tab fills as its stretch runs out. Choosing a tab
  // scrolls to its stretch, so the scroll position and the selection never
  // disagree. Until the stage pins it rests on its opening still, so the first
  // beat's gesture plays where it can be seen. A track with no tabs
  // (data-stage-beats="N") walks the opening still and then N beats. With
  // reduced motion the tracks do not pin and the tabs are plain tabs.
  function tabs(track, { onChange } = {}) {
    const switcher = $("[data-switcher]", track)
    const pill = $(".switcher-pill", track)
    const root = $("[data-stage]", track)
    const view = root?.closest(".frame-view")
    const { list, tabs, beats, weights, total, stretches } = trackShape(track)
    let index = 0
    track.style.setProperty("--tabs", stretches)
    const scrolled = () => !reduced.matches
    // A lead-in (data-lead, in vh) before the first tab: the hero's hand-off.
    const leadIn = () => ((Number(track.dataset.lead) || 0) / 100) * window.innerHeight
    const show = (beat) => root && setStage(root, beat)

    const placePill = (animate) => movePill(pill, tabs[index], animate, reduced)

    const select = (next, { focus = false } = {}) => {
      if (!tabs.length) return
      const before = index
      index = clamp(next, 0, tabs.length - 1)
      tabs.forEach((tab, i) => {
        tab.setAttribute("aria-selected", String(i === index))
        tab.tabIndex = i === index ? 0 : -1
        if (i !== index) tab.style.removeProperty("--fill")
      })
      view?.setAttribute("aria-labelledby", tabs[index].id)
      if (focus) tabs[index].focus({ preventScroll: true })
      placePill(true)
      // When the page scroll drives the tabs, slide() keeps the tab in view
      // and the scene sets the beat.
      if (!scrolled()) {
        centerTab(tabs[index], reduced)
        show(index)
      }
      if (index !== before) onChange?.(index)
    }

    /** Selects a tab; on a scroll-driven set, by scrolling to its stretch. */
    const choose = (next, options) => {
      const target = clamp(next, 0, tabs.length - 1)
      select(target, options)
      if (scrolled()) scrollTrack(track, (weights.slice(0, target).reduce((a, b) => a + b, 0) + 0.04) / total, leadIn())
    }

    tabKeys(tabs, () => index, choose)

    // A row too wide for the screen scrolls sideways. It follows the page
    // scroll: as a tab's stretch runs out, the row slides the next one in.
    const center = (tab) => tab.offsetLeft + tab.offsetWidth / 2
    const slide = (fill) => {
      if (!list || list.scrollWidth <= list.clientWidth + 1) return
      const from = center(tabs[index])
      const to = center(tabs[Math.min(index + 1, tabs.length - 1)])
      list.scrollLeft = from + (to - from) * easeInOut(range(fill, 0.55, 1)) - list.clientWidth / 2
    }
    // Fade only the edges that have more tabs past them.
    const fade = () => {
      if (!list) return
      const max = list.scrollWidth - list.clientWidth
      list.style.setProperty("--fade-l", list.scrollLeft > 1 ? "24px" : "0px")
      list.style.setProperty("--fade-r", list.scrollLeft < max - 1 ? "24px" : "0px")
    }
    list?.addEventListener("scroll", fade, { passive: true })
    window.addEventListener("resize", fade)
    fade()

    ctx.addScene(track, (rect, vh) => {
      const lead = leadIn()
      const raw = (-rect.top - lead) / Math.max(1, rect.height - vh - lead)
      const p = clamp(raw)
      if (!tabs.length) {
        show(clamp(Math.floor(p * (beats + 1)) - 1, -1, beats - 1))
        return
      }
      // A tab's stretch of the track is its weight's share, so a beat whose
      // gesture needs reading time holds the screen longer.
      const stop = (i) => weights.slice(0, i).reduce((a, b) => a + b, 0) / total
      let next = 0
      while (next < tabs.length - 1 && p >= stop(next + 1)) next++
      if (next !== index) select(next)
      show(raw < 0 ? -1 : index)
      const fill = clamp((p - stop(index)) / (weights[index] / total))
      tabs[index].style.setProperty("--fill", fill.toFixed(3))
      slide(fill)
    })

    const mode = () => {
      switcher?.classList.toggle("is-scrolling", scrolled() && tabs.length > 0)
      // Unpinned, the chosen tab's rest shows (the first tab's on load); the
      // board, with no tabs, rests on its first beat, the frame its poster shows.
      if (!scrolled()) show(tabs.length ? index : 0)
    }
    mode()
    reduced.addEventListener("change", mode)
    placePill(false)
    window.addEventListener("resize", () => placePill(false))
    document.fonts?.ready.then(() => placePill(false))

    return {
      get index() { return index },
      choose,
    }
  }

  return { stage, tabs }
}
