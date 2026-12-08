// Help us break it (#contribute): three links whose cards arrive in reading
// order through the shared [data-reveal] primitive (js/core.js). The startled
// avatar peeks over the bug card from inside its link, so it lifts with the
// card on hover; pressing the avatar plays its press, it does not open the link.

export function setup(root) {
  root.addEventListener("click", (event) => {
    if (event.target instanceof Element && event.target.closest("[data-avatar]")) event.preventDefault()
  })
}
