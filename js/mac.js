// Dezzi in your Dock (#mac): the greeting avatar rises smoothly with scroll
// from behind the Mac window's top edge, reaching full height well before the
// window passes mid-screen so a visitor never scrolls past it while small. Once
// it reaches full height, it plays two blinks and the Mac arrow opens the
// recent row's More menu (marketing-site, not running) and rests on Start
// server, once. Under reduced motion or no script, both rest in their final
// frame immediately.
import { ready } from "../avatar/index.js"

const FROM = 0.28 // already peeking as the window enters the lower viewport
const REST = 0.835 // full greeting height above the window edge
const BLINKS_MS = 560

// The Mac's own arrow (the start screen is not the editor, so not the avatar
// cursor), tip at (5, 3) of its 32px box: 32 capture px, 12px at the least.
const ARROW = `<svg viewBox="0 0 32 32"><path d="M5 3v21.5l5.2-5 3.6 7.8 3.4-1.5-3.5-7.6H21z" fill="#0b0b0c" stroke="#fff" stroke-width="1.5" stroke-linejoin="round"/></svg>`

// Places are px of the 1024px capture: the empty window right of the card,
// the recent row's More button, then inside Start server past its text. The
// menu crop shows Start server lit, as the product focuses the first item on
// open. Travel uses the stage kit's storytelling curve; the menu opens as fast
// as the product's.
const CSS = `
#mac [data-menu=closed] .mac-menu { opacity: 0 }
#mac .mac-menu { transition: opacity 120ms var(--ease-out) }
#mac .mac-view .mac-lift > .mac-cursor {
  --u: calc(100cqw / 1024); left: calc(var(--x) * var(--u)); top: calc(var(--y) * var(--u)); width: var(--cs);
}
#mac .mac-cursor {
  --cs: max(12px, calc(32 * var(--u))); height: var(--cs);
  margin: calc(var(--cs) * -3 / 32) 0 0 calc(var(--cs) * -5 / 32); transform-origin: 15.6% 9.4%;
  opacity: 0; transition: opacity 200ms var(--ease-out), left 700ms cubic-bezier(0.45, 0, 0.1, 1), top 700ms cubic-bezier(0.45, 0, 0.1, 1), scale 90ms var(--ease-out);
}
#mac .mac-cursor svg { display: block; width: 100%; height: 100% }
#mac [data-cursor=start] .mac-cursor { --x: 836; --y: 396 }
#mac [data-cursor=more] .mac-cursor { --x: 724; --y: 332 }
#mac [data-cursor=item] .mac-cursor { --x: 676; --y: 369; transition-duration: 200ms, 560ms, 560ms, 90ms }
#mac [data-cursor-on] .mac-cursor { opacity: 1 }
#mac [data-cursor-press] .mac-cursor { scale: 0.88 }
`

// The click, in ms from its start.
const BEAT = [
  [40, (w) => (w.dataset.cursorOn = "")], // fades in a frame after it shows
  [260, (w) => (w.dataset.cursor = "more")], // 700ms to the More button
  [1000, (w) => (w.dataset.cursorPress = "")],
  [1090, (w) => (delete w.dataset.cursorPress, delete w.dataset.menu)], // opens on release
  [1560, (w) => (w.dataset.cursor = "item")], // 560ms to Start server, lit since the menu opened
]

export function setup(root, ctx) {
  const win = root.querySelector(".mac-window")
  const lift = win?.querySelector(".mac-lift")
  if (!win) return
  const timers = []
  const later = (ms, fn) => timers.push(setTimeout(fn, ms))
  const animate = Boolean(lift) && !ctx.reduced.matches
  if (animate) {
    const style = document.createElement("style")
    style.textContent = CSS
    document.head.append(style)
    win.dataset.menu = "closed"
  }

  // The click waits until the whole menu's place is in view, so a visitor who
  // stops with only the window's top on screen sees the chooser at rest and
  // the click plays when they scroll on.
  let io = null
  const inView = (el) =>
    new Promise((resolve) => {
      io = new IntersectionObserver((entries) => {
        if (entries.some((e) => e.intersectionRatio >= 0.98)) io.disconnect(), resolve()
      }, { threshold: [0.98] })
      io.observe(el)
    })

  const click = () => {
    if (ctx.reduced.matches) return
    const cursor = document.createElement("span")
    cursor.className = "mac-cursor"
    cursor.innerHTML = ARROW
    win.dataset.cursor = "start"
    lift.append(cursor)
    for (const [ms, step] of BEAT) later(ms, () => step(win))
  }

  let avatar = null
  let shown = -1
  let greeted = false

  const target = (top = win.getBoundingClientRect().top, vh = window.innerHeight) => {
    if (ctx.reduced.matches) return REST
    const p = ctx.easeOut(ctx.range(top, 1.08 * vh, 0.56 * vh))
    return FROM + (REST - FROM) * p
  }

  const update = (rect = win.getBoundingClientRect(), vh = window.innerHeight) => {
    if (!avatar) return
    const f = target(rect.top, vh)
    if (Math.abs(f - shown) > 0.0005) {
      shown = f
      avatar.show(f)
    }
    if (!greeted && f >= REST - 0.04) {
      greeted = true
      if (animate && !ctx.reduced.matches) {
        avatar.greeting(true)
        later(BLINKS_MS, () => inView(lift.querySelector(".mac-menu")).then(click))
      }
    }
  }

  ctx.addScene(win, update)
  ready("mac").then((a) => {
    avatar = a
    update()
    ctx.requestTick()
  })

  // Reduced motion turned on part way: the rest frame, full avatar, menu open, no cursor.
  const rest = () => {
    if (!ctx.reduced.matches) return
    timers.forEach(clearTimeout)
    io?.disconnect()
    for (const key of ["menu", "cursor", "cursorOn", "cursorPress"]) delete win.dataset[key]
    lift?.querySelector(".mac-cursor")?.remove()
    if (avatar) avatar.show((shown = REST))
  }
  ctx.reduced.addEventListener?.("change", rest)

  return {
    destroy: () => {
      timers.forEach(clearTimeout)
      io?.disconnect()
      ctx.reduced.removeEventListener?.("change", rest)
    },
  }
}
