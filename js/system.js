// The design system (#system): three tabs walked by scroll, over the system
// stage. The calm avatar peeks over the capture; in the Audit beat its eyes
// rest on the audit list (the stage says which beat rests).

export function setup(root, ctx) {
  const stage = root.querySelector("[data-stage]")
  if (stage) ctx.stage(stage)
  const track = root.querySelector("[data-tabs]")
  if (track) ctx.tabs(track)

  let beat = -1
  const gaze = () => {
    const a = ctx.avatar("system")
    if (!a) return
    if (beat === 2) a.gaze(0.7, 0.8)
    else a.gaze(null)
  }
  root.addEventListener("stage:beat", (event) => { beat = event.detail; gaze() })
  root.addEventListener("avatar:ready", gaze)
}
