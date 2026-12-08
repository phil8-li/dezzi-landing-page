// Design like Figma (#edit): four tabs walked by scroll, over the edit stage,
// and the avatar holding the capture's top edge (the hero's, handed over).

// Where the avatar's eyes rest in each beat, in the rig's units: the
// headline, the Spacing box, the color popover, the top ruler.
const GAZE = [[-0.95, 0.3], [0.5, 0.9], [0.4, 0.9], [-0.9, 0.5]]

export function setup(root, ctx) {
  const stage = root.querySelector("[data-stage]")
  // The frame's height is the stage's once it swaps in; the pinned stage
  // centers its column on that height, so the hero re-measures where this
  // frame sits before its mock lands on it (js/top.js, handOff).
  if (stage) ctx.stage(stage).then((handle) => handle && ctx.measure())
  const track = root.querySelector("[data-tabs]")
  if (!track) return

  // The avatar arrives idle (the hero's mood, so the hand-off shows nothing),
  // turns to aim when the first beat starts, and back to idle above it.
  let beat = -1
  const show = (next) => {
    if (next === beat) return
    beat = next
    const a = ctx.avatar("edit")
    if (!a) return
    if (next < 0) {
      a.set("idle")
      a.gaze(null)
      return
    }
    if (a.mood !== "aim") a.set("aim")
    a.gaze(...GAZE[next])
  }
  // The paws rest on the canvas's empty header: the right paw's fur (0.44 of
  // the size right of the hold, measured: 98px at 224) ends 8px before the
  // demo app's menu button (capture x 1298 of 1600, 81.1%), which also keeps
  // it off the inspector. At most 74%. The hero's hand-off reads this host's
  // data-at.
  const host = root.querySelector('[data-avatar="edit"]')
  const frame = host?.closest("[data-hug-target]")
  const small = matchMedia("(max-width: 699.98px)")
  const placeHold = () => {
    const w = frame?.offsetWidth
    if (!w) return
    const size = Number((small.matches && host.dataset.sizeSm) || host.dataset.size) || 224
    const at = Math.min(0.74, 1298 / 1600 - ((98 / 224) * size + 8) / w).toFixed(3)
    if (host.dataset.at !== at) host.dataset.at = at
  }
  placeHold()
  ctx.onMeasure(placeHold)
  const lead = () => ((Number(track.dataset.lead) || 0) / 100) * window.innerHeight
  const tabs = ctx.tabs(track, { onChange: (i) => beat >= 0 && show(i) })
  // Until the hero hands over, the stage is unseen (css/edit.css). A tab that
  // takes focus then goes where a click on it goes, the hand-off's end, so the
  // ring shows on a visible tab.
  track.querySelector('[role="tablist"]')?.addEventListener("focusin", () => {
    if (track.classList.contains("is-waiting")) tabs.choose(tabs.index)
  })
  // Scenes are keyed by element and the track's is the tabs', so this one
  // hangs on the section and reads the track.
  ctx.addScene(root, () => show(-track.getBoundingClientRect().top - lead() < 0 ? -1 : tabs.index))
  // Reduced motion: nothing pins, so the avatar rests in aim on the chosen tab.
  const still = () => ctx.reduced.matches && show(tabs.index)
  ctx.reduced.addEventListener("change", still)
  // The kit may grow the host after this script runs.
  root.addEventListener("avatar:ready", (event) => {
    if (event.detail?.el?.dataset.avatar !== "edit") return
    const want = ctx.reduced.matches ? tabs.index : beat
    beat = -2
    show(want)
  })
  still()
}
