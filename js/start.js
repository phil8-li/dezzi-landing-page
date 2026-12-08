// Get started (#start): each card's scene plays once as it arrives (the
// selection lands on "Your app", the Dock icon bounces), all in CSS on .is-in.
// The copy buttons are the shared [data-copy] primitive in js/core.js; the
// avatar perched on the Mac card winks while either button shows its check.

export function setup(root, ctx) {
  for (const scene of root.querySelectorAll("[data-arrive]")) ctx.onArrive(scene, () => {})

  // data-mood is the kit's own switch, so this works before the avatar has grown.
  const host = root.querySelector('[data-avatar="start"]')
  if (!host) return
  const copied = new Set()
  const show = () => (host.dataset.mood = copied.size ? "wink" : "idle")
  root.addEventListener("copy:done", (event) => (copied.add(event.target), show()))
  root.addEventListener("copy:reset", (event) => (copied.delete(event.target), show()))
}
