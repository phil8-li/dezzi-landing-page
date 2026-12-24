#!/usr/bin/env node
/**
 * Zero-dependency SEO, AEO & metadata auditor for the Dezzi landing page.
 *
 * Audits index.html, compare/index.html, robots.txt, sitemap.xml, llms.txt, llms-full.txt,
 * index.md, compare/index.md, and setup.md against P0/P1/P2 SEO, AEO, and
 * metadata gates.
 *
 * Usage:
 *   node tools/aeo-audit.mjs
 *   node tools/aeo-audit.mjs --base-url http://127.0.0.1:4321
 */

import { execFileSync } from "node:child_process"
import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const HERE = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(HERE, "..")
const SITE_ORIGIN = "https://phil8-li.github.io/dezzi-landing-page/"
const FORBIDDEN_RE = /\b(?:CloudCode|JetSki|Design ?Layer|Midday)\b/i
const FABRICATED_JSONLD_KEYS = new Set(["aggregateRating", "review", "ratingValue", "reviewCount", "downloadCount"])

const args = process.argv.slice(2)
const baseUrlIdx = args.indexOf("--base-url")
const BASE_URL = baseUrlIdx >= 0 ? args[baseUrlIdx + 1]?.replace(/\/+$/, "") : null

const NAMED_ENTITIES = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  rsquo: "\u2019",
  lsquo: "\u2018",
  ldquo: "\u201c",
  rdquo: "\u201d",
  mdash: "\u2014",
  ndash: "\u2013",
  middot: "\u00b7",
  hellip: "\u2026",
  rarr: "\u2192",
}

function decodeEntities(str) {
  return String(str || "").replace(/&(#x[0-9a-fA-F]+|#\d+|[a-zA-Z]+);/g, (m, code) => {
    if (code[0] === "#") {
      const cp = code[1] === "x" || code[1] === "X"
        ? parseInt(code.slice(2), 16)
        : parseInt(code.slice(1), 10)
      return Number.isFinite(cp) ? String.fromCodePoint(cp) : m
    }
    return Object.prototype.hasOwnProperty.call(NAMED_ENTITIES, code) ? NAMED_ENTITIES[code] : m
  })
}

const flat = (s) => String(s || "").replace(/\s+/g, " ").trim()
const stripTags = (html) => flat(decodeEntities(String(html || "").replace(/<!--[\s\S]*?-->/g, "").replace(/<svg\b[\s\S]*?<\/svg>/gi, "").replace(/<[^>]+>/g, "")))
const existsFile = (p) => fs.statSync(p, { throwIfNoEntry: false })?.isFile() ?? false
const isExternal = (ref) => /^[a-z][a-z\d+.-]*:/i.test(ref) || ref.startsWith("//")

let passed = 0
let failed = 0
const failures = []

function check(label, ok, detail = "") {
  if (ok) {
    passed += 1
    console.log(`✓ ${label}${detail ? ` — ${detail}` : ""}`)
  } else {
    failed += 1
    failures.push(`${label}${detail ? ` (${detail})` : ""}`)
    console.log(`✗ ${label}${detail ? ` — ${detail}` : ""}`)
  }
}

function parseAttr(tag, name) {
  const re = new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, "i")
  const m = tag.match(re)
  return m ? decodeEntities(m[1] ?? m[2] ?? "") : null
}

function extractTags(html, name) {
  return html.match(new RegExp(`<${name}\\b[^>]*>`, "gi")) || []
}

function extractMetaValues(html, attrName, attrVal) {
  const target = attrVal.toLowerCase()
  const out = []
  for (const tag of extractTags(html, "meta")) {
    if ((parseAttr(tag, attrName) || "").toLowerCase() === target) {
      const content = parseAttr(tag, "content")
      if (content !== null) out.push(flat(content))
    }
  }
  return out
}

function extractLinksByRel(html, relName) {
  const target = relName.toLowerCase()
  const out = []
  for (const tag of extractTags(html, "link")) {
    const rels = (parseAttr(tag, "rel") || "").toLowerCase().split(/\s+/).filter(Boolean)
    if (rels.includes(target)) {
      out.push({
        href: parseAttr(tag, "href") || "",
        type: parseAttr(tag, "type") || "",
        title: parseAttr(tag, "title") || "",
      })
    }
  }
  return out
}

function extractJsonLdBlocks(html) {
  const blocks = []
  for (const m of html.matchAll(/<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    blocks.push(m[1].trim())
  }
  return blocks
}

function findFabricatedKeys(node, hits = []) {
  if (!node || typeof node !== "object") return hits
  if (Array.isArray(node)) {
    for (const item of node) findFabricatedKeys(item, hits)
    return hits
  }
  for (const [k, v] of Object.entries(node)) {
    if (FABRICATED_JSONLD_KEYS.has(k)) hits.push(k)
    findFabricatedKeys(v, hits)
  }
  return hits
}

function resolveLocalRef(ref, fromFile) {
  ref = ref.trim()
  if (!ref || isExternal(ref)) return null
  const hashIdx = ref.indexOf("#")
  const fragment = hashIdx >= 0 ? ref.slice(hashIdx + 1) : ""
  const pathPart = (hashIdx >= 0 ? ref.slice(0, hashIdx) : ref).split("?")[0]
  if (!pathPart) return { file: fromFile, fragment }
  let file = pathPart.startsWith("/") ? path.join(ROOT, pathPart) : path.resolve(path.dirname(fromFile), pathPart)
  if (fs.statSync(file, { throwIfNoEntry: false })?.isDirectory()) file = path.join(file, "index.html")
  return { file, fragment }
}

function collectIds(html) {
  const ids = new Set()
  for (const m of html.matchAll(/\bid\s*=\s*(?:"([^"]+)"|'([^']+)')/gi)) {
    ids.add(decodeEntities(m[1] ?? m[2] ?? ""))
  }
  return ids
}

function auditHtmlPage({ relPath, expectedCanonical, expectFaqPage, expectedGraphTypes, minTables = 0 }) {
  console.log(`\n[${relPath}]`)
  const absPath = path.join(ROOT, relPath)
  if (!existsFile(absPath)) {
    check(`${relPath} exists`, false, "file missing")
    return
  }
  const html = fs.readFileSync(absPath, "utf8")
  const ids = collectIds(html)

  // Single head tags
  const titles = [...html.matchAll(/<title\b[^>]*>([\s\S]*?)<\/title>/gi)].map((m) => flat(decodeEntities(m[1])))
  check("single <title> (30-80 chars)", titles.length === 1 && titles[0].length >= 30 && titles[0].length <= 80, titles[0] ? `${titles[0].length} chars: "${titles[0]}"` : "missing")

  const descs = extractMetaValues(html, "name", "description")
  check("single <meta name=description> (70-180 chars)", descs.length === 1 && descs[0].length >= 70 && descs[0].length <= 180, descs[0] ? `${descs[0].length} chars` : "missing")

  const robots = extractMetaValues(html, "name", "robots")
  check("single <meta name=robots> allowing index,follow", robots.length === 1 && /\bindex\b/i.test(robots[0]) && /\bfollow\b/i.test(robots[0]) && !/\bnoindex\b/i.test(robots[0]), robots[0] || "missing")

  const colorSchemes = extractMetaValues(html, "name", "color-scheme")
  const themeColors = extractMetaValues(html, "name", "theme-color")
  check("color-scheme and theme-color present", colorSchemes.length === 1 && themeColors.length === 1, `color-scheme=${colorSchemes[0] || "none"}, theme-color=${themeColors[0] || "none"}`)

  const canonicals = extractLinksByRel(html, "canonical")
  check("single canonical matching expected HTTPS URL", canonicals.length === 1 && canonicals[0].href === expectedCanonical, canonicals[0]?.href || "missing")

  const ogUrls = extractMetaValues(html, "property", "og:url")
  check("og:url matches canonical", ogUrls.length === 1 && ogUrls[0] === expectedCanonical, ogUrls[0] || "missing")

  const ogImages = extractMetaValues(html, "property", "og:image")
  const twImages = extractMetaValues(html, "name", "twitter:image")
  const ogImgLocal = ogImages[0]?.startsWith(SITE_ORIGIN) ? path.join(ROOT, ogImages[0].slice(SITE_ORIGIN.length)) : null
  check("absolute HTTPS og:image & twitter:image exist locally", ogImages.length === 1 && twImages.length === 1 && /^https:\/\//.test(ogImages[0]) && ogImages[0] === twImages[0] && Boolean(ogImgLocal && existsFile(ogImgLocal)), ogImages[0] || "missing")

  const ogTitle = extractMetaValues(html, "property", "og:title")
  const ogDesc = extractMetaValues(html, "property", "og:description")
  const twCard = extractMetaValues(html, "name", "twitter:card")
  const twTitle = extractMetaValues(html, "name", "twitter:title")
  const twDesc = extractMetaValues(html, "name", "twitter:description")
  check("complete OG + Twitter card tags", ogTitle.length === 1 && ogDesc.length === 1 && twCard[0] === "summary_large_image" && twTitle.length === 1 && twDesc.length === 1)

  // Alternates
  const alternates = extractLinksByRel(html, "alternate")
  const mdAlt = alternates.find((a) => a.type === "text/markdown")
  const txtAlt = alternates.find((a) => a.type === "text/plain")
  const altBroken = alternates
    .map((a) => ({ a, res: resolveLocalRef(a.href, absPath) }))
    .filter(({ res }) => res && !existsFile(res.file))
  check("alternate Markdown and llms.txt links exist and resolve", Boolean(mdAlt && txtAlt && altBroken.length === 0), alternates.map((a) => `${a.type}:${a.href}`).join(", "))

  // JSON-LD
  const blocks = extractJsonLdBlocks(html)
  let parsed = null
  let parseErr = ""
  if (blocks.length === 1) {
    try {
      parsed = JSON.parse(blocks[0])
    } catch (err) {
      parseErr = err.message
    }
  }
  check("single valid JSON-LD @graph block", blocks.length === 1 && parsed && parsed["@context"] === "https://schema.org" && Array.isArray(parsed["@graph"]), parseErr || `${parsed?.["@graph"]?.length ?? 0} nodes`)

  if (parsed?.["@graph"]) {
    const types = new Set(parsed["@graph"].map((n) => n["@type"]))
    const missingTypes = expectedGraphTypes.filter((t) => !types.has(t))
    check("expected JSON-LD @graph types present", missingTypes.length === 0, missingTypes.length ? `missing: ${missingTypes.join(", ")}` : [...types].join(", "))

    if (!expectFaqPage) {
      check("no hidden FAQPage JSON-LD on homepage", !types.has("FAQPage"), types.has("FAQPage") ? "unexpected FAQPage" : "compliant")
    } else {
      const faqNode = parsed["@graph"].find((n) => n["@type"] === "FAQPage")
      const domPairs = []
      for (const m of html.matchAll(/<article\b[^>]*class="[^"]*\bqa-item\b[^"]*"[^>]*>([\s\S]*?)<\/article>/gi)) {
        const qm = m[1].match(/<h3\b[^>]*>([\s\S]*?)<\/h3>/i)
        const am = m[1].match(/<p\b[^>]*class="[^"]*\bqa-a\b[^"]*"[^>]*>([\s\S]*?)<\/p>/i)
        if (qm && am) domPairs.push({ q: stripTags(qm[1]), a: stripTags(am[1]) })
      }
      const schemaPairs = (faqNode?.mainEntity || []).map((item) => ({
        q: flat(item.name),
        a: flat(item.acceptedAnswer?.text),
      }))
      const exactMatch = domPairs.length >= 10 && domPairs.length === schemaPairs.length && domPairs.every((p, i) => p.q === schemaPairs[i].q && p.a === schemaPairs[i].a)
      check("FAQPage JSON-LD matches visible DOM Q&As 1:1", exactMatch, `DOM=${domPairs.length}, JSON-LD=${schemaPairs.length}`)
    }

    const fabricated = findFabricatedKeys(parsed)
    check("no fabricated ratings/reviews/counts in JSON-LD", fabricated.length === 0, fabricated.join(", "))

    const appNode = parsed["@graph"].find((n) => n["@type"] === "SoftwareApplication")
    check("SoftwareApplication metadata complete", Boolean(appNode && appNode.applicationSubCategory === "Agentic design tool" && appNode.isAccessibleForFree === true && appNode.offers?.price === "0" && appNode.license === "https://opensource.org/licenses/MIT" && appNode.codeRepository && appNode.downloadUrl && appNode.dateModified))
  }

  // Tables
  if (minTables > 0) {
    const tables = [...html.matchAll(/<table\b[^>]*>([\s\S]*?)<\/table>/gi)].map((m) => m[1])
    const allHaveTh = tables.every((t) => /<thead\b/i.test(t) && /<th\b[^>]*scope="col"/i.test(t) && /<th\b[^>]*scope="row"/i.test(t))
    check(`semantic <table> elements with col/row <th> headers (>= ${minTables})`, tables.length >= minTables && allHaveTh, `${tables.length} table(s)`)
  }

  // Entity definition check in first 60 words of lead / main content
  const mainText = relPath === "compare/index.html"
    ? stripTags((html.match(/<p\b[^>]*class="[^"]*\blead\b[^"]*"[^>]*>([\s\S]*?)<\/p>/i) || [])[1] || "")
    : stripTags((html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/i) || [])[1] || "")
  const first60 = mainText.split(/\s+/).slice(0, 60).join(" ")
  const hasEntity = /\bDezzi\b/.test(first60) && /\bopen-source\b/i.test(first60) && /\bagentic design tool\b/i.test(first60)
  check("first-60-words entity definition (Dezzi + open-source + agentic design tool)", hasEntity, `${first60.split(/\s+/).length} words scanned`)

  // Internal link resolution
  const brokenLinks = []
  for (const tag of [...extractTags(html, "a"), ...extractTags(html, "link"), ...extractTags(html, "img")]) {
    const attr = parseAttr(tag, "href") ?? parseAttr(tag, "src")
    if (!attr) continue
    const res = resolveLocalRef(attr, absPath)
    if (!res) continue
    if (!existsFile(res.file)) brokenLinks.push(`${attr} -> missing ${path.relative(ROOT, res.file)}`)
    else if (res.fragment && res.file === absPath && !ids.has(res.fragment)) brokenLinks.push(`${attr} -> missing #${res.fragment}`)
  }
  check("all local links and assets resolve", brokenLinks.length === 0, brokenLinks.slice(0, 5).join("; "))
}

function auditGeneratedTextArtifacts() {
  console.log("\n[robots.txt, sitemap.xml, llms.txt, Markdown mirrors]")
  const robotsPath = path.join(ROOT, "robots.txt")
  const robots = existsFile(robotsPath) ? fs.readFileSync(robotsPath, "utf8") : ""
  const robotsOk = /User-agent:\s*\*/.test(robots) &&
    /Allow:\s*\//.test(robots) &&
    /OAI-SearchBot/.test(robots) &&
    /ClaudeBot/.test(robots) &&
    /PerplexityBot/.test(robots) &&
    robots.includes(`Sitemap: ${SITE_ORIGIN}sitemap.xml`)
  check("robots.txt allows crawlers + AI bots and declares Sitemap", robotsOk)

  const sitemapPath = path.join(ROOT, "sitemap.xml")
  const sitemap = existsFile(sitemapPath) ? fs.readFileSync(sitemapPath, "utf8") : ""
  const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim())
  const lastmods = [...sitemap.matchAll(/<lastmod>([^<]+)<\/lastmod>/g)].map((m) => m[1].trim())
  const expectedLocs = [
    SITE_ORIGIN,
    `${SITE_ORIGIN}compare/`,
    `${SITE_ORIGIN}index.md`,
    `${SITE_ORIGIN}compare/index.md`,
    `${SITE_ORIGIN}setup.md`,
    `${SITE_ORIGIN}llms.txt`,
    `${SITE_ORIGIN}llms-full.txt`,
  ]
  const missingLocs = expectedLocs.filter((u) => !locs.includes(u))
  const badDates = lastmods.filter((d) => !/^\d{4}-\d{2}-\d{2}$/.test(d))
  const missingFiles = locs.filter((u) => {
    if (!u.startsWith(SITE_ORIGIN)) return true
    const rel = u.slice(SITE_ORIGIN.length)
    const target = rel === "" || rel.endsWith("/") ? path.join(ROOT, rel, "index.html") : path.join(ROOT, rel)
    return !existsFile(target)
  })
  check("sitemap.xml covers all canonical URLs with valid ISO <lastmod> and existing files", missingLocs.length === 0 && badDates.length === 0 && missingFiles.length === 0 && locs.length === lastmods.length, `${locs.length} URL(s)`)

  const entity = JSON.parse(fs.readFileSync(path.join(HERE, "dezzi-entity.json"), "utf8"))
  const toolNames = entity.mcp.tools.map((t) => t.name)

  for (const rel of ["llms.txt", "llms-full.txt", "index.md", "compare/index.md", "setup.md"]) {
    const abs = path.join(ROOT, rel)
    const text = existsFile(abs) ? fs.readFileSync(abs, "utf8") : ""
    const hasCore = text.length > 500 && /\bDezzi\b/.test(text)
    check(`${rel} exists and is substantive`, hasCore, `${Buffer.byteLength(text, "utf8")} bytes`)
  }

  const setupMd = fs.readFileSync(path.join(ROOT, "setup.md"), "utf8")
  const all11InSetup = toolNames.every((name) => setupMd.includes(name))
  check("setup.md documents http://127.0.0.1:5747/mcp (never stdio), Agent Plugins, and all 11 MCP tools", setupMd.includes("http://127.0.0.1:5747/mcp") && /never/i.test(setupMd) && /stdio/i.test(setupMd) && setupMd.includes("claude plugin install dezzi") && all11InSetup)

  const llmsTxt = fs.readFileSync(path.join(ROOT, "llms.txt"), "utf8")
  const full = fs.readFileSync(path.join(ROOT, "llms-full.txt"), "utf8")
  const complete = ["index.md", "setup.md", "compare/index.md"].every((file) =>
    full.includes(fs.readFileSync(path.join(ROOT, file), "utf8").trimEnd()))
  check("llms.txt links the complete single-file documentation", llmsTxt.includes(`${SITE_ORIGIN}llms-full.txt`) && complete)
  const all11InLlms = toolNames.every((name) => llmsTxt.includes(name))
  check("llms.txt links setup.md, index.md, compare/index.md, and names all 11 MCP tools", llmsTxt.includes(`${SITE_ORIGIN}setup.md`) && llmsTxt.includes(`${SITE_ORIGIN}index.md`) && llmsTxt.includes(`${SITE_ORIGIN}compare/index.md`) && all11InLlms)
}

function auditForbiddenStrings() {
  console.log("\n[published brand hygiene & generator freshness]")
  const workflow = fs.readFileSync(path.join(ROOT, ".github", "workflows", "pages.yml"), "utf8")
  const glob = (pattern) => new RegExp(`^${pattern.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, "[^/]*").replace(/\?/g, "[^/]")}$`)
  const patterns = [...workflow.matchAll(/--exclude\s+(\S+)/g)].map((m) => m[1].replace(/^(["'])(.*)\1$/, "$2"))
  const rules = patterns.map((p) => (p.startsWith("/") ? { anchored: true, re: glob(p.slice(1)) } : { anchored: false, re: glob(p) }))
  const excluded = (file) => {
    const parts = path.relative(ROOT, file).split(path.sep)
    return rules.some(({ anchored, re }) => (anchored ? parts.some((_, k) => re.test(parts.slice(0, k + 1).join("/"))) : parts.some((part) => re.test(part))))
  }
  const TEXT_EXT = new Set([".html", ".css", ".js", ".mjs", ".json", ".md", ".txt", ".svg", ".xml", ".webmanifest"])
  const hits = []
  let scanned = 0
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name.startsWith(".") || entry.name === "node_modules") continue
      const full = path.join(dir, entry.name)
      if (full === path.join(ROOT, "film", "iterations")) continue
      if (entry.isDirectory()) walk(full)
      else if (!excluded(full) && TEXT_EXT.has(path.extname(full).toLowerCase())) {
        scanned += 1
        fs.readFileSync(full, "utf8").split("\n").forEach((line, idx) => {
          const m = FORBIDDEN_RE.exec(line)
          if (m) hits.push(`${path.relative(ROOT, full)}:${idx + 1} "${m[0]}"`)
        })
      }
    }
  }
  walk(ROOT)
  check("zero forbidden internal/legacy brand strings in published files", hits.length === 0, hits.length ? hits.slice(0, 5).join(", ") : `${scanned} text file(s) clean`)

  let genOk = false
  let genDetail = ""
  try {
    genDetail = execFileSync(process.execPath, [path.join(HERE, "aeo-gen.mjs"), "--check"], { encoding: "utf8" }).trim()
    genOk = true
  } catch (err) {
    genDetail = (err.stderr || err.message || "").trim().split("\n")[0]
  }
  check("aeo-gen.mjs --check passes (generated outputs match source)", genOk, genDetail)
}

async function auditHttp(baseUrl) {
  console.log(`\n[HTTP 200 & MIME checks @ ${baseUrl}]`)
  const endpoints = [
    ["/", "text/html"],
    ["/compare/", "text/html"],
    ["/robots.txt", "text/plain"],
    ["/sitemap.xml", "application/xml"],
    ["/llms.txt", "text/plain"],
    ["/llms-full.txt", "text/plain"],
    ["/index.md", "text/markdown"],
    ["/compare/index.md", "text/markdown"],
    ["/setup.md", "text/markdown"],
    ["/assets/og.jpg", "image/jpeg"],
  ]
  for (const [ep, expectedMime] of endpoints) {
    try {
      const res = await fetch(`${baseUrl}${ep}`)
      const ct = res.headers.get("content-type") || ""
      check(`GET ${ep} -> 200 ${expectedMime}`, res.status === 200 && ct.toLowerCase().includes(expectedMime), `status=${res.status}, content-type=${ct}`)
    } catch (err) {
      check(`GET ${ep} -> 200 ${expectedMime}`, false, err.message)
    }
  }
}

async function main() {
  console.log(`Dezzi AEO & SEO Audit — ${ROOT}`)
  auditHtmlPage({
    relPath: "index.html",
    expectedCanonical: SITE_ORIGIN,
    expectFaqPage: false,
    expectedGraphTypes: ["Person", "WebSite", "SoftwareApplication", "WebPage"],
    minTables: 0,
  })
  auditHtmlPage({
    relPath: "compare/index.html",
    expectedCanonical: `${SITE_ORIGIN}compare/`,
    expectFaqPage: true,
    expectedGraphTypes: ["Person", "WebSite", "SoftwareApplication", "WebPage", "BreadcrumbList", "FAQPage"],
    minTables: 3,
  })
  auditGeneratedTextArtifacts()
  auditForbiddenStrings()
  if (BASE_URL) await auditHttp(BASE_URL)

  console.log(`\nSummary: ${passed} passed, ${failed} failed`)
  if (failed > 0) {
    for (const f of failures) console.error(`  FAIL: ${f}`)
    process.exit(1)
  }
}

await main()
