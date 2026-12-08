// Your machine (#private): the facts rise in as one block ([data-rise], in
// js/core.js); here the loopback address types itself and the editor's size
// counts down to 0 KB, once, when each arrives.

export function setup(root, ctx) {
  const { onArrive, reduced, range, easeOut } = ctx

  for (const counter of root.querySelectorAll("[data-count-from]")) {
    onArrive(counter, () => {
      if (reduced.matches) return
      const from = Number(counter.dataset.countFrom)
      const unit = counter.dataset.countUnit ?? ""
      const format = new Intl.NumberFormat("en")
      const started = performance.now()
      const step = (now) => {
        const t = range(now - started, 0, 1600)
        counter.textContent = `${format.format(Math.round(from * (1 - easeOut(t))))}${unit}`
        if (t < 1) requestAnimationFrame(step)
      }
      requestAnimationFrame(step)
    })
  }

  for (const typed of root.querySelectorAll("[data-type]")) {
    const text = typed.textContent
    onArrive(typed, () => {
      if (reduced.matches) return
      typed.style.minWidth = `${typed.offsetWidth}px`
      typed.textContent = ""
      let shown = 0
      const timer = setInterval(() => {
        typed.textContent = text.slice(0, ++shown)
        if (shown >= text.length) clearInterval(timer)
      }, 55)
    })
  }
}
