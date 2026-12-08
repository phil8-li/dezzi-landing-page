// Send it to your agent (#agent): four tabs walked by scroll, over the agent
// stage. The avatar on the frame's top edge takes each beat's mood from what
// the stage says its run is doing (the stage's `agent:run` event): idle while
// Connect lifts the Agent section, think while the card says Working (its
// turn loops only then, and at most two turns once the beat rests), happy as
// Done lands, aim at the options bar in Pick.

export function setup(root, ctx) {
  const stage = root.querySelector("[data-stage]")
  const track = root.querySelector("[data-tabs]")
  let last = { beat: -1, state: "idle", via: "mount", rest: true }
  let hold = 0

  function face() {
    const a = ctx.avatar("agent")
    if (!a) return
    const { beat, state, rest } = last
    const working = beat === 1 && state === "working"
    if (beat === 1) a.set("think")
    else if (beat === 2) a.set("happy")
    else if (beat === 3) a.set("aim")
    else a.set("idle")
    // The turn loops while the Send act plays and the card says Working. A
    // rest is a still frame: two turns (2.8s), then the think face holds, so
    // nothing moves on its own at rest.
    clearTimeout(hold)
    a.work(working && !ctx.reduced.matches)
    if (working && rest) hold = setTimeout(() => ctx.avatar("agent")?.work(false), 2800)
    // Its eyes rest on what the beat is about; the near pointer still wins.
    if (beat === 0) a.look(stage?.querySelector(".ag-agent") ?? null)
    else if (beat === 3) a.look(stage?.querySelector(".ag-bar") ?? null)
    else a.look(null)
    // One hop with sparks as Done lands; a jump to Review shows the face only.
    if (beat === 2 && state === "landed") a.move()
  }

  root.addEventListener("agent:run", (event) => {
    last = event.detail
    face()
  })
  root.addEventListener("avatar:ready", face)

  if (stage) ctx.stage(stage)
  if (track) ctx.tabs(track)
}
