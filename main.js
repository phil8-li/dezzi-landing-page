// The entry: builds `ctx`, sets up the hero and the nav, and loads each other
// section's js/<id>.js when it comes within one screen (js/README.md).

import { initAvatars, applyAccent, avatar } from "./avatar/index.js"
import { $, $$, createCore, sizeTracks } from "./js/core.js"
import * as hero from "./js/top.js"

const REPO = "phil8-li/dezzi"

const { ctx, setupShared } = createCore({ applyAccent })
ctx.avatar = avatar

// The nav shows from #edit's pin until the footer's top reaches it.
const nav = $("[data-nav]")
const navAfter = $("#edit")
const navBefore = $("#footer")
const NAV_H = 64
let navShown

function showNav() {
  if (!nav || !navAfter) return
  const shown = navAfter.getBoundingClientRect().top <= 1 && !(navBefore && navBefore.getBoundingClientRect().top <= NAV_H)
  if (shown === navShown) return
  navShown = shown
  nav.classList.toggle("is-shown", shown)
  nav.inert = !shown
}

ctx.everyFrame(showNav)

const gh = (p) => fetch(`https://api.github.com/repos/${REPO}${p}`, { headers: { Accept: "application/vnd.github+json" } }).then((r) => (r.ok ? r.json() : null)).catch(() => null)

async function loadRepo() {
  const repo = await gh("")
  const stars = $("[data-stars]")
  if (!stars || !Number.isFinite(repo?.stargazers_count) || repo.stargazers_count <= 0) return
  stars.textContent = new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(repo.stargazers_count)
  stars.hidden = false
}

async function loadRelease() {
  let d
  try { d = JSON.parse(sessionStorage.getItem("dezzi:release")) } catch {}
  if (!d) {
    const rel = await gh("/releases/latest")
    const pick = (e) => rel?.assets?.find((a) => a.name?.endsWith(e) && a.browser_download_url?.startsWith("https://"))?.browser_download_url
    const url = pick(".dmg") || pick(".zip") || ""
    d = { url, tag: url && typeof rel?.tag_name === "string" ? rel.tag_name : "" }
    if (d.url) try { sessionStorage.setItem("dezzi:release", JSON.stringify(d)) } catch {}
  }
  if (d.url) for (const a of $$("[data-mac-download]")) a.href = d.url
  if (d.url && d.tag) for (const el of $$("[data-release-version]")) { el.textContent = ` · ${d.tag}`; el.hidden = false }
}

// A computed address keeps each section's script out of the first view.
const sections = [...document.querySelectorAll("main > section[id], body > footer[id]")]

// Runtime only section scripts use, added to ctx before the first setup.
const LAZY_RUNTIME = { stages: "createStages" }
const runtime = {}
const loadRuntime = (name) =>
  (runtime[name] ??= import(`./js/${name}.js`)
    .then((mod) => Object.assign(ctx, mod[LAZY_RUNTIME[name]](ctx)))
    .catch((error) => console.warn(`Runtime ${name} off:`, error)))

function loadSection(section) {
  Promise.all([import(`./js/${section.id}.js`), ...Object.keys(LAZY_RUNTIME).map(loadRuntime)])
    .then(([mod]) => mod.setup(section, ctx))
    .catch((error) => console.warn(`Section ${section.id} off:`, error))
}

function setupSections() {
  const near = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue
      near.unobserve(target)
      loadSection(target)
    }
  }, { rootMargin: "100% 0px" })
  for (const section of sections) if (section.id !== "top") near.observe(section)
}

// Track heights first, so every anchor is where it will stay.
sizeTracks()
const top = sections.find((section) => section.id === "top")
if (top) hero.setup(top, ctx)
setupShared()
ctx.measure()
loadRepo()
loadRelease()
setupSections()
// WebGL blinds; if they fail, .no-webgl puts back the CSS glow.
import("./backgrounds.js")
  .then((mod) => mod.mountBackgrounds(ctx.reduced.query))
  .catch((error) => {
    document.documentElement.classList.add("no-webgl")
    console.warn("Backgrounds off:", error)
  })
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => initAvatars(), { once: true })
else initAvatars()

// Keep optional site measurement out of the first-view module graph.
function loadTracking() {
  const modulePath = "./js/track.js"
  import(modulePath).then(({ initTracking }) => initTracking()).catch(() => {})
}
if (document.readyState === "complete") loadTracking()
else window.addEventListener("load", loadTracking, { once: true })
