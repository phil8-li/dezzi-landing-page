#!/usr/bin/env node
// Run with PLAYWRIGHT_MODULE=/path/to/playwright/index.mjs or SITE_PLAYWRIGHT_DIR=/path/to/project.
import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { createRequire } from "node:module"
import { resolve } from "node:path"
import { startServer } from "../serve.mjs"

const src = readFileSync(new URL("../js/track.js", import.meta.url), "utf8")
const bytes = Buffer.byteLength(src)
const blank = src.replace(/GOATCOUNTER_SITE_CODE\s*=\s*["'][^"']*["']/, 'GOATCOUNTER_SITE_CODE = ""')
assert.ok(bytes < 3000 && Buffer.byteLength(blank) < 2900, `${bytes} bytes exceeds the tracking budget`)
assert.doesNotMatch(src, /document\.cookie|localStorage|sessionStorage|preventDefault|stopPropagation/)
const icon = readFileSync(new URL("../favicon.ico", import.meta.url))
assert.equal(icon.subarray(0, 6).toString("hex"), "000001000300")
for (const [i, size] of [16, 32, 48].entries()) {
  const entry = 6 + 16 * i
  assert.deepEqual([icon[entry], icon[entry + 1]], [size, size])
  const offset = icon.readUInt32LE(entry + 12)
  const length = icon.readUInt32LE(entry + 8)
  const png = icon.subarray(offset, offset + length)
  assert.equal(png.length, length)
  assert.equal(png.subarray(0, 8).toString("hex"), "89504e470d0a1a0a")
  assert.equal(png.toString("ascii", 12, 16), "IHDR")
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [size, size])
  assert.equal(png.toString("ascii", length - 8, length - 4), "IEND")
}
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
    if (mode !== "blocked") return r.fulfill({ contentType: "application/javascript", body: "/* delayed client */" })
    return r.abort()
  })
  // Keep the default disabled in fixtures even after the owner configures production.
  if (src !== blank) {
    await page.route("**/js/track.js", (r) => r.fulfill({ contentType: "application/javascript", body: blank }))
  }
  await page.addInitScript((mode) => {
    window.events = []
    if (mode === "dnt") Object.defineProperty(navigator, "doNotTrack", { value: "1" })
    if (mode === "gpc") Object.defineProperty(navigator, "globalPrivacyControl", { value: true })
    if (["instrumented", "dnt", "gpc", "disabled"].includes(mode)) {
      window.goatcounter = { count: (event) => events.push(event) }
    }
  }, mode)
  const virtualTime = mode === "instrumented" || mode === "queue"
  if (virtualTime) await page.clock.install()
  const loaded = page.waitForResponse("**/js/track.js")
  await page.goto(server.url + path + search, { referer })
  await loaded
  const defaults = await page.evaluate(async () => {
    const { initTracking } = await import("/js/track.js")
    return [initTracking(), initTracking({ siteCode: "bad.code" }), Object.keys(window.goatcounter || {}),
      "goatcounter" in window, events, localStorage.length, sessionStorage.length]
  })
  const mock = !["blocked", "queue"].includes(mode)
  assert.deepEqual(defaults, [false, false, mock ? ["count"] : [], mock, [], 0, 0])
  // Playwright's test clock replaces the browser's resource timing API.
  if (!virtualTime) {
    const result = await page.evaluate(() => {
      const [nav] = performance.getEntriesByType("navigation")
      const resources = performance.getEntriesByType("resource").filter((r) => r.name.endsWith("/js/track.js"))
      return [resources.length, resources[0].startTime >= nav.loadEventStart, resources[0].renderBlockingStatus]
    })
    assert.deepEqual(result, [1, true, "non-blocking"])
  }
  assert.deepEqual(await page.context().cookies(), [])
  assert.equal(await page.evaluate(() => localStorage.length), 0)
  assert.deepEqual(requests, [])
  if (["instrumented", "queue", "dnt", "gpc"].includes(mode)) {
    const optedOut = mode === "dnt" || mode === "gpc"
    const script = optedOut ? null : page.waitForResponse(provider)
    const result = await page.evaluate(async () => {
      const { initTracking } = await import("/js/track.js")
      return initTracking({ siteCode: "smoke-test", engageMs: 30000 })
    })
    if (optedOut) assert.equal(result, false)
    if (script) await (await script).finished()
  }
  return { page, requests }
}

async function actions(page, home) {
  return page.evaluate(async ({ repo, home }) => {
    const { initTracking } = await import("/js/track.js")
    if (goatcounter.path) initTracking({ siteCode: "smoke-test" }) // no duplicate listeners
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
    link("https://example.org/compare/")
    link("#main")
    if (home) {
      click(document.querySelector(`a[href="${repo}/releases/latest"]`))
      click(document.querySelector('a[href="compare/"]'))
      for (const button of document.querySelectorAll("[data-copy]")) {
        button.setAttribute("aria-label", "Copied")
        click(button)
      }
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
  assert.deepEqual(requests, [provider])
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
  const script = page.locator("script[data-goatcounter]")
  await script.waitFor({ state: "detached" })
  assert.equal(await page.evaluate(async () => (await import("/js/track.js")).injectGoatCounter("retry")), true)
  await script.waitFor({ state: "detached" })
  assert.deepEqual(requests, [provider, provider])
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
    for (const mode of ["disabled", "dnt", "gpc"]) {
      const { page, requests } = await open(path, mode)
      assert.deepEqual(await actions(page, path === "/"), [])
      if (mode !== "disabled") {
        assert.equal(await page.evaluate(async () => (await import("/js/track.js")).injectGoatCounter("smoke-test")), false)
      }
      assert.deepEqual(await page.evaluate(() => Object.keys(goatcounter)), ["count"])
      assert.equal(await page.locator("script[data-goatcounter]").count(), 0)
      assert.deepEqual(requests, [])
      await page.close()
    }
    console.log(`${path}: events, engagement, disabled, blocked, DNT and GPC passed`)
  }
  await queue()
  for (const referer of [server.url + "/", undefined]) {
    const { page } = await open("/compare/", "instrumented", "?utm_campaign=&other=hidden", referer)
    assert.deepEqual(await page.evaluate(() => [goatcounter.path(), events.map((e) => e.path)]),
      ["/compare/", referer ? [] : ["source:direct"]])
    await page.close()
  }
  assert.deepEqual(errors, [])
  console.log(`Tracking smoke passed (${bytes} bytes, no live analytics requests)`)
} finally {
  await browser.close()
  await server.close()
}
