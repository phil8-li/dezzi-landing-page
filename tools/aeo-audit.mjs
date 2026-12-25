#!/usr/bin/env node
/**
 * Zero-dependency SEO, AEO, metadata & truth-guard auditor for the Dezzi landing page.
 *
 * Audits index.html, setup/index.html, compatibility/index.html, demo/index.html,
 * compare/index.html, 404.html, LICENSE, robots.txt, sitemap.xml, llms.txt,
 * llms-full.txt, and all Markdown mirrors against SEO, AEO, metadata, and accuracy gates.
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

function auditHtmlPage({ relPath, expectedCanonical, expectFaqPage, expectedGraphTypes, minTables = 0, requireDatedCheck = false }) {
  console.log(`\n[${relPath}]`)
  const absPath = path.join(ROOT, relPath)
  if (!existsFile(absPath)) {
    check(`${relPath} exists`, false, "file missing")
    return
  }
  const html = fs.readFileSync(absPath, "utf8")
  const ids = collectIds(html)

  const titles = [...html.matchAll(/<title\b[^>]*>([\s\S]*?)<\/title>/gi)].map((m) => flat(decodeEntities(m[1])))
  check("single <title> (30-80 chars)", titles.length === 1 && titles[0].length >= 30 && titles[0].length <= 80, titles[0] ? `${titles[0].length} chars: "${titles[0]}"` : "missing")

  const descs = extractMetaValues(html, "name", "description")
  check("single <meta name=description> (70-185 chars)", descs.length === 1 && descs[0].length >= 70 && descs[0].length <= 185, descs[0] ? `${descs[0].length} chars` : "missing")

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

  const alternates = extractLinksByRel(html, "alternate")
  const mdAlt = alternates.find((a) => a.type === "text/markdown")
  const txtAlt = alternates.find((a) => a.type === "text/plain")
  const altBroken = alternates
    .map((a) => ({ a, res: resolveLocalRef(a.href, absPath) }))
    .filter(({ res }) => res && !existsFile(res.file))
  check("alternate Markdown and llms.txt links exist and resolve", Boolean(mdAlt && txtAlt && altBroken.length === 0), alternates.map((a) => `${a.type}:${a.href}`).join(", "))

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
      check("no hidden FAQPage JSON-LD", !types.has("FAQPage"), types.has("FAQPage") ? "unexpected FAQPage" : "compliant")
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

    const personNode = parsed["@graph"].find((n) => n["@type"] === "Person")
    const personSameAs = Array.isArray(personNode?.sameAs) ? personNode.sameAs : []
    check("Person node attributes Haoyang (Phil) Li + https://www.haoyangli.com/", Boolean(personNode && personSameAs.includes("https://www.haoyangli.com/") && personSameAs.includes("https://github.com/phil8-li")))

    const appNode = parsed["@graph"].find((n) => n["@type"] === "SoftwareApplication")
    const srcNode = parsed["@graph"].find((n) => n["@type"] === "SoftwareSourceCode")
    check(
      "SoftwareApplication + SoftwareSourceCode metadata complete (codeRepository on SoftwareSourceCode only)",
      Boolean(
        appNode &&
        appNode.applicationSubCategory === "Agentic design tool" &&
        appNode.isAccessibleForFree === true &&
        appNode.offers?.price === "0" &&
        appNode.license === "https://opensource.org/licenses/MIT" &&
        appNode.softwareVersion === "0.1.1" &&
        appNode.downloadUrl &&
        appNode.dateModified &&
        !("codeRepository" in appNode) &&
        srcNode &&
        srcNode.codeRepository === "https://github.com/phil8-li/dezzi" &&
        srcNode.targetProduct?.["@id"] === appNode["@id"]
      )
    )
  }

  if (minTables > 0) {
    const tables = [...html.matchAll(/<table\b[^>]*>([\s\S]*?)<\/table>/gi)].map((m) => m[1])
    const allHaveTh = tables.every((t) => /<thead\b/i.test(t) && /<th\b[^>]*scope="col"/i.test(t) && /<th\b[^>]*scope="row"/i.test(t))
    check(`semantic <table> elements with col/row <th> headers (>= ${minTables})`, tables.length >= minTables && allHaveTh, `${tables.length} table(s)`)
  }

  if (requireDatedCheck) {
    const datedOk = /Checked against.*?2026-\d{2}-\d{2}/i.test(stripTags(html))
    check("compatibility table carries explicit checked date", datedOk)
  }

  // Visible entity definition check (no .visually-hidden definition on homepage!)
  if (relPath === "index.html") {
    const hiddenDef = /<p\b[^>]*class="[^"]*\bvisually-hidden\b[^"]*"[^>]*>[^<]*agentic design tool/i.test(html)
    check("homepage plain definition is visible (not visually-hidden)", !hiddenDef)
  }
  const defScope = relPath === "index.html"
    ? stripTags((html.match(/<p\b[^>]*class="[^"]*\bsection-def\b[^"]*"[^>]*>([\s\S]*?)<\/p>/i) || [])[1] || "")
    : stripTags((html.match(/<p\b[^>]*class="[^"]*\blead\b[^"]*"[^>]*>([\s\S]*?)<\/p>/i) || [])[1] || "")
  const first60 = defScope.split(/\s+/).slice(0, 60).join(" ")
  const hasEntity = /\bDezzi\b/.test(first60) && /\bopen-source\b/i.test(first60) && /\bagentic design tool\b/i.test(first60)
  check("visible entity definition (Dezzi + open-source + agentic design tool)", hasEntity, `${first60.split(/\s+/).filter(Boolean).length} words scanned`)

  const codeBoxes = extractTags(html, "pre").filter((t) => /\bcode-box\b/.test(parseAttr(t, "class") || ""))
  if (codeBoxes.length > 0) {
    const badCodeBoxes = codeBoxes.filter((t) =>
      parseAttr(t, "tabindex") !== "0" ||
      parseAttr(t, "role") !== "region" ||
      !(parseAttr(t, "aria-label") || "").trim()
    )
    check("all scrollable <pre class=code-box> regions are keyboard-focusable and labeled", badCodeBoxes.length === 0, `${codeBoxes.length} code block(s)`)
  }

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
  console.log("\n[robots.txt, sitemap.xml, llms.txt, 404.html, LICENSE, Markdown mirrors]")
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
    `${SITE_ORIGIN}setup/`,
    `${SITE_ORIGIN}compatibility/`,
    `${SITE_ORIGIN}demo/`,
    `${SITE_ORIGIN}compare/`,
  ]
  const exactHtmlOnly = locs.length === expectedLocs.length && expectedLocs.every((u) => locs.includes(u))
  const badDates = lastmods.filter((d) => !/^\d{4}-\d{2}-\d{2}$/.test(d))
  const uniqueDates = new Set(lastmods)
  const missingFiles = locs.filter((u) => {
    if (!u.startsWith(SITE_ORIGIN)) return true
    const rel = u.slice(SITE_ORIGIN.length)
    const target = rel === "" || rel.endsWith("/") ? path.join(ROOT, rel, "index.html") : path.join(ROOT, rel)
    return !existsFile(target)
  })
  check("sitemap.xml lists canonical HTML pages only with consistent ISO <lastmod>", exactHtmlOnly && badDates.length === 0 && uniqueDates.size === 1 && missingFiles.length === 0 && locs.length === lastmods.length, `${locs.length} URL(s), lastmod=${[...uniqueDates].join(",")}`)

  check("404.html exists with noindex", existsFile(path.join(ROOT, "404.html")) && /noindex/i.test(fs.readFileSync(path.join(ROOT, "404.html"), "utf8")))
  check("MIT LICENSE file exists in landing repo", existsFile(path.join(ROOT, "LICENSE")) && /MIT License/.test(fs.readFileSync(path.join(ROOT, "LICENSE"), "utf8")))

  const entity = JSON.parse(fs.readFileSync(path.join(HERE, "dezzi-entity.json"), "utf8"))
  const toolNames = entity.mcp.tools.map((t) => t.name)

  for (const rel of ["llms.txt", "llms-full.txt", "index.md", "setup.md", "compatibility/index.md", "demo/index.md", "compare/index.md"]) {
    const abs = path.join(ROOT, rel)
    const text = existsFile(abs) ? fs.readFileSync(abs, "utf8") : ""
    const hasCore = text.length > 500 && /\bDezzi\b/.test(text)
    check(`${rel} exists and is substantive`, hasCore, `${Buffer.byteLength(text, "utf8")} bytes`)
  }

  const setupMd = fs.readFileSync(path.join(ROOT, "setup.md"), "utf8")
  const all11InSetup = toolNames.every((name) => setupMd.includes(name))
  const mcpBeforePlugin = setupMd.indexOf("Option A — Add the Remote HTTP MCP server manually") < setupMd.indexOf("Option B — Install the Agent Plugin")
  check("setup.md puts verified HTTP MCP before untested Agent Plugins and documents all 11 MCP tools", setupMd.includes("http://127.0.0.1:5747/mcp") && /never/i.test(setupMd) && /stdio/i.test(setupMd) && mcpBeforePlugin && /Untested/.test(setupMd) && all11InSetup)

  const llmsTxt = fs.readFileSync(path.join(ROOT, "llms.txt"), "utf8")
  const full = fs.readFileSync(path.join(ROOT, "llms-full.txt"), "utf8")
  const complete = ["index.md", "setup.md", "compatibility/index.md", "demo/index.md", "compare/index.md"].every((file) =>
    full.includes(fs.readFileSync(path.join(ROOT, file), "utf8").trimEnd()))
  check("llms.txt links the complete single-file documentation", llmsTxt.includes(`${SITE_ORIGIN}llms-full.txt`) && complete)
  const all11InLlms = toolNames.every((name) => llmsTxt.includes(name))
  check("llms.txt links all page guides and names all 11 MCP tools", llmsTxt.includes(`${SITE_ORIGIN}setup.md`) && llmsTxt.includes(`${SITE_ORIGIN}compatibility/`) && llmsTxt.includes(`${SITE_ORIGIN}demo/`) && llmsTxt.includes(`${SITE_ORIGIN}compare/index.md`) && all11InLlms)
}

function auditTruthGuards() {
  console.log("\n[truth guards across published copy]")
  const targets = [
    "index.html",
    "index.md",
    "setup/index.html",
    "setup.md",
    "compatibility/index.html",
    "compatibility/index.md",
    "demo/index.html",
    "demo/index.md",
    "compare/index.html",
    "compare/index.md",
    "llms.txt",
    "llms-full.txt",
  ]
  const standaloneHits = []
  const spaceDrawHits = []
  const local100Hits = []
  const npxNoCloneHits = []
  const signedHits = []
  const v012Hits = []

  for (const rel of targets) {
    const abs = path.join(ROOT, rel)
    if (!existsFile(abs)) continue
    let raw = fs.readFileSync(abs, "utf8")
    // Strip JSON-LD script, style blocks, and fenced/pre code blocks before checking prose sentences.
    const prose = rel.endsWith(".html")
      ? stripTags(raw.replace(/<script\b[\s\S]*?<\/script>/gi, " ").replace(/<style\b[\s\S]*?<\/style>/gi, " ").replace(/<pre\b[\s\S]*?<\/pre>/gi, " "))
      : raw.replace(/```[\s\S]*?```/g, " ")

    if (/\bstandalone\b/i.test(prose)) standaloneHits.push(rel)
    if (/Hold Space to circle/i.test(prose)) spaceDrawHits.push(rel)
    if (/100%\s*local/i.test(prose)) local100Hits.push(rel)

    // Sentence-level checks for npx dezzi, signed/notarized, and 0.1.2.
    const sentences = prose.split(/(?<=[.!?])\s+|\n+/)
    for (const s of sentences) {
      if (/\bnpx dezzi\b/i.test(s) && !/\b(?:clone|checkout|inside|folder)\b/i.test(s)) {
        npxNoCloneHits.push(`${rel}: "${s.slice(0, 90)}"`)
      }
      if (/\b(?:signed|notarized)\b/i.test(s) && !/\?\s*$/.test(s) && !/\b(?:not|un|no|never)\b/i.test(s)) {
        signedHits.push(`${rel}: "${s.slice(0, 90)}"`)
      }
      if (/\b0\.1\.2\b/.test(s) && !/\b(?:not shipped|unshipped|draft|not released)\b/i.test(s)) {
        v012Hits.push(`${rel}: "${s.slice(0, 90)}"`)
      }
    }
  }

  check("no false 'standalone' Mac app claim", standaloneHits.length === 0, standaloneHits.join(", "))
  check("no false 'Hold Space to circle' claim", spaceDrawHits.length === 0, spaceDrawHits.join(", "))
  check("no false '100% local' claim", local100Hits.length === 0, local100Hits.join(", "))
  check("every prose 'npx dezzi' mention states clone/checkout context", npxNoCloneHits.length === 0, npxNoCloneHits.slice(0, 3).join("; "))
  check("no unnegated 'signed' or 'notarized' claim", signedHits.length === 0, signedHits.slice(0, 3).join("; "))
  check("no shipped '0.1.2' claim", v012Hits.length === 0, v012Hits.slice(0, 3).join("; "))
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
    ["/setup/", "text/html"],
    ["/compatibility/", "text/html"],
    ["/demo/", "text/html"],
    ["/compare/", "text/html"],
    ["/robots.txt", "text/plain"],
    ["/sitemap.xml", "application/xml"],
    ["/llms.txt", "text/plain"],
    ["/llms-full.txt", "text/plain"],
    ["/index.md", "text/markdown"],
    ["/setup.md", "text/markdown"],
    ["/compatibility/index.md", "text/markdown"],
    ["/demo/index.md", "text/markdown"],
    ["/compare/index.md", "text/markdown"],
    ["/assets/og.jpg", "image/jpeg"],
    ["/assets/shots/demo/after.webp", "image/webp"],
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
    expectedGraphTypes: ["Person", "WebSite", "SoftwareApplication", "SoftwareSourceCode", "WebPage"],
    minTables: 0,
  })
  auditHtmlPage({
    relPath: "setup/index.html",
    expectedCanonical: `${SITE_ORIGIN}setup/`,
    expectFaqPage: false,
    expectedGraphTypes: ["Person", "WebSite", "SoftwareApplication", "SoftwareSourceCode", "WebPage", "BreadcrumbList"],
    minTables: 2,
  })
  auditHtmlPage({
    relPath: "compatibility/index.html",
    expectedCanonical: `${SITE_ORIGIN}compatibility/`,
    expectFaqPage: false,
    expectedGraphTypes: ["Person", "WebSite", "SoftwareApplication", "SoftwareSourceCode", "WebPage", "BreadcrumbList"],
    minTables: 3,
    requireDatedCheck: true,
  })
  auditHtmlPage({
    relPath: "demo/index.html",
    expectedCanonical: `${SITE_ORIGIN}demo/`,
    expectFaqPage: false,
    expectedGraphTypes: ["Person", "WebSite", "SoftwareApplication", "SoftwareSourceCode", "WebPage", "BreadcrumbList", "ImageObject"],
    minTables: 2,
  })
  auditHtmlPage({
    relPath: "compare/index.html",
    expectedCanonical: `${SITE_ORIGIN}compare/`,
    expectFaqPage: true,
    expectedGraphTypes: ["Person", "WebSite", "SoftwareApplication", "SoftwareSourceCode", "WebPage", "BreadcrumbList", "FAQPage"],
    minTables: 3,
  })
  auditGeneratedTextArtifacts()
  auditTruthGuards()
  auditForbiddenStrings()
  if (BASE_URL) await auditHttp(BASE_URL)

  console.log(`\nSummary: ${passed} passed, ${failed} failed`)
  if (failed > 0) {
    for (const f of failures) console.error(`  FAIL: ${f}`)
    process.exit(1)
  }
}

await main()
