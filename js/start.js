// Get started (#start): each card's scene plays once as it arrives (the
// selection lands on "Your app", the Dock icon bounces), all in CSS on .is-in.
// The copy buttons are the shared [data-copy] primitive in js/core.js.

export function setup(root, ctx) {
  for (const scene of root.querySelectorAll("[data-arrive]")) ctx.onArrive(scene, () => {})
}
