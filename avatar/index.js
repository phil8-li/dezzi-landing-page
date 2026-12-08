/**
 * The avatar kit's entry: the calls the page imports. README.md is the manual.
 *
 *   <span class="avatar" data-avatar="hero" data-form="point" data-mood="idle"
 *         data-size="224" data-size-sm="132" data-hug="hold" data-at="0.5" aria-hidden="true"></span>
 *
 * This file is small and in the first view. The kit itself (runtime.js, the
 * page's drawing in draw.js and the app's generator in generator.js, about
 * 25 KB gzipped) loads the first time a page has an avatar host: all three at
 * once, by computed address, so the first paint never waits for them. An
 * avatar is hidden until its entrance anyway.
 */

let kit = null
let loading = null
let accent = null // the last applyAccent before the kit arrived

/** The kit's runtime module, loaded once. */
export function loadKit() {
  if (!loading) {
    const part = (name) => import(new URL(`./${name}.js`, import.meta.url).href)
    // Fetched side by side rather than one discovering the next.
    loading = Promise.all([part("runtime"), part("draw"), part("generator")]).then(([runtime]) => {
      kit = runtime
      if (accent) runtime.applyAccent(...accent)
      return runtime
    })
  }
  return loading
}

/** Upgrade every [data-avatar] host under `root` as it comes near the viewport. Safe to call again. */
export function initAvatars(root = document) {
  if (typeof document === "undefined") return root
  if (kit) return kit.initAvatars(root)
  if (root.matches?.("[data-avatar]") || root.querySelector("[data-avatar]")) loadKit().then((k) => k.initAvatars(root)).catch((error) => console.warn("Avatars off:", error))
  return root
}

/** Paint every avatar under `target` in an accent (a product accent's hex or id, or a page role's hex). Custom properties only: no coat is redrawn. */
export function applyAccent(hex, target = document.documentElement) {
  if (kit) return kit.applyAccent(hex, target)
  accent = [hex, target]
  return target
}

/** The handle of the mounted avatar named `name`, or null: { el, set(mood), play(mood, ms), look(x, y), … }. */
export function avatar(name) {
  return kit ? kit.avatar(name) : null
}

/** The handle, once the avatar named `name` is mounted. */
export function ready(name) {
  return loadKit().then((k) => k.ready(name))
}

/**
 * The product's avatar cursor for a built demo, as SVG markup, 32px, painted with the tone
 * properties so it follows the accent. `form` is "point" (Inspect) or "talk" (Notes). Until the
 * kit has loaded it returns "" (await loadKit() first, or keep a baked cursor for that moment).
 */
export function cursorMarkup(form = "point") {
  return kit ? kit.cursorMarkup(form) : ""
}
