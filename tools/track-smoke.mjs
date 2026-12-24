#!/usr/bin/env node
// Run with PLAYWRIGHT_MODULE=/path/to/playwright/index.mjs or SITE_PLAYWRIGHT_DIR=/path/to/project.
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { createRequire } from "node:module"
import { resolve } from "node:path"
import { startServer } from "../serve.mjs"

const src = readFileSync(new URL("../js/track.js", import.meta.url), "utf8")
const bytes = Buffer.byteLength(src)
assert.ok(bytes < 3072, `${bytes} bytes exceeds the tracking budget`)
assert.doesNotMatch(src, /document\.cookie|localStorage|sessionStorage|preventDefault|stopPropagation/)
const { PLAYWRIGHT_MODULE, SITE_PLAYWRIGHT_DIR } = process.env
const { chromium } = PLAYWRIGHT_MODULE
  ? await import(PLAYWRIGHT_MODULE)
  : createRequire(resolve(SITE_PLAYWRIGHT_DIR || ".", "package.json"))("playwright")
const browser = await chromium.launch()
const server = await startServer({ port: 0 })
const query = "?utm_source=x&utm_campaign=launch-smoke&utm_medium=social&utm_content=hero&drop=private"
const provider = "https://gc.zgo.at/count.js"
const repo = "https://github.com/phil8-li/dezzi"
const errors = []

async function open(path, mode, search = query, referer) {
  const page = await browser.newPage({ reducedMotion: "reduce" })
  const requests = []
  page.on("pageerror", (e) => errors.push(e.message))
  page.on("console", (m) => {
    if (m.type() !== "error") return
    // Chromium reports an aborted resource as a network diagnostic even with script.onerror.
    if (mode === "blocked" && m.location().url === provider && /^Failed to load resource: net::ERR_FAILED$/.test(m.text())) return
    errors.push(`${m.location().url}: ${m.text()}`)
  })
  await page.route("https://api.github.com/**", (r) => r.fulfill({ json: { stargazers_count: 1 } }))
  await page.route(/^https:\/\/(gc\.zgo\.at|[^/]*goatcounter\.com)\//, (r) => {
    requests.push(r.request().url())
    if (mode === "queue") return r.fulfill({ contentType: "application/javascript", body: "/* delayed client */" })
    return r.abort()
  })
  // Exercise the enabled path without changing the committed config or contacting GoatCounter.
  const enabled = ["queue", "dnt", "gpc"].includes(mode)
  const code = enabled ? "smoke-test" : ""
  if (enabled || !src.includes('GOATCOUNTER_SITE_CODE = ""')) {
    await page.route("**/js/track.js", (r) => r.fulfill({
      contentType: "application/javascript",
      body: src.replace(/GOATCOUNTER_SITE_CODE = "[^"]*"/, `GOATCOUNTER_SITE_CODE = "${code}"`),
    }))
  }
  await page.addInitScript((mode) => {
    window.events = []
    if (mode === "dnt") Object.defineProperty(navigator, "doNotTrack", { value: "1" })
    if (mode === "gpc") Object.defineProperty(navigator, "globalPrivacyControl", { value: true })
    if (["instrumented", "dnt", "gpc"].includes(mode)) {
      window.goatcounter = { count: (event) => events.push(event) }
    }
  }, mode)
  const virtualTime = mode === "instrumented" || mode === "queue"
  if (virtualTime) await page.clock.install()
  const script = mode === "queue" ? page.waitForResponse(provider) : null
  const loaded = page.waitForResponse("**/js/track.js")
  await page.goto(server.url + path + search, { referer })
  await loaded
  assert.equal(await page.evaluate(async () => (await import("/js/track.js")).GOATCOUNTER_SITE_CODE), code)
  if (script) await (await script).finished()
  // Playwright's test clock replaces the browser's resource timing API.
  if (!virtualTime) {
    const result = await page.evaluate(() => {
      const [nav] = performance.getEntriesByType("navigation")
      const resources = performance.getEntriesByType("resource").filter((r) => r.name.endsWith("/js/track.js"))
      return [resources.length, resources[0].startTime >= nav.loadEventStart, resources[0].renderBlockingStatus]
    })
    // Comparison references a non-render-blocking module directly and initializes at load.
    assert.deepEqual(result, [1, path === "/", "non-blocking"])
  }
  assert.deepEqual(await page.context().cookies(), [])
  assert.equal(await page.evaluate(() => localStorage.length), 0)
  if (mode !== "queue") assert.deepEqual(requests, [])
  return { page, requests }
}

async function actions(page, home) {
  return page.evaluate(async ({ repo, home }) => {
    const { initTracking } = await import("/js/track.js")
    initTracking() // duplicate initialization must be harmless
    const click = (element) => {
      element.addEventListener("click", (event) => {
        if (event.defaultPrevented) throw new Error("Tracking canceled navigation")
        event.preventDefault()
        event.stopPropagation() // proves the delegated listener runs during capture
      }, { once: true })
      element.click()
    }
    const link = (href) => {
      const a = document.createElement("a")
      a.href = href
      document.body.append(a)
      click(a)
      a.remove()
    }
    click(document.querySelector('a[href$=".dmg"]'))
    click(document.querySelector(`a[href="${repo}"]`))
    link(`${repo}/releases/download/v1/test.zip?src=mac`)
    for (const suffix of ["/issues", "/blob/main/README.md", "/tree/main", "/pulls", "#readme", "/releases-other"]) link(repo + suffix)
    if (home) {
      click(document.querySelector(`a[href="${repo}/releases/latest"]`))
      click(document.querySelector('a[href="compare/"]'))
      for (const button of document.querySelectorAll("[data-copy]")) click(button)
      document.body.dispatchEvent(new PointerEvent("pointerdown"))
      const stage = document.querySelector("[data-stage]")
      stage.dispatchEvent(new KeyboardEvent("keydown"))
      stage.dispatchEvent(new PointerEvent("pointerdown"))
    } else {
      link(`${repo}/`)
      link(`${repo}/releases`)
      link("/compare/index.html")
    }
    scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" })
    dispatchEvent(new Event("scroll"))
    dispatchEvent(new Event("scroll"))
    return events
  }, { repo, home })
}

async function instrument(path) {
  const { page, requests } = await open(path, "instrumented")
  const sorted = "?utm_source=x&utm_medium=social&utm_campaign=launch-smoke&utm_content=hero"
  assert.deepEqual(await page.evaluate(() => [goatcounter.path(), goatcounter.path(location.pathname + "?extra=1#id")]), [path + sorted, path + sorted])
  const home = path === "/"
  const expected = ["source:x", "campaign:launch-smoke", "download:dmg", "click:github-repo", "download:zip",
    ...(home ? ["click:releases", "click:compare", "copy:clone-commands", "copy:mac-install-commands", "demo:interaction"]
      : ["click:github-repo", "click:releases", "click:compare"]), "scroll:50", "scroll:90"]
  assert.deepEqual(await actions(page, home), expected.map((path) => ({ path, title: path, event: true })))
  const visibility = (value) => page.evaluate((value) => {
    Object.defineProperty(document, "visibilityState", { configurable: true, value })
    document.dispatchEvent(new Event("visibilitychange"))
  }, value)
  const engaged = () => page.evaluate(() => events.filter((e) => e.path === "engaged:30s").length)
  await page.clock.fastForward(10000)
  await visibility("hidden")
  await page.clock.fastForward(60000)
  assert.equal(await engaged(), 0)
  await visibility("visible")
  await page.clock.fastForward(21000)
  assert.equal(await engaged(), 1)
  await page.clock.fastForward(40000)
  assert.equal(await engaged(), 1)
  assert.deepEqual(requests, [])
  await page.close()
}

async function blocked(path) {
  const { page, requests } = await open(path, "blocked")
  assert.deepEqual(await page.evaluate(async () => {
    const { injectGoatCounter } = await import("/js/track.js")
    return [injectGoatCounter(), injectGoatCounter("bad.code"), !!document.querySelector("script[data-goatcounter]")]
  }), [false, false, false])
  const failure = page.waitForEvent("requestfailed", (r) => r.url() === provider)
  assert.deepEqual(await page.evaluate(async () => {
    const { injectGoatCounter } = await import("/js/track.js")
    const first = injectGoatCounter("smoke-test")
    const second = injectGoatCounter("duplicate")
    const scripts = document.querySelectorAll("script[data-goatcounter]")
    const [s] = scripts
    return [first, second, scripts.length, s.async, s.defer, s.src, s.dataset.goatcounter]
  }), [true, false, 1, true, true, provider, "https://smoke-test.goatcounter.com/count"])
  await failure
  assert.deepEqual(requests, [provider])
  await page.close()
}

async function queue() {
  const { page, requests } = await open("/compare/", "queue", "?utm_campaign=%20Hello%20World%21", "https://www.example.org/page")
  await page.evaluate((repo) => {
    const a = document.querySelector(`a[href="${repo}"]`)
    a.addEventListener("click", (e) => e.preventDefault())
    for (let i = 0; i < 40; i++) a.click()
    window.goatcounter.count = (event) => events.push(event.path)
  }, repo)
  await page.clock.fastForward(1000)
  assert.deepEqual(await page.evaluate(() => events), ["source:example.org", "campaign:hello-world", ...Array(30).fill("click:github-repo")])
  assert.deepEqual(requests, [provider])
  await page.close()
}

try {
  for (const path of ["/", "/compare/"]) {
    await instrument(path)
    await blocked(path)
    for (const mode of ["dnt", "gpc"]) {
      const { page, requests } = await open(path, mode)
      assert.deepEqual(await actions(page, path === "/"), [])
      assert.equal(await page.evaluate(async () => (await import("/js/track.js")).injectGoatCounter("smoke-test")), false)
      assert.equal(await page.locator("script[data-goatcounter]").count(), 0)
      assert.deepEqual(requests, [])
      await page.close()
    }
    console.log(`${path}: events, engagement, disabled, blocked, DNT and GPC passed`)
  }
  await queue()
  const { page } = await open("/compare/", "instrumented", "?utm_campaign=&other=hidden", server.url + "/")
  assert.deepEqual(await page.evaluate(() => [goatcounter.path(), events.map((e) => e.path)]), ["/compare/", ["source:direct"]])
  await page.close()
  assert.deepEqual(errors, [])
  console.log(`Tracking smoke passed (${bytes} bytes, no live analytics requests)`)
} finally {
  await browser.close()
  await server.close()
}
