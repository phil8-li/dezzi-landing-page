// The board (#canvas): no tabs; its pinned scroll walks the board stage's two
// beats. The avatar perched on the board looks across the pages; when a page
// opens back to live, its eyes end on the opened page's middle.
//
// The track is walked here rather than by ctx.tabs, whose no-tab mode first
// holds the opening still for a whole share of the pinned scroll. That still
// is the live editor the visitor already sees while the section scrolls in,
// so held after the pin it read as a stuck screen. Here the zoom out to the
// board starts the moment the stage pins, and each beat owns a stretch of
// scroll by its weight, as a weighted tab does. The fragment's
// data-stage-stretches is the weights' sum, so the page's height is right
// before this script arrives.

const ACROSS = [-0.98, 0.42] // data-look in the fragment
const WEIGHTS = [1.5, 1] // Board (the key gesture), Live

export function setup(root, ctx) {
  const stageRoot = root.querySelector("[data-stage]")
  const track = root.querySelector("[data-tabs]")
  const total = WEIGHTS.reduce((a, b) => a + b, 0)

  // The beat the scroll asks for; the stage takes it once it has mounted.
  let want = ctx.reduced.matches ? 0 : -1
  let handle = null
  const show = (beat) => {
    if (beat === want) return
    want = beat
    handle?.set(beat)
  }
  if (stageRoot) {
    ctx.stage(stageRoot).then((h) => {
      handle = h
      // Mounted on the opening still: land on the beat the scroll reached
      // meanwhile at its rest, as the shared switcher does.
      if (h && want !== -1) h.set(want, { instant: true })
    })
  }

  if (track) {
    ctx.addScene(track, (rect, vh) => {
      const raw = -rect.top / Math.max(1, rect.height - vh)
      // Until the stage pins it rests on the opening still.
      if (raw < 0) return show(-1)
      const at = ctx.clamp(raw) * total
      let beat = 0
      let end = WEIGHTS[0]
      while (beat < WEIGHTS.length - 1 && at >= end) end += WEIGHTS[++beat]
      show(beat)
    })
  }
  // With reduced motion nothing pins and the board rests on its first beat,
  // the frame its poster shows.
  const mode = () => { if (ctx.reduced.matches) show(0) }
  ctx.reduced.addEventListener("change", mode)

  const view = root.querySelector(".frame-view")
  let beat = -1
  const gaze = () => {
    const a = ctx.avatar("canvas")
    if (!a) return
    if (beat === 1 && view) a.look(view)
    else a.gaze(...ACROSS)
  }
  root.addEventListener("stage:beat", (event) => { beat = event.detail; gaze() })
  root.addEventListener("avatar:ready", gaze)
}
