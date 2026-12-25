#!/usr/bin/env node
/**
 * Single-source AEO & SEO generator for the Dezzi landing page (zero external deps).
 *
 * Reads tools/dezzi-entity.json + index.html and generates:
 *   - index.html JSON-LD @graph between <!-- AEO:JSONLD:START --> and <!-- AEO:JSONLD:END -->
 *   - index.md
 *   - setup/index.html and setup.md
 *   - compatibility/index.html and compatibility/index.md
 *   - demo/index.html and demo/index.md
 *   - compare/index.html and compare/index.md
 *   - 404.html
 *   - llms.txt and llms-full.txt
 *   - robots.txt
 *   - sitemap.xml (canonical HTML pages only)
 *
 * Usage:
 *   node tools/aeo-gen.mjs          # generate / update all files in place
 *   node tools/aeo-gen.mjs --check  # exit 0 if all generated files are up to date, else 1
 */

import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const HERE = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(HERE, "..")
const ENTITY_PATH = path.join(HERE, "dezzi-entity.json")
const INDEX_PATH = path.join(ROOT, "index.html")
const CHECK_MODE = process.argv.includes("--check")

const START_MARK = "<!-- AEO:JSONLD:START -->"
const END_MARK = "<!-- AEO:JSONLD:END -->"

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
  copy: "\u00a9",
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

function escapeHtml(str) {
  return String(str || "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
}

function flat(str) {
  return String(str || "").replace(/\s+/g, " ").trim()
}

function stripTags(html) {
  return flat(decodeEntities(String(html || "").replace(/<!--[\s\S]*?-->/g, "").replace(/<svg\b[\s\S]*?<\/svg>/gi, "").replace(/<[^>]+>/g, "")))
}

function parseMetaContent(html, attrName, attrVal) {
  const metas = html.match(/<meta\b[^>]*>/gi) || []
  const target = attrVal.toLowerCase()
  for (const tag of metas) {
    const km = tag.match(new RegExp(`\\b${attrName}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, "i"))
    if (!km || (km[1] ?? km[2] ?? "").toLowerCase() !== target) continue
    const cm = tag.match(/\bcontent\s*=\s*(?:"([^"]*)"|'([^']*)')/i)
    if (cm) return flat(decodeEntities(cm[1] ?? cm[2] ?? ""))
  }
  return ""
}

function parseTitle(html) {
  const m = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)
  return m ? flat(decodeEntities(m[1])) : ""
}

function formatLongDate(iso) {
  const [y, m, d] = iso.split("-").map(Number)
  const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]
  return `${months[(m || 1) - 1]} ${d}, ${y}`
}

/* ---------- JSON-LD core ---------- */

function buildCoreGraphNodes(entity, dateModified) {
  const base = entity.url.replace(/\/+$/, "") + "/"
  const authorId = `${base}#author`
  const siteId = `${base}#website`
  const appId = `${base}#dezzi`
  const sourceId = `${base}#source`

  return {
    base,
    authorId,
    siteId,
    appId,
    sourceId,
    author: {
      "@type": entity.owner.type,
      "@id": authorId,
      name: entity.owner.name,
      alternateName: entity.owner.alternateName,
      url: entity.owner.url,
      sameAs: entity.owner.sameAs,
    },
    website: {
      "@type": "WebSite",
      "@id": siteId,
      url: base,
      name: entity.siteName,
      inLanguage: "en",
      publisher: { "@id": authorId },
    },
    app: {
      "@type": "SoftwareApplication",
      "@id": appId,
      name: entity.name,
      description: entity.description,
      disambiguatingDescription: entity.disambiguatingDescription,
      applicationCategory: entity.applicationCategory,
      applicationSubCategory: entity.applicationSubCategory,
      operatingSystem: entity.operatingSystem,
      softwareRequirements: entity.softwareRequirements,
      softwareVersion: entity.softwareVersion,
      license: entity.license,
      isAccessibleForFree: true,
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      url: base,
      downloadUrl: entity.downloadUrl,
      featureList: entity.featureList,
      author: { "@id": authorId },
      publisher: { "@id": authorId },
      sameAs: entity.sameAs,
      dateModified,
    },
    sourceCode: {
      "@type": "SoftwareSourceCode",
      "@id": sourceId,
      name: `${entity.name} source code`,
      codeRepository: entity.codeRepository,
      license: entity.license,
      programmingLanguage: ["TypeScript", "JavaScript"],
      targetProduct: { "@id": appId },
      author: { "@id": authorId },
      dateModified,
    },
  }
}

function buildHomeJsonLd(html, entity, dateModified) {
  const title = parseTitle(html) || entity.title
  const desc = parseMetaContent(html, "name", "description") || entity.description
  const core = buildCoreGraphNodes(entity, dateModified)
  const pageId = `${core.base}#webpage`

  return {
    "@context": "https://schema.org",
    "@graph": [
      core.author,
      core.website,
      { ...core.app, description: desc },
      core.sourceCode,
      {
        "@type": "WebPage",
        "@id": pageId,
        url: core.base,
        name: title,
        description: desc,
        isPartOf: { "@id": core.siteId },
        about: { "@id": core.appId },
        inLanguage: "en",
        dateModified,
      },
    ],
  }
}

function buildSubpageJsonLd(entity, { url, crumbName, title, desc, extraNodes = () => [] }, dateModified) {
  const core = buildCoreGraphNodes(entity, dateModified)
  const pageId = `${url}#webpage`
  return {
    "@context": "https://schema.org",
    "@graph": [
      core.author,
      core.website,
      core.app,
      core.sourceCode,
      {
        "@type": "WebPage",
        "@id": pageId,
        url,
        name: title,
        description: desc,
        isPartOf: { "@id": core.siteId },
        about: { "@id": core.appId },
        inLanguage: "en",
        dateModified,
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${url}#breadcrumb`,
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Dezzi", item: core.base },
          { "@type": "ListItem", position: 2, name: crumbName, item: url },
        ],
      },
      ...extraNodes(pageId, core),
    ],
  }
}

function injectHomeJsonLd(html, entity, dateModified) {
  const startIdx = html.indexOf(START_MARK)
  const endIdx = html.indexOf(END_MARK)
  if (startIdx < 0 || endIdx < 0 || endIdx < startIdx) {
    throw new Error(`index.html must contain ${START_MARK} and ${END_MARK}`)
  }
  const data = buildHomeJsonLd(html, entity, dateModified)
  const safeJson = JSON.stringify(data).replace(/<\/script/gi, "<\\/script")
  const block = `${START_MARK}\n  <script type="application/ld+json">${safeJson}</script>\n  ${END_MARK}`
  return html.slice(0, startIdx) + block + html.slice(endIdx + END_MARK.length)
}

/* ---------- Shared Subpage Shell (compare's fast single-inline-CSS design) ---------- */

const SUBPAGE_CSS = `    @font-face {
      font-family: "Inter";
      src: url("../assets/fonts/InterVariable-latin.woff2") format("woff2");
      font-weight: 100 900;
      font-style: normal;
      font-display: swap;
    }
    @font-face {
      font-family: "Instrument Sans";
      src: url("../assets/fonts/InstrumentSans-latin.woff2") format("woff2");
      font-weight: 400 700;
      font-display: swap;
    }
    :root {
      color-scheme: dark;
      --bg: #000;
      --band-alt: #0b0b0b;
      --elev: #141414;
      --line: rgb(255 255 255 / 0.08);
      --line-strong: rgb(255 255 255 / 0.14);
      --text: #fafafa;
      --text-2: #a1a1aa;
      --text-3: #8a8a93;
      --accent: #798cff;
      --accent-text: #90a3ff;
      --accent-fill: #4a5df9;
      --accent-on: #fff;
      --add: #7ee2a8;
      --warn: #f0b866;
      --del: #f38ba8;
      --nav-frost: rgb(0 0 0 / 0.74);
      --font: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif;
      --display: "Instrument Sans", var(--font);
      --mono: ui-monospace, "SF Mono", SFMono-Regular, Menlo, Consolas, monospace;
      --wrap: 1120px;
      --wrap-wide: 1240px;
      --gutter: clamp(20px, 4vw, 40px);
      --radius-control: 10px;
      --radius-frame: 20px;
      --radius-table: 14px;
      --ease-hover: cubic-bezier(0.4, 0, 0.2, 1);
    }
    *, *::before, *::after { box-sizing: border-box; }
    html {
      background: var(--bg);
      color: var(--text);
      font-family: var(--font);
      font-size: 16px;
      line-height: 1.625;
      font-feature-settings: "cv11", "ss01";
      -webkit-font-smoothing: antialiased;
      scroll-behavior: smooth;
      scroll-padding-top: 80px;
    }
    @media (prefers-reduced-motion: reduce) { html { scroll-behavior: auto; } }
    body { margin: 0; background: var(--bg); color: var(--text); overflow-x: clip; }
    img { display: block; max-width: 100%; height: auto; }
    a {
      color: var(--text);
      text-decoration-color: rgb(255 255 255 / 0.3);
      text-underline-offset: 3px;
      text-decoration-thickness: 1px;
      transition: color 150ms var(--ease-hover), text-decoration-color 150ms var(--ease-hover);
    }
    a:hover { text-decoration-color: currentColor; }
    :focus-visible { outline: 2px solid var(--accent); outline-offset: 3px; border-radius: 6px; }
    .skip {
      position: absolute;
      top: 12px;
      left: 12px;
      z-index: 100;
      padding: 10px 14px;
      border-radius: var(--radius-control);
      background: var(--text);
      color: #0b0b0b;
      font-weight: 600;
      text-decoration: none;
      transform: translateY(-200%);
    }
    .skip:focus-visible { transform: none; }
    .wrap {
      width: 100%;
      max-width: calc(var(--wrap-wide) + 2 * var(--gutter));
      margin-inline: auto;
      padding-inline: var(--gutter);
    }
    .site-nav {
      position: sticky;
      top: 0;
      z-index: 40;
      background: var(--nav-frost);
      -webkit-backdrop-filter: blur(18px) saturate(1.6);
      backdrop-filter: blur(18px) saturate(1.6);
      border-bottom: 1px solid var(--line);
    }
    .nav-inner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px 24px;
      min-height: 64px;
      padding-block: 10px;
      flex-wrap: wrap;
    }
    .brand-group { display: flex; align-items: center; gap: 10px; min-width: 0; }
    .brand {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      min-height: 36px;
      text-decoration: none;
      font: 600 15px/1 var(--display);
      letter-spacing: -0.02em;
      color: var(--text);
      white-space: nowrap;
    }
    .crumb-sep { color: var(--text-3); font-family: var(--mono); font-size: 13px; }
    .crumb-cur { color: var(--text-2); font-size: 14px; white-space: nowrap; }
    .nav-links { display: flex; align-items: center; gap: 14px 18px; flex-wrap: wrap; }
    .nav-links a:not(.btn) {
      text-decoration: none;
      color: var(--text-2);
      font-size: 14px;
      white-space: nowrap;
      min-height: 28px;
      display: inline-flex;
      align-items: center;
    }
    .nav-links a:not(.btn):hover,
    .nav-links a[aria-current="page"] { color: var(--text); }
    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      min-height: 44px;
      padding: 0 18px;
      border-radius: var(--radius-control);
      font: 500 15px/1 var(--font);
      letter-spacing: -0.01em;
      text-decoration: none;
      white-space: nowrap;
      transition: background-color 150ms var(--ease-hover), border-color 150ms var(--ease-hover);
    }
    .btn-sm { min-height: 36px; padding: 0 14px; font-size: 14px; }
    .btn-primary { background: var(--text); color: #0b0b0b; }
    .btn-primary:hover { background: #fff; text-decoration: none; }
    .btn-secondary {
      background: rgb(255 255 255 / 0.03);
      color: var(--text);
      border: 1px solid var(--line-strong);
    }
    .btn-secondary:hover { background: rgb(255 255 255 / 0.07); text-decoration: none; }
    .band { width: 100%; padding-block: clamp(48px, 6.5vw, 88px); border-bottom: 1px solid var(--line); }
    .band-0 { background: var(--bg); }
    .band-1 { background: var(--band-alt); }
    .hero { padding-block: clamp(48px, 6.5vw, 84px) clamp(38px, 5vw, 60px); }
    h1 {
      margin: 0 0 16px;
      font: 500 clamp(32px, 4.6vw, 54px)/1.12 var(--display);
      letter-spacing: -0.035em;
      color: var(--text);
      text-wrap: balance;
      max-width: 24ch;
    }
    .lead {
      margin: 0 0 24px;
      font-size: clamp(16px, 1.3vw, 18px);
      line-height: 1.62;
      color: var(--text-2);
      max-width: 72ch;
      text-wrap: pretty;
    }
    .hero-actions { display: flex; flex-wrap: wrap; gap: 10px 12px; margin-bottom: 22px; }
    .meta-strip {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 10px 20px;
      padding-top: 16px;
      border-top: 1px solid var(--line);
      font-size: 14px;
      color: var(--text-3);
    }
    .meta-strip a { color: var(--text-2); display: inline-flex; align-items: center; min-height: 28px; }
    .meta-strip a:hover { color: var(--text); }
    .section-head { margin-bottom: 24px; }
    h2 {
      margin: 0 0 10px;
      font: 500 clamp(24px, 3vw, 38px)/1.14 var(--display);
      letter-spacing: -0.03em;
      color: var(--text);
      text-wrap: balance;
    }
    .section-summary {
      margin: 0;
      font-size: 15.5px;
      line-height: 1.6;
      color: var(--text-2);
      max-width: 74ch;
      text-wrap: pretty;
    }
    h3 {
      margin: 0 0 8px;
      font: 600 18px/1.3 var(--display);
      letter-spacing: -0.015em;
      color: var(--text);
    }
    .sub-heading { margin: 32px 0 12px; }
    .notice {
      margin: 18px 0 0;
      padding: 16px 20px;
      border: 1px solid var(--line-strong);
      border-left: 3px solid var(--warn);
      border-radius: var(--radius-control);
      background: rgb(255 255 255 / 0.025);
      font-size: 14.5px;
      line-height: 1.58;
      color: var(--text-2);
      max-width: 78ch;
    }
    .notice strong { color: var(--text); }
    .scroll-hint { display: none; margin: 0 0 10px; font-family: var(--mono); font-size: 13px; color: var(--text-3); }
    @media (max-width: 1180px) { .scroll-hint { display: block; } }
    .table-scroll {
      width: 100%;
      overflow-x: auto;
      -webkit-overflow-scrolling: touch;
      border: 1px solid var(--line-strong);
      border-radius: var(--radius-table);
      background: var(--bg);
    }
    table {
      width: 100%;
      border-collapse: separate;
      border-spacing: 0;
      text-align: left;
      font-size: 14px;
      line-height: 1.5;
    }
    caption {
      position: absolute;
      width: 1px;
      height: 1px;
      padding: 0;
      margin: -1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
      border: 0;
    }
    .compare-table { min-width: 1120px; font-size: 13.5px; line-height: 1.48; }
    .support-table { min-width: 680px; }
    thead th {
      padding: 13px 14px;
      font-size: 13px;
      font-weight: 600;
      color: var(--text);
      border-bottom: 1px solid var(--line-strong);
      vertical-align: bottom;
    }
    tbody th, tbody td {
      padding: 13px 14px;
      vertical-align: top;
      border-bottom: 1px solid var(--line);
    }
    tbody tr:last-child th, tbody tr:last-child td { border-bottom: 0; }
    tbody th { font-weight: 500; color: var(--text); width: 170px; }
    tbody td { color: var(--text-2); }
    .compare-table thead th:first-child,
    .compare-table tbody th,
    .support-table thead th:first-child,
    .support-table tbody th {
      position: sticky;
      left: 0;
      z-index: 2;
      background: var(--bg);
      border-right: 1px solid var(--line);
    }
    .compare-table .col-dezzi {
      background: var(--elev);
      color: var(--text);
      border-left: 1px solid var(--line-strong);
      border-right: 1px solid var(--line-strong);
    }
    .compare-table thead .col-dezzi { box-shadow: inset 0 2px 0 0 var(--accent); }
    .dezzi-tag { display: inline-flex; align-items: center; gap: 7px; color: var(--accent-text); }
    .dezzi-dot { width: 7px; height: 7px; border-radius: 50%; background: var(--accent); flex: none; }
    .status-ok { color: var(--add); font-weight: 500; }
    .status-no { color: var(--del); font-weight: 500; }
    .status-warn { color: var(--warn); font-weight: 500; }
    .table-note {
      margin: 14px 0 0;
      font-size: 14px;
      line-height: 1.58;
      color: var(--text-3);
      max-width: 84ch;
    }
    code {
      font-family: var(--mono);
      font-size: 0.88em;
      color: var(--text);
      word-break: break-word;
    }
    pre.code-box {
      margin: 12px 0 0;
      padding: 16px 18px;
      overflow-x: auto;
      border: 1px solid var(--line-strong);
      border-radius: var(--radius-table);
      background: var(--elev);
      color: var(--text);
      font: 13px/1.62 var(--mono);
    }
    pre.code-box:focus-visible,
    .table-scroll:focus-visible {
      outline: 2px solid var(--accent);
      outline-offset: 3px;
    }
    pre.code-box code { font-size: inherit; word-break: normal; }
    .diff-del { color: var(--del); display: block; }
    .diff-add { color: var(--add); display: block; }
    .fit-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      border: 1px solid var(--line-strong);
      border-radius: var(--radius-frame);
      overflow: hidden;
      background: rgb(255 255 255 / 0.02);
    }
    .fit-cell { padding: 24px; border-bottom: 1px solid var(--line); }
    .fit-cell:nth-child(odd) { border-right: 1px solid var(--line); }
    .fit-cell.span-2 { grid-column: 1 / -1; border-right: 0; border-bottom: 0; }
    .fit-cell p { margin: 0; font-size: 15px; line-height: 1.6; color: var(--text-2); text-wrap: pretty; }
    @media (max-width: 760px) {
      .fit-grid { grid-template-columns: minmax(0, 1fr); }
      .fit-cell:nth-child(odd) { border-right: 0; }
      .fit-cell.span-2 { grid-column: auto; }
    }
    .alt-heading { margin-top: 40px; margin-bottom: 16px; }
    .alt-list {
      border: 1px solid var(--line-strong);
      border-radius: var(--radius-frame);
      overflow: hidden;
      background: rgb(255 255 255 / 0.02);
    }
    .alt-row {
      display: grid;
      grid-template-columns: minmax(190px, 260px) minmax(0, 1fr);
      gap: 8px 24px;
      padding: 18px 24px;
      border-bottom: 1px solid var(--line);
    }
    .alt-row:last-child { border-bottom: 0; }
    .alt-name { margin: 0; font: 600 15.5px/1.4 var(--display); color: var(--text); }
    .alt-body { margin: 0; font-size: 15px; line-height: 1.6; color: var(--text-2); text-wrap: pretty; }
    @media (max-width: 680px) {
      .alt-row { grid-template-columns: minmax(0, 1fr); padding: 16px 18px; }
    }
    .tools-list {
      margin: 14px 0 0;
      padding: 20px 24px 20px 40px;
      border: 1px solid var(--line-strong);
      border-radius: var(--radius-table);
      background: rgb(255 255 255 / 0.02);
      display: grid;
      gap: 10px;
      font-size: 14.5px;
      color: var(--text-2);
    }
    .shot-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 18px;
    }
    @media (max-width: 960px) { .shot-grid { grid-template-columns: minmax(0, 1fr); } }
    .shot-card {
      margin: 0;
      border: 1px solid var(--line-strong);
      border-radius: var(--radius-table);
      overflow: hidden;
      background: var(--elev);
    }
    .shot-card img { width: 100%; aspect-ratio: 16 / 10; object-fit: cover; }
    .shot-card figcaption {
      padding: 12px 14px;
      border-top: 1px solid var(--line);
      font-size: 13.5px;
      line-height: 1.5;
      color: var(--text-2);
    }
    .shot-card figcaption strong { color: var(--text); }
    .qa-list { border-top: 1px solid var(--line-strong); }
    .qa-item { padding-block: 22px; border-bottom: 1px solid var(--line); }
    .qa-item h3 { margin: 0 0 10px; font-size: 18.5px; font-weight: 500; }
    .qa-a { margin: 0; font-size: 15.5px; line-height: 1.65; color: var(--text-2); max-width: 78ch; text-wrap: pretty; }
    .site-footer { background: var(--bg); padding-block: clamp(40px, 5vw, 64px); }
    .footer-row {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 14px 28px;
      padding-bottom: 22px;
      border-bottom: 1px solid var(--line);
    }
    .footer-links {
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      flex-wrap: wrap;
      gap: 10px 20px;
      font-size: 14px;
    }
    .footer-links a { color: var(--text-2); text-decoration: none; min-height: 28px; display: inline-flex; align-items: center; }
    .footer-links a:hover { color: var(--text); text-decoration: underline; }
    .footer-meta {
      margin-top: 18px;
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 8px 18px;
      font-size: 13.5px;
      color: var(--text-3);
    }`

function renderSubpageHtml(entity, { currentSlug, crumbName, canonical, mdHref, mdTitle, title, desc, jsonLd, bodyHtml, dateModified }) {
  const safeJson = JSON.stringify(jsonLd, null, 2).replace(/<\/script/gi, "<\\/script")
  const longDate = formatLongDate(dateModified)
  const navItems = [
    ["setup", "../setup/", "Setup"],
    ["compatibility", "../compatibility/", "Compatibility"],
    ["demo", "../demo/", "Demo"],
    ["compare", "../compare/", "Compare"],
  ]
  const navHtml = navItems
    .map(([slug, href, label]) => `        <a href="${href}"${slug === currentSlug ? ' aria-current="page"' : ""}>${label}</a>`)
    .join("\n")

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(desc)}">
  <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1">
  <meta name="color-scheme" content="dark">
  <meta name="theme-color" content="#000000">
  <link rel="canonical" href="${escapeHtml(canonical)}">
  <link rel="alternate" type="text/markdown" href="${escapeHtml(mdHref)}" title="${escapeHtml(mdTitle)}">
  <link rel="alternate" type="text/plain" href="../llms.txt" title="Dezzi for AI Agents (llms.txt)">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Dezzi">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(desc)}">
  <meta property="og:url" content="${escapeHtml(canonical)}">
  <meta property="og:image" content="${escapeHtml(entity.ogImage)}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${escapeHtml(entity.ogImageAlt)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeHtml(title)}">
  <meta name="twitter:description" content="${escapeHtml(desc)}">
  <meta name="twitter:image" content="${escapeHtml(entity.ogImage)}">
  <meta name="twitter:image:alt" content="${escapeHtml(entity.ogImageAlt)}">
  <script type="module">
    const track = () => import("../js/track.js").then(m => m.initTracking()).catch(() => {})
    if (document.readyState === "complete") track()
    else addEventListener("load", track, { once: true })
  </script>
  <link rel="icon" href="../favicon.ico" sizes="any">
  <link rel="icon" href="../assets/brand/mark.svg" type="image/svg+xml">
  <link rel="icon" href="../assets/brand/icon-192.png" type="image/png" sizes="192x192">
  <link rel="apple-touch-icon" href="../assets/brand/icon-192.png">
  <link rel="preload" href="../assets/fonts/InterVariable-latin.woff2" as="font" type="font/woff2" crossorigin>
  <script type="application/ld+json">
${safeJson}
  </script>
  <style>
${SUBPAGE_CSS}
  </style>
</head>
<body>
  <a class="skip" href="#main">Skip to content</a>

  <header class="site-nav">
    <div class="wrap nav-inner">
      <div class="brand-group">
        <a class="brand" href="../"><img src="../assets/brand/mark.svg" width="24" height="24" alt="">Dezzi</a>
        <span class="crumb-sep" aria-hidden="true">/</span>
        <span class="crumb-cur">${escapeHtml(crumbName)}</span>
      </div>
      <nav class="nav-links" aria-label="Primary">
${navHtml}
        <a class="btn btn-primary btn-sm" href="${escapeHtml(entity.downloadUrl)}">Download for Mac</a>
      </nav>
    </div>
  </header>

  <main id="main" tabindex="-1">
${bodyHtml}
  </main>

  <footer class="site-footer">
    <div class="wrap">
      <div class="footer-row">
        <a class="brand" href="../"><img src="../assets/brand/mark.svg" width="24" height="24" alt="">Dezzi</a>
        <ul class="footer-links">
          <li><a href="../">Home</a></li>
          <li><a href="../setup/">Setup</a></li>
          <li><a href="../compatibility/">Compatibility</a></li>
          <li><a href="../demo/">Live edit demo</a></li>
          <li><a href="../compare/">Compare</a></li>
          <li><a href="${escapeHtml(mdHref)}">Read as Markdown</a></li>
          <li><a href="../llms.txt">llms.txt</a></li>
          <li><a href="${escapeHtml(entity.codeRepository)}" target="_blank" rel="noopener">GitHub</a></li>
        </ul>
      </div>
      <div class="footer-meta">
        <span>Dezzi — Open-source agentic design tool · MIT License · Release v${escapeHtml(entity.softwareVersion)}</span>
        <span>Checked against main ${escapeHtml(entity.checkedCommit)} · Updated <time datetime="${escapeHtml(dateModified)}">${escapeHtml(longDate)}</time></span>
      </div>
    </div>
  </footer>
</body>
</html>
`
}

/* ---------- 1. index.md (aligned to visible homepage HTML) ---------- */

function extractPrivacyFacts(html) {
  const m = html.match(/<section[^>]*\bid="private"[\s\S]*?<dl[^>]*>([\s\S]*?)<\/dl>/i)
  if (!m) return []
  const items = []
  for (const row of m[1].matchAll(/<div>\s*<dt[^>]*>([\s\S]*?)<\/dt>\s*<dd[^>]*>([\s\S]*?)<\/dd>\s*<\/div>/gi)) {
    items.push({ stat: stripTags(row[1]), label: stripTags(row[2]) })
  }
  return items
}

function buildIndexMd(html, entity, dateModified) {
  const facts = extractPrivacyFacts(html)
  const lines = [
    `# ${entity.name} — Open-Source Agentic Design Tool & Visual Editor`,
    "",
    `> ${entity.description}`,
    "",
    "Dezzi is an open-source agentic design tool: edit running React, Angular, or HTML apps like Figma, then send changes to your coding agent via MCP.",
    "",
    `- **Canonical website:** ${entity.url}`,
    `- **Source repository (MIT):** ${entity.codeRepository}`,
    `- **Shipped release:** v${entity.softwareVersion} (files inside report ${entity.packageVersion}; 0.1.2 is not shipped)`,
    `- **Setup guide:** [${entity.setupUrl}](${entity.setupUrl}) ([Markdown](${entity.url}setup.md))`,
    `- **Compatibility & known limits:** [${entity.compatibilityUrl}](${entity.compatibilityUrl}) ([Markdown](${entity.compatibilityUrl}index.md))`,
    `- **Reproducible live edit demo:** [${entity.demoUrl}](${entity.demoUrl}) ([Markdown](${entity.demoUrl}index.md))`,
    `- **Compare tools & FAQ:** [${entity.compareUrl}](${entity.compareUrl}) ([Markdown](${entity.compareUrl}index.md))`,
    `- **LLM index:** [${entity.url}llms.txt](${entity.url}llms.txt)`,
    `- **Last updated:** ${dateModified}`,
    "",
    "## On the homepage",
    "",
    "- **Design like Figma. On the real thing.** — Direct edit, Spacing, Color, Rulers.",
    "- **Bring your design system. Stay consistent.** — Libraries, Tokens, Audit.",
    "- **Every page on one board. One click back to live.** — Multi-route Canvas board (up to 16 routes).",
    "- **Point at it. Leave a note.** — Pin, Draw (drag in Notes mode; hold Space to pass clicks through to the app), Ask agent.",
    "- **Send it to your agent. Every change lands in your code.** — Connect, Send, Review, Pick.",
    "",
    "## Your machine. No account, no key.",
    "",
    ...facts.map((f) => `- **${f.stat}** — ${f.label}`),
    "",
    "Dezzi checks GitHub for updates unless disabled with `DEZZI_NO_UPDATE_CHECK=1`, and your coding agent connects to its own model service. Local dev state goes in `.local/dezzi/`.",
    "",
    "## Get it running. Browser or Mac.",
    "",
    "Dezzi is **not published on npm**. Requires **Node.js 20.9+** and a running React (Next.js or Vite with React), Angular, or plain HTML app.",
    "",
    "### In your browser (from a git clone)",
    "",
    "```sh",
    "git clone https://github.com/phil8-li/dezzi",
    "cd dezzi && npm install",
    "npx dezzi",
    "```",
    "",
    "### As a Mac app",
    "",
    `> **macOS note:** ${entity.macDownloadNote}`,
    "",
    `Download directly: [${entity.downloadUrl}](${entity.downloadUrl})`,
    "",
    "Or install from a git clone (avoids the macOS unsigned prompt):",
    "",
    "```sh",
    "git clone https://github.com/phil8-li/dezzi",
    "cd dezzi && npm install",
    "node desktop/mac/install.mjs",
    "```",
    "",
    "## Contribute",
    "",
    `${entity.testSuitePassedCount} passed, ${entity.testSuiteSkippedCount} skipped, ${entity.testSuiteFailedCount} failed across ${entity.testSuiteRunCount} suites run (\`${entity.testSuiteExcluded}\` excluded with \`--skip\`; checked ${entity.checkedAt}).`,
    "",
    `- [Report a bug](${entity.issuesUrl}/new?template=bug_report.yml)`,
    `- [Read the contributing guide](${entity.codeRepository}/blob/main/CONTRIBUTING.md)`,
    `- [Suggest a feature](${entity.issuesUrl}/new?template=feature_request.yml)`,
    "",
  ]
  return lines.join("\n")
}

/* ---------- 2. /setup/ (HTML) + setup.md ---------- */

function buildSetupHtml(entity, dateModified) {
  const title = "Set Up Dezzi — Clone, Connect via HTTP MCP & Install on Mac"
  const desc = "Install Dezzi from a git clone (not on npm), connect Claude Code, Cursor, Codex, or any remote HTTP MCP client at http://127.0.0.1:5747/mcp, and check macOS download status."
  const longDate = formatLongDate(dateModified)
  const jsonLd = buildSubpageJsonLd(entity, {
    url: entity.setupUrl,
    crumbName: "Setup",
    title,
    desc,
  }, dateModified)

  const toolRows = entity.mcp.tools
    .map((t) => `            <tr>\n              <th scope="row"><code>${escapeHtml(t.name)}</code></th>\n              <td>${escapeHtml(t.purpose)}</td>\n            </tr>`)
    .join("\n")

  const bodyHtml = `    <section class="band band-0 hero" aria-labelledby="page-title">
      <div class="wrap">
        <h1 id="page-title">Set up Dezzi for your coding agent</h1>
        <p class="lead">Dezzi is an open-source (MIT) agentic design tool that runs beside your app on <code>127.0.0.1</code> without host imports. Dezzi is not published on npm: clone the repository, run <code>npm install</code>, and run <code>npx dezzi</code> inside that clone, then connect your coding agent over remote HTTP MCP at <code>${escapeHtml(entity.mcp.endpoint)}</code>.</p>
        <div class="hero-actions">
          <a class="btn btn-primary" href="#step-clone">Start from git clone</a>
          <a class="btn btn-secondary" href="#step-mcp">HTTP MCP config</a>
          <a class="btn btn-secondary" href="../compatibility/">Compatibility &amp; limits</a>
          <a class="btn btn-secondary" href="../demo/">See verified live edit</a>
        </div>
        <div class="meta-strip">
          <span>Checked against <code>main</code> ${escapeHtml(entity.checkedCommit)} on <time datetime="${escapeHtml(entity.checkedAt)}">${escapeHtml(longDate)}</time></span>
          <span>Shipped release: v${escapeHtml(entity.softwareVersion)}</span>
          <a href="../setup.md">Read as Markdown</a>
          <a href="../llms.txt">llms.txt</a>
        </div>
      </div>
    </section>

    <section class="band band-1" id="step-clone" aria-labelledby="h-clone">
      <div class="wrap">
        <div class="section-head">
          <h2 id="h-clone">1. Clone and install Dezzi (outside your host app)</h2>
          <p class="section-summary">Requires <strong>Node.js 20.9+</strong>, Git, and a running React (Next.js or Vite with React), Angular, or plain HTML app. Never add <code>dezzi</code> to your host app’s <code>package.json</code> unless you intentionally opt into the dev-dependency path.</p>
        </div>
        <pre class="code-box" tabindex="0" role="region" aria-label="Clone, install, and start Dezzi from a git checkout"><code>git clone https://github.com/phil8-li/dezzi.git ~/dezzi
cd ~/dezzi &amp;&amp; npm install
npx dezzi</code></pre>
        <p class="table-note"><code>npm install</code> runs the prepare script and builds <code>~/dezzi/dist/dezzi.js</code>. Running <code>npx dezzi</code> outside a git clone fails because Dezzi is not published on npm. Local dev state in your host project goes into <code>.local/dezzi/</code> (add it to <code>.gitignore</code>).</p>
      </div>
    </section>

    <section class="band band-0" id="step-mcp" aria-labelledby="h-mcp">
      <div class="wrap">
        <div class="section-head">
          <h2 id="h-mcp">2. Connect your coding agent (verified HTTP MCP first)</h2>
          <p class="section-summary">Always register Dezzi as a <strong>remote Streamable HTTP</strong> MCP server at <code>${escapeHtml(entity.mcp.endpoint)}</code>. Never add it as a local stdio command. Use <strong>one waiting MCP agent per Dezzi</strong> (two waiting agents both receive the same change).</p>
        </div>

        <h3 class="sub-heading">Option A — Remote HTTP MCP (verified setup path)</h3>
        <div class="fit-grid">
          <article class="fit-cell">
            <h3>Claude Code</h3>
            <p>Add the HTTP MCP endpoint, then point your local project instructions file (such as <code>CLAUDE.local.md</code>) at <code>~/dezzi/plugin/skills/dezzi/SKILL.md</code>.</p>
            <pre class="code-box" tabindex="0" role="region" aria-label="Claude Code HTTP MCP command"><code>claude mcp add --transport http dezzi http://127.0.0.1:5747/mcp</code></pre>
          </article>
          <article class="fit-cell">
            <h3>Cursor (<code>.cursor/mcp.json</code>)</h3>
            <p>Register Dezzi as an HTTP URL server in your project or user MCP file.</p>
            <pre class="code-box" tabindex="0" role="region" aria-label="Cursor mcp.json configuration"><code>{
  "mcpServers": {
    "dezzi": { "url": "http://127.0.0.1:5747/mcp" }
  }
}</code></pre>
          </article>
          <article class="fit-cell">
            <h3>Antigravity (<code>~/.gemini/config/mcp_config.json</code>)</h3>
            <p>Verified SEP-1865 MCP App side panel host (Antigravity 2.35.1) via <code>open_dezzi</code>.</p>
            <pre class="code-box" tabindex="0" role="region" aria-label="Antigravity mcp_config.json configuration"><code>{
  "mcpServers": {
    "dezzi": { "url": "http://127.0.0.1:5747/mcp" }
  }
}</code></pre>
          </article>
          <article class="fit-cell">
            <h3>VS Code / GitHub Copilot (<code>.vscode/mcp.json</code>)</h3>
            <p>Use <code>"type": "http"</code> with Dezzi’s loopback URL.</p>
            <pre class="code-box" tabindex="0" role="region" aria-label="VS Code mcp.json configuration"><code>{
  "servers": {
    "dezzi": { "type": "http", "url": "http://127.0.0.1:5747/mcp" }
  }
}</code></pre>
          </article>
          <article class="fit-cell span-2">
            <h3>Direct local launch via ACP (Claude Code &amp; Codex need an adapter)</h3>
            <p>Cursor (<code>agent acp</code>), Gemini CLI (<code>gemini --acp</code>), and Antigravity (<code>agy acp</code>) launch directly from Dezzi’s <strong>Send to</strong> menu. Claude Code and Codex require installing their ACP adapter first:</p>
            <pre class="code-box" tabindex="0" role="region" aria-label="ACP adapter install commands for Claude Code and Codex"><code>npm install -g @agentclientprotocol/claude-agent-acp   # Claude Code
npm install -g @agentclientprotocol/codex-acp          # Codex</code></pre>
          </article>
        </div>

        <h3 class="sub-heading">Option B — Agent Plugins (currently untested)</h3>
        <p class="section-summary">The repository ships an Agent Plugins v1.0.0 bundle under <code>plugin/</code>. Every client plugin install command below is currently marked <strong>Untested</strong> in <code>docs/agent-plugin.md</code>. If you try a plugin after manual MCP setup, remove the manual entry so tools are not duplicated.</p>
        <div class="table-scroll" tabindex="0" role="region" aria-label="Optional untested Agent Plugin install commands" style="margin-top:14px">
          <table class="support-table">
            <caption>Optional Agent Plugin install commands (untested)</caption>
            <thead>
              <tr>
                <th scope="col">Coding agent</th>
                <th scope="col">Plugin command</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th scope="row">Claude Code</th>
                <td><code>claude plugin install dezzi --marketplace phil8-li/dezzi</code></td>
                <td><span class="status-warn">Untested</span></td>
              </tr>
              <tr>
                <th scope="row">Codex</th>
                <td><code>codex plugin marketplace add phil8-li/dezzi</code> (then install in ChatGPT desktop Plugins Directory)</td>
                <td><span class="status-warn">Untested</span></td>
              </tr>
              <tr>
                <th scope="row">Cursor</th>
                <td><code>cp -R ~/dezzi/plugin ~/.cursor/plugins/local/dezzi</code> (copy, do not symlink; reload window)</td>
                <td><span class="status-warn">Untested</span></td>
              </tr>
              <tr>
                <th scope="row">Antigravity</th>
                <td><code>agy plugin install ~/dezzi/plugin</code></td>
                <td><span class="status-warn">Untested</span></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>

    <section class="band band-1" id="step-mac" aria-labelledby="h-mac">
      <div class="wrap">
        <div class="section-head">
          <h2 id="h-mac">3. Start Dezzi (CLI or Mac Dock app)</h2>
          <p class="section-summary">Start Dezzi from inside your git clone on any OS, or install the Mac Dock app.</p>
        </div>
        <div class="fit-grid">
          <article class="fit-cell">
            <h3>Browser CLI (macOS, Linux, Windows)</h3>
            <p>Run inside your git clone (opens the start screen on port 3455, or attach directly to port 3000 with <code>npx dezzi --dev --open 3000</code>). GitHub Actions CI is configured for Ubuntu and macOS but currently disabled on <code>phil8-li/dezzi</code> (last <code>main</code> CI run 2026-10-23; last local macOS test run 2026-12-25); Windows is expected to run but untested.</p>
            <pre class="code-box" tabindex="0" role="region" aria-label="Start Dezzi CLI from git clone"><code>cd ~/dezzi &amp;&amp; npx dezzi</code></pre>
          </article>
          <article class="fit-cell">
            <h3>Mac Dock app from git clone (avoids security prompt)</h3>
            <p>Installs the <code>dev.dezzi.desk</code> LaunchAgent and <code>/Applications/Dezzi.app</code> using stock Electron (~105 MB download, SHA-256 verified).</p>
            <pre class="code-box" tabindex="0" role="region" aria-label="Install Dezzi Mac Dock app from git clone"><code>cd ~/dezzi &amp;&amp; node desktop/mac/install.mjs</code></pre>
          </article>
        </div>
        <div class="notice">
          <strong>Mac download status (v${escapeHtml(entity.softwareVersion)}):</strong> ${escapeHtml(entity.macDownloadNote)}
          <br>
          <a href="${escapeHtml(entity.downloadUrl)}">Download Dezzi-for-Mac.dmg (v${escapeHtml(entity.softwareVersion)})</a> · <a href="${escapeHtml(entity.releasesUrl)}" target="_blank" rel="noopener">All GitHub releases</a>.
          (${escapeHtml(entity.versionNote)})
        </div>
      </div>
    </section>

    <section class="band band-0" id="step-verify" aria-labelledby="h-verify">
      <div class="wrap">
        <div class="section-head">
          <h2 id="h-verify">4. Verify setup &amp; 11 MCP tools reference</h2>
          <p class="section-summary">Confirm <code>~/dezzi/dist/dezzi.js</code> exists and your host app’s <code>package.json</code> is unchanged. Do not block on <code>wait_for_change</code> until an app is open in Dezzi.</p>
        </div>
        <div class="table-scroll" tabindex="0" role="region" aria-label="11 MCP tools exposed by Dezzi">
          <table class="support-table">
            <caption>11 MCP tools exposed by Dezzi at http://127.0.0.1:5747/mcp</caption>
            <thead>
              <tr>
                <th scope="col">Tool</th>
                <th scope="col">Purpose</th>
              </tr>
            </thead>
            <tbody>
${toolRows}
            </tbody>
          </table>
        </div>
        <p class="table-note">MCP resources: <code>${escapeHtml(entity.mcp.mcpAppResource)}</code> (SEP-1865 MCP App side panel) and <code>${escapeHtml(entity.mcp.designSystemResource)}</code> (project <code>DESIGN.md</code> or detected tokens).</p>
      </div>
    </section>`

  return renderSubpageHtml(entity, {
    currentSlug: "setup",
    crumbName: "Setup",
    canonical: entity.setupUrl,
    mdHref: "../setup.md",
    mdTitle: "Dezzi Setup Guide (Markdown)",
    title,
    desc,
    jsonLd,
    bodyHtml,
    dateModified,
  })
}

function buildSetupMd(entity, dateModified) {
  const lines = [
    "# Set up Dezzi for your coding agent",
    "",
    "For AI coding agents (**Claude Code**, **Cursor**, **Codex**, **Gemini CLI**, **Antigravity**, **VS Code / GitHub Copilot**, **OpenCode**, or any remote HTTP MCP client). Execute the steps in order and show each command before running it.",
    "",
    "**Critical rule:** Dezzi runs beside the user's app as a local loopback proxy (`127.0.0.1`). The host app NEVER imports Dezzi and 0 KB ships to production. Do NOT add `dezzi` to the host project's `package.json` or source files. (Dezzi writes local development state to `.local/dezzi/`; add `.local/dezzi/` to `.gitignore`.)",
    "",
    `- Website: ${entity.url}`,
    `- HTML setup guide: ${entity.setupUrl}`,
    `- Compatibility & limits: ${entity.compatibilityUrl}`,
    `- Repository (MIT): ${entity.codeRepository}`,
    `- Shipped release: v${entity.softwareVersion} (internal files report ${entity.packageVersion}; 0.1.2 is not shipped)`,
    `- MCP endpoint: \`${entity.mcp.endpoint}\` (Streamable HTTP — **never** add as stdio; use one waiting agent per Dezzi)`,
    `- Checked against \`main\` ${entity.checkedCommit} on ${entity.checkedAt} (updated ${dateModified})`,
    "",
    "## 1. Check prerequisites",
    "",
    "- **Node.js 20.9 or later:** `node --version`",
    "- **Git:** `git --version`",
    "- A local React (Next.js or Vite with React), Angular, or plain HTML app to edit. (Vue, Svelte, Solid, and Astro are not supported.)",
    "- GitHub Actions CI is configured for Ubuntu and macOS in the repo but currently disabled on `phil8-li/dezzi` (last `main` CI run: 2026-10-23); last full local macOS test run: 2026-12-25. Windows is expected to run from a git clone but is not covered by our tests.",
    "",
    "## 2. Clone and install Dezzi (outside the host app)",
    "",
    "Dezzi is **not published on npm** (`\"private\": true`). Always run `npx dezzi` inside a git clone. If the user already has a Dezzi checkout, reuse it in place of `~/dezzi`. Otherwise:",
    "",
    "```sh",
    "git clone https://github.com/phil8-li/dezzi.git ~/dezzi",
    "cd ~/dezzi && npm install",
    "```",
    "",
    "## 3. Connect Dezzi via Remote HTTP MCP (verified path first)",
    "",
    "### Option A — Add the Remote HTTP MCP server manually (verified)",
    "",
    "Always register `dezzi` as a **remote HTTP** MCP server at `http://127.0.0.1:5747/mcp`. Never register it as a local stdio command. Connect **one waiting agent per Dezzi** (changes are not claimed, so two waiting agents both receive the same change).",
    "",
    "- **Claude Code:**",
    "",
    "```sh",
    "claude mcp add --transport http dezzi http://127.0.0.1:5747/mcp",
    "```",
    "",
    "- **Cursor (`.cursor/mcp.json`):**",
    "",
    "```json",
    "{",
    '  "mcpServers": {',
    '    "dezzi": { "url": "http://127.0.0.1:5747/mcp" }',
    "  }",
    "}",
    "```",
    "",
    "- **Antigravity (`~/.gemini/config/mcp_config.json`):**",
    "",
    "```json",
    "{",
    '  "mcpServers": {',
    '    "dezzi": { "url": "http://127.0.0.1:5747/mcp" }',
    "  }",
    "}",
    "```",
    "",
    "- **VS Code / GitHub Copilot (`.vscode/mcp.json`):**",
    "",
    "```json",
    "{",
    '  "servers": {',
    '    "dezzi": { "type": "http", "url": "http://127.0.0.1:5747/mcp" }',
    "  }",
    "}",
    "```",
    "",
    "- **Gemini CLI, OpenCode, or any other HTTP MCP client:** add a remote HTTP MCP server named `dezzi` pointing at `http://127.0.0.1:5747/mcp`.",
    "",
    "Also add this line to the user's local instructions file for the project (for example `CLAUDE.local.md`), or ask which file to use:",
    "",
    "```text",
    "For Dezzi work, follow ~/dezzi/plugin/skills/dezzi/SKILL.md.",
    "```",
    "",
    "### Direct ACP launch from Dezzi (optional adapters for Claude Code & Codex)",
    "",
    "Dezzi can launch Cursor (`agent acp`), Gemini CLI (`gemini --acp`), and Antigravity (`agy acp`) directly from its **Send to** menu. Claude Code and Codex require installing their ACP adapter first:",
    "",
    "```sh",
    "npm install -g @agentclientprotocol/claude-agent-acp   # Claude Code",
    "npm install -g @agentclientprotocol/codex-acp          # Codex",
    "```",
    "",
    "### Option B — Install the Agent Plugin (currently untested)",
    "",
    "Every plugin install step below is currently marked **Untested** in `docs/agent-plugin.md`. If you install a plugin after adding a manual MCP entry, remove the manual entry so tools are not duplicated.",
    "",
    "| Coding agent | Install command | Status |",
    "| --- | --- | --- |",
    "| Claude Code | `claude plugin install dezzi --marketplace phil8-li/dezzi` | Untested |",
    "| Codex | `codex plugin marketplace add phil8-li/dezzi` (then install **dezzi** in the ChatGPT desktop Plugins Directory) | Untested |",
    "| Cursor | `cp -R ~/dezzi/plugin ~/.cursor/plugins/local/dezzi` (copy, do not symlink; then run **Developer: Reload Window**) | Untested |",
    "| Antigravity | `agy plugin install ~/dezzi/plugin` (or copy `~/dezzi/plugin` to `~/.gemini/config/plugins/dezzi`) | Untested |",
    "",
    "## 4. Start Dezzi",
    "",
    "- **On macOS from a git clone (recommended; avoids the macOS unsigned-download prompt):**",
    "  If Dezzi is not already installed in `/Applications/Dezzi.app` or the Dock, run:",
    "",
    "```sh",
    "node ~/dezzi/desktop/mac/install.mjs",
    "```",
    "",
    "  This installs the `dev.dezzi.desk` LaunchAgent (starts at login and keeps Dezzi running), downloads stock Electron (~105 MB, SHA-256 verified), and opens `Dezzi.app`.",
    "",
    `- **macOS direct download (\`v${entity.softwareVersion}\`):** [${entity.downloadUrl}](${entity.downloadUrl}). ${entity.macDownloadNote}`,
    "",
    "- **On Linux, Windows (untested in CI), or browser-only macOS:**",
    "  Tell the user to start Dezzi inside the git clone:",
    "",
    "```sh",
    "cd ~/dezzi && npx dezzi",
    "```",
    "",
    "  To attach directly to a known dev-server port (for example `3000`), run `npx dezzi --dev --open 3000` inside the git clone.",
    "",
    "## 5. Verification & stop conditions",
    "",
    "1. Confirm `~/dezzi/dist/dezzi.js` exists (built by `npm install`).",
    "2. Confirm the host project's `package.json` was NOT modified.",
    "3. **Stop condition — do NOT block waiting on Dezzi's MCP tools yet.** Tools such as `wait_for_change` and `open_dezzi` only answer while an app is open in Dezzi, and some clients require a restart to load newly added MCP servers.",
    "4. Tell the user:",
    "",
    '   > "Dezzi is set up. Pick this app on its start screen, change anything, and press Send to agent."',
    "",
    "If any step fails, stop and show the user the exact failing command and its last lines of output. Do not guess config paths or fall back to stdio.",
    "",
    "## 11 MCP tools quick reference",
    "",
    "| Tool | Purpose |",
    "| --- | --- |",
    ...entity.mcp.tools.map((t) => `| \`${t.name}\` | ${t.purpose} |`),
    "",
    "MCP resources: `ui://dezzi/editor.html` (SEP-1865 MCP App side panel; verified in Antigravity 2.35.1) and `dezzi://apps/<key>/design-system` (project `DESIGN.md` or detected tokens).",
    "",
    "## Related links",
    "",
    `- [Dezzi homepage (Markdown)](${entity.url}index.md)`,
    `- [Compatibility & known limits](${entity.compatibilityUrl}index.md)`,
    `- [Reproducible live edit demo](${entity.demoUrl}index.md)`,
    `- [Compare Dezzi vs other agentic design tools](${entity.compareUrl}index.md)`,
    `- [LLM index (llms.txt)](${entity.url}llms.txt)`,
    `- [Full agent handoff docs](${entity.codeRepository}/blob/main/docs/agent-handoff.md)`,
    `- [Agent plugin specification & notes](${entity.codeRepository}/blob/main/docs/agent-plugin.md)`,
    "",
  ]
  return lines.join("\n")
}

/* ---------- 3. /compatibility/ (HTML + MD) ---------- */

function buildCompatibilityHtml(entity, dateModified) {
  const title = "Dezzi Compatibility & Known Limitations — Frameworks, Agents & Platforms"
  const desc = "Dated compatibility matrix and known limitations for Dezzi v0.1.1: React (Next.js, Vite), Angular, plain HTML, Vue/Svelte status, Claude Code/Cursor/Codex MCP & ACP, and macOS signing."
  const longDate = formatLongDate(dateModified)
  const jsonLd = buildSubpageJsonLd(entity, {
    url: entity.compatibilityUrl,
    crumbName: "Compatibility & limits",
    title,
    desc,
  }, dateModified)

  const fwRows = entity.frameworks
    .map((fw) => {
      const cls = fw.status === "Supported" ? "status-ok" : "status-no"
      return `            <tr>\n              <th scope="row">${escapeHtml(fw.name)}</th>\n              <td><span class="${cls}">${escapeHtml(fw.status)}</span></td>\n              <td>${escapeHtml(fw.runtimes)}</td>\n              <td>${escapeHtml(fw.limit)}</td>\n            </tr>`
    })
    .join("\n")

  const agentRows = entity.agents
    .map((ag) => `            <tr>\n              <th scope="row">${escapeHtml(ag.name)}</th>\n              <td>${escapeHtml(ag.acp)}</td>\n              <td><code>${escapeHtml(ag.mcp)}</code></td>\n              <td><code>${escapeHtml(ag.plugin)}</code></td>\n              <td>${escapeHtml(ag.mcpApp)}</td>\n            </tr>`)
    .join("\n")

  const platRows = entity.platforms
    .map((p) => {
      const cls = p.status.includes("unsigned") || p.status.includes("untested") || p.status.includes("disabled") ? "status-warn" : "status-ok"
      return `            <tr>\n              <th scope="row">${escapeHtml(p.name)}</th>\n              <td><span class="${cls}">${escapeHtml(p.status)}</span></td>\n              <td>${escapeHtml(p.details)}</td>\n            </tr>`
    })
    .join("\n")

  const limitCells = entity.limits
    .map((item, idx) => {
      const span = idx === entity.limits.length - 1 && entity.limits.length % 2 === 1 ? " span-2" : ""
      return `        <article class="fit-cell${span}">\n          <h3>${escapeHtml(item.title)}</h3>\n          <p>${escapeHtml(item.body)}</p>\n        </article>`
    })
    .join("\n")

  const bodyHtml = `    <section class="band band-0 hero" aria-labelledby="page-title">
      <div class="wrap">
        <h1 id="page-title">Dezzi Compatibility &amp; Known Limitations</h1>
        <p class="lead">Dezzi is an open-source (MIT) agentic design tool for running React (Next.js App and Pages Router, Vite with React), Angular, and plain HTML apps on <code>127.0.0.1</code>. Every visual edit goes to your coding agent—Dezzi does not write Tailwind classes or template edits directly to source files.</p>
        <div class="hero-actions">
          <a class="btn btn-primary" href="../setup/">Setup guide</a>
          <a class="btn btn-secondary" href="../demo/">See verified live edit</a>
          <a class="btn btn-secondary" href="../compare/">Compare tools</a>
          <a class="btn btn-secondary" href="${escapeHtml(entity.codeRepository)}" target="_blank" rel="noopener">GitHub</a>
        </div>
        <div class="meta-strip">
          <span>Checked against <code>main</code> ${escapeHtml(entity.checkedCommit)} on <time datetime="${escapeHtml(entity.checkedAt)}">${escapeHtml(longDate)}</time></span>
          <span>Shipped release: v${escapeHtml(entity.softwareVersion)} (internal manifests: ${escapeHtml(entity.packageVersion)})</span>
          <a href="index.md">Read as Markdown</a>
          <a href="../llms.txt">llms.txt</a>
        </div>
      </div>
    </section>

    <section class="band band-1" id="frameworks" aria-labelledby="h-frameworks">
      <div class="wrap">
        <div class="section-head">
          <h2 id="h-frameworks">Framework support</h2>
          <p class="section-summary">Checked against <code>main</code> <code>${escapeHtml(entity.checkedCommit)}</code> on ${escapeHtml(entity.checkedAt)}. Vue, Svelte, Solid, and Astro are not supported today.</p>
        </div>
        <div class="table-scroll" tabindex="0" role="region" aria-label="Framework compatibility table">
          <table class="support-table">
            <caption>Dezzi framework compatibility checked against main ${escapeHtml(entity.checkedCommit)} on ${escapeHtml(entity.checkedAt)}</caption>
            <thead>
              <tr>
                <th scope="col">Framework</th>
                <th scope="col">Status</th>
                <th scope="col">Runtime</th>
                <th scope="col">Limit to state</th>
              </tr>
            </thead>
            <tbody>
${fwRows}
            </tbody>
          </table>
        </div>
      </div>
    </section>

    <section class="band band-0" id="agents" aria-labelledby="h-agents">
      <div class="wrap">
        <div class="section-head">
          <h2 id="h-agents">Coding agents &amp; MCP clients</h2>
          <p class="section-summary">Connect one waiting agent per Dezzi over Streamable HTTP at <code>${escapeHtml(entity.mcp.endpoint)}</code> (never stdio). Direct ACP launch of Claude Code and Codex needs their global ACP adapter package.</p>
        </div>
        <div class="table-scroll" tabindex="0" role="region" aria-label="Coding agent compatibility table">
          <table class="support-table">
            <caption>Coding agents and MCP clients supported by Dezzi</caption>
            <thead>
              <tr>
                <th scope="col">Coding agent</th>
                <th scope="col">Local ACP runs</th>
                <th scope="col">Remote HTTP MCP</th>
                <th scope="col">Agent Plugin</th>
                <th scope="col">MCP App panel</th>
              </tr>
            </thead>
            <tbody>
${agentRows}
            </tbody>
          </table>
        </div>
      </div>
    </section>

    <section class="band band-1" id="platforms" aria-labelledby="h-platforms">
      <div class="wrap">
        <div class="section-head">
          <h2 id="h-platforms">Platforms &amp; packaging status</h2>
          <p class="section-summary">${escapeHtml(entity.versionNote)}</p>
        </div>
        <div class="table-scroll" tabindex="0" role="region" aria-label="Platform and packaging compatibility table">
          <table class="support-table">
            <caption>Dezzi platform and packaging support</caption>
            <thead>
              <tr>
                <th scope="col">Platform / Package</th>
                <th scope="col">Status</th>
                <th scope="col">Verified behavior &amp; requirements</th>
              </tr>
            </thead>
            <tbody>
${platRows}
            </tbody>
          </table>
        </div>
      </div>
    </section>

    <section class="band band-0" id="limits" aria-labelledby="h-limits">
      <div class="wrap">
        <div class="section-head">
          <h2 id="h-limits">Known limitations</h2>
          <p class="section-summary">Verified against shipped code on ${escapeHtml(entity.checkedAt)} (including reconciled repository issues #14, #15, #16, and #17).</p>
        </div>
        <div class="fit-grid">
${limitCells}
        </div>
      </div>
    </section>`

  return renderSubpageHtml(entity, {
    currentSlug: "compatibility",
    crumbName: "Compatibility & limits",
    canonical: entity.compatibilityUrl,
    mdHref: "index.md",
    mdTitle: "Dezzi Compatibility & Known Limitations (Markdown)",
    title,
    desc,
    jsonLd,
    bodyHtml,
    dateModified,
  })
}

function buildCompatibilityMd(entity, dateModified) {
  const lines = [
    "# Dezzi Compatibility & Known Limitations",
    "",
    `> Checked against \`main\` \`${entity.checkedCommit}\` on ${entity.checkedAt}. Shipped GitHub release: \`v${entity.softwareVersion}\` (internal manifests report \`${entity.packageVersion}\`; \`0.1.2\` is not shipped).`,
    "",
    `- **Canonical page:** ${entity.compatibilityUrl}`,
    `- **Setup guide:** ${entity.setupUrl} ([Markdown](${entity.url}setup.md))`,
    `- **Live edit demo:** ${entity.demoUrl}`,
    `- **Last updated:** ${dateModified}`,
    "",
    "## Framework support",
    "",
    "| Framework | Status | Runtime | Limit to state |",
    "| --- | --- | --- | --- |",
    ...entity.frameworks.map((fw) => `| ${fw.name} | ${fw.status} | ${fw.runtimes} | ${fw.limit} |`),
    "",
    "## Coding agents & MCP clients",
    "",
    "| Coding agent | Local ACP runs | Remote HTTP MCP | Agent Plugin | MCP App panel |",
    "| --- | --- | --- | --- | --- |",
    ...entity.agents.map((ag) => `| ${ag.name} | ${ag.acp} | \`${ag.mcp}\` | \`${ag.plugin}\` | ${ag.mcpApp} |`),
    "",
    "## Platforms & packaging",
    "",
    "| Platform / Package | Status | Details |",
    "| --- | --- | --- |",
    ...entity.platforms.map((p) => `| ${p.name} | ${p.status} | ${p.details} |`),
    "",
    "## Known limitations",
    "",
    ...entity.limits.map((l) => `- **${l.title}:** ${l.body}`),
    "",
  ]
  return lines.join("\n")
}

/* ---------- 4. /demo/ (HTML + MD) ---------- */

const DEMO_REPRO_FILES = `# From a brand-new empty directory:
mkdir -p pricing-app/src home

cat <<'EOF' > pricing-app/.gitignore
node_modules
.local/
.vite-cache/
EOF

cat <<'EOF' > pricing-app/package.json
{
  "name": "pricing-app",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "vite --port 5391 --strictPort"
  },
  "dependencies": {
    "react": "^19.0.0",
    "react-dom": "^19.0.0"
  },
  "devDependencies": {
    "@vitejs/plugin-react": "^6.0.0",
    "vite": "^8.0.0"
  }
}
EOF

cat <<'EOF' > pricing-app/vite.config.js
import react from "@vitejs/plugin-react"

export default {
  plugins: [react()],
  server: { host: "127.0.0.1", port: 5391, strictPort: true },
}
EOF

cat <<'EOF' > pricing-app/index.html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Pricing — Acme</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>
EOF

cat <<'EOF' > pricing-app/src/main.jsx
import { StrictMode } from "react"
import { createRoot } from "react-dom/client"
import App from "./App.jsx"
import "./app.css"

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App />
  </StrictMode>
)
EOF

cat <<'EOF' > pricing-app/src/App.jsx
export default function App() {
  return (
    <main className="page">
      <section className="pricing-card p-6 rounded-2xl bg-white">
        <p className="eyebrow">Team plan</p>
        <h1 className="plan-title">Pro</h1>
        <p className="plan-price">$24 <span className="plan-period">/ seat / month</span></p>
        <p className="plan-copy">Visual reviews, shared tokens, and local coding-agent handoff for every web app.</p>
        <button id="cta" type="button" className="cta rounded-xl bg-indigo-600 px-4 py-2 text-white">
          Start free trial
        </button>
      </section>
    </main>
  )
}
EOF

cat <<'EOF' > pricing-app/src/app.css
* { box-sizing: border-box; }
body {
  margin: 0;
  min-height: 100vh;
  font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif;
  background: #f5f6f8;
  color: #111827;
}
.page {
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 40px;
}
.pricing-card {
  width: 360px;
  display: grid;
  gap: 14px;
  border: 1px solid #e5e7eb;
  box-shadow: 0 12px 32px -16px rgb(17 24 39 / 0.16);
}
.eyebrow { margin: 0; font-size: 13px; font-weight: 600; color: #4a5df9; }
.plan-title { margin: 0; font-size: 28px; line-height: 1.15; letter-spacing: -0.02em; }
.plan-price { margin: 0; font-size: 32px; font-weight: 600; line-height: 1.1; }
.plan-period { font-size: 14px; font-weight: 400; color: #6b7280; }
.plan-copy { margin: 0; font-size: 15px; line-height: 1.55; color: #4b5563; }
.cta {
  border: 0;
  font: 500 15px/1.4 inherit;
  cursor: pointer;
  justify-self: start;
}
.p-6 { padding: 24px; }
.px-4 { padding-left: 16px; padding-right: 16px; }
.py-2 { padding-top: 8px; padding-bottom: 8px; }
.bg-white { background: #ffffff; }
.bg-indigo-600 { background: #4f46e5; }
.text-white { color: #ffffff; }
.rounded-lg { border-radius: 8px; }
.rounded-xl { border-radius: 12px; }
.rounded-2xl { border-radius: 16px; }
.rounded-3xl { border-radius: 24px; }
EOF

# Config lives BESIDE pricing-app/, never inside the host repo:
cat <<'EOF' > dezzi.config.mjs
import { fileURLToPath } from "node:url"

export default {
  projectRoot: fileURLToPath(new URL("./pricing-app", import.meta.url)),
  host: { tailwind: true },
  app: { port: 5391, open: false },
  ports: { proxy: 5392, ws: 5393, mcp: 5394 },
}
EOF`

const DEMO_REPRO_APP = `# Terminal 1 — install pricing-app, commit initial state, and start Vite on 127.0.0.1:5391
cd pricing-app
npm install
git init -b main && git add .
git -c user.name="Demo" -c user.email="demo@example.com" -c commit.gpgsign=false commit -m "Initial pricing card app"
npm run dev`

const DEMO_REPRO_DEZZI = `# Terminal 2 — from the demo root folder (beside pricing-app/ and dezzi.config.mjs)
# Clone Dezzi once (not published on npm), or set DEZZI_DIR to an existing checkout:
DEZZI_DIR="\${DEZZI_DIR:-$PWD/dezzi}"
if [ ! -d "$DEZZI_DIR" ]; then
  git clone https://github.com/phil8-li/dezzi.git "$DEZZI_DIR"
  (cd "$DEZZI_DIR" && npm install)
fi

# Pass an ABSOLUTE --config path (Dezzi resolves relative --config inside --project-root)
# and an explicit private HOME so an existing Dezzi install is untouched:
HOME="$PWD/home" DEZZI_NO_UPDATE_CHECK=1 \\
  DEZZI_CHOOSER_URL="" DEZZI_MCP_TOKEN="" DEZZI_DESK_LABEL="" \\
  node "$DEZZI_DIR/cli.mjs" \\
  --config "$PWD/dezzi.config.mjs" \\
  --project-root "$PWD/pricing-app" \\
  --no-start --no-open 5391`

const DEMO_REPRO_LOOP = `# 4. Run the edit + MCP handoff loop:
#    - Connect one coding agent to http://127.0.0.1:5394/mcp (Streamable HTTP; never stdio)
#    - Have the agent call wait_for_change
#    - Open http://localhost:5392/ in a browser
#    - Click "Start free trial" (#cta), set Corner radius 12 -> 16 in Design, press Enter
#    - Open Actions, select Connect to: MCP, and click Send to chat (1)
#    - Apply the 1-line edit in pricing-app/src/App.jsx (rounded-xl -> rounded-2xl)
#    - Confirm Vite HMR updates #cta to computed 16px with inline "" (preview dropped)
#    - Call resolve_change(id, resolution="applied", summary=...) and verify row 1 reads Done`

function formatDiffHtml(diffText) {
  return diffText
    .split("\n")
    .map((line) => {
      const esc = escapeHtml(line)
      if (line.startsWith("-") && !line.startsWith("---")) return `<span class="diff-del">${esc}</span>`
      if (line.startsWith("+") && !line.startsWith("+++")) return `<span class="diff-add">${esc}</span>`
      return `${esc}\n`
    })
    .join("")
    .replace(/\n$/g, "")
}

function buildDemoHtml(entity, dateModified) {
  const d = entity.demo
  const title = "Dezzi Live Edit Demo — Real React Edit, MCP Brief & Reviewed Diff"
  const desc = "Reproducible end-to-end proof of Dezzi editing a running Vite + React app: live Corner radius change, real wait_for_change MCP brief, reviewed 1-line git diff, and HMR verification."
  const longDate = formatLongDate(dateModified)
  const jsonLd = buildSubpageJsonLd(entity, {
    url: entity.demoUrl,
    crumbName: "Live edit demo",
    title,
    desc,
    extraNodes: () => [
      {
        "@type": "ImageObject",
        "@id": `${entity.demoUrl}#proof-image`,
        url: `${entity.url}assets/shots/demo/after.webp`,
        width: 1280,
        height: 800,
        caption: "Dezzi after Vite HMR applied the coding agent's 1-line diff: computed border-radius 16px, inline preview dropped, and Actions row marked Done.",
      },
    ],
  }, dateModified)

  const checkRows = d.checks
    .map((c) => `            <tr>\n              <th scope="row">${escapeHtml(c.rule)}</th>\n              <td>${escapeHtml(c.measured)}</td>\n              <td><span class="status-ok">PASS</span></td>\n            </tr>`)
    .join("\n")

  const walkRows = d.walkthrough
    .map((w) => `            <tr>\n              <th scope="row">${escapeHtml(w.time)}</th>\n              <td>${escapeHtml(w.picture)}</td>\n              <td>${escapeHtml(w.words)}</td>\n            </tr>`)
    .join("\n")

  const bodyHtml = `    <section class="band band-0 hero" aria-labelledby="page-title">
      <div class="wrap">
        <h1 id="page-title">Reproducible Live Edit Demo</h1>
        <p class="lead">Dezzi is an open-source (MIT) agentic design tool that turns live browser edits into structured briefs for your coding agent. Below is a verified end-to-end run against a minimal Vite + React app—showing real captures, the exact <code>wait_for_change</code> MCP brief, the reviewed 1-line <code>git diff</code>, and copy-pasteable files to repeat the run from an empty directory.</p>
        <div class="hero-actions">
          <a class="btn btn-primary" href="#diff">Inspect the reviewed diff</a>
          <a class="btn btn-secondary" href="#reproduce">Repeat from an empty folder</a>
          <a class="btn btn-secondary" href="../setup/">Setup guide</a>
          <a class="btn btn-secondary" href="../compatibility/">Compatibility &amp; limits</a>
        </div>
        <div class="meta-strip">
          <span>Verified on <time datetime="${escapeHtml(d.date)}">${escapeHtml(longDate)}</time></span>
          <span>Run on <code>main</code> <code>${escapeHtml(d.commit)}</code> (9 commits after <code>v${escapeHtml(entity.softwareVersion)}</code>; not the <code>v${escapeHtml(entity.softwareVersion)}</code> download) · Node ${escapeHtml(d.nodeVersion)} · React ${escapeHtml(d.reactVersion)} · Vite ${escapeHtml(d.viteVersion)}</span>
          <a href="index.md">Read as Markdown</a>
          <a href="../llms.txt">llms.txt</a>
        </div>
      </div>
    </section>

    <section class="band band-1" id="captures" aria-labelledby="h-captures">
      <div class="wrap">
        <div class="section-head">
          <h2 id="h-captures">Before, preview, and landed code</h2>
          <p class="section-summary">Real unedited captures taken at 1280×800 in ${escapeHtml(d.browser)}. The host app (<code>pricing-app</code>) has zero Dezzi imports; <code>dezzi.config.mjs</code> lives beside the app folder.</p>
        </div>
        <div class="shot-grid">
          <figure class="shot-card">
            <img src="../assets/shots/demo/before.webp" width="1280" height="800" alt="Pricing app open in Dezzi before editing: Start free trial button with 12px border radius (rounded-xl)." fetchpriority="high">
            <figcaption><strong>1. Before:</strong> <code>#cta</code> renders with <code>rounded-xl</code> (computed <code>12px</code>, no inline style).</figcaption>
          </figure>
          <figure class="shot-card">
            <img src="../assets/shots/demo/preview.webp" width="1280" height="800" alt="Dezzi Actions tab showing pin 1 on Start free trial, Corner radius 16px preview, and Connect to MCP." loading="lazy">
            <figcaption><strong>2. Preview &amp; Send:</strong> Corner radius set to <code>16</code> (inline preview <code>16px</code>), queued for HTTP MCP.</figcaption>
          </figure>
          <figure class="shot-card">
            <img src="../assets/shots/demo/after.webp" width="1280" height="800" alt="Dezzi Actions tab after Vite HMR and resolve_change: grey checkmark pin on Start free trial and row 1 marked Done." loading="lazy">
            <figcaption><strong>3. After HMR:</strong> Agent swapped <code>rounded-xl</code> to <code>rounded-2xl</code>; inline preview dropped, grey checkmark pin on button, row reads <strong>Done</strong>.</figcaption>
          </figure>
        </div>
        <div class="notice">
          <strong>How this run was made:</strong> ${escapeHtml(d.methodology)}
        </div>
      </div>
    </section>

    <section class="band band-0" id="diff" aria-labelledby="h-diff">
      <div class="wrap">
        <div class="section-head">
          <h2 id="h-diff">Exact MCP brief &amp; reviewed git diff</h2>
          <p class="section-summary">In the verification run, the Playwright harness triggered <strong>Send to chat (1)</strong> and received change <code>${escapeHtml(d.changeId)}</code> over <code>wait_for_change</code>; the coding agent read that brief, updated one class in <code>src/App.jsx</code>, and the harness called <code>resolve_change</code> after Vite HMR confirmed the landed style.</p>
        </div>
        <div class="fit-grid">
          <article class="fit-cell">
            <h3>Brief delivered by <code>wait_for_change</code></h3>
            <pre class="code-box" tabindex="0" role="region" aria-label="Markdown brief delivered by wait_for_change"><code>${escapeHtml(d.brief)}</code></pre>
          </article>
          <article class="fit-cell">
            <h3>Reviewed <code>git diff</code> (1 file, 1 class)</h3>
            <pre class="code-box" tabindex="0" role="region" aria-label="Reviewed 1-line git diff in src/App.jsx"><code>${formatDiffHtml(d.diff)}</code></pre>
            <p class="table-note"><code>git status --short</code>: <code>${escapeHtml(d.gitStatus.trim())}</code> (host <code>package.json</code> untouched).</p>
          </article>
          <article class="fit-cell span-2">
            <h3><code>resolve_change</code> response</h3>
            <pre class="code-box" tabindex="0" role="region" aria-label="JSON response from resolve_change"><code>${escapeHtml(d.resolveJson)}</code></pre>
          </article>
        </div>

        <h3 class="sub-heading">Pass-rule measurements</h3>
        <div class="table-scroll" tabindex="0" role="region" aria-label="Live edit verification pass rules">
          <table class="support-table">
            <caption>Measured pass rules for live edit run ${escapeHtml(d.changeId)}</caption>
            <thead>
              <tr>
                <th scope="col">Check</th>
                <th scope="col">Measured result</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
${checkRows}
            </tbody>
          </table>
        </div>
      </div>
    </section>

    <section class="band band-1" id="reproduce" aria-labelledby="h-reproduce">
      <div class="wrap">
        <div class="section-head">
          <h2 id="h-reproduce">Steps to repeat from an empty directory</h2>
          <p class="section-summary">Every file needed to reproduce this run is below. Use isolated ports (<code>5391</code>–<code>5394</code>), an explicit private <code>HOME</code> directory, and an <strong>absolute</strong> <code>--config</code> path (Dezzi resolves relative <code>--config</code> paths inside <code>--project-root</code>).</p>
        </div>

        <h3 class="sub-heading">1. Write the minimal sample app (<code>pricing-app/</code>) and <code>dezzi.config.mjs</code></h3>
        <p class="section-summary">Note: <code>pricing-app/src/app.css</code> hand-writes Tailwind-named utility classes (no Tailwind build step), and <code>dezzi.config.mjs</code> sets <code>host: { tailwind: true }</code> so Dezzi emits Tailwind class hints in the brief.</p>
        <pre class="code-box" tabindex="0" role="region" aria-label="Shell commands creating pricing-app source files and dezzi.config.mjs"><code>${escapeHtml(DEMO_REPRO_FILES)}</code></pre>

        <h3 class="sub-heading">2. Install dependencies, commit initial state, and start Vite on port 5391</h3>
        <pre class="code-box" tabindex="0" role="region" aria-label="Commands to install pricing-app, initialize git, and start Vite"><code>${escapeHtml(DEMO_REPRO_APP)}</code></pre>

        <h3 class="sub-heading">3. Start Dezzi with an explicit private <code>HOME</code> and absolute <code>--config</code></h3>
        <pre class="code-box" tabindex="0" role="region" aria-label="Commands to clone Dezzi and start it with private HOME and absolute config path"><code>${escapeHtml(DEMO_REPRO_DEZZI)}</code></pre>

        <h3 class="sub-heading">4. Connect an MCP client, edit Corner radius, and apply the diff</h3>
        <pre class="code-box" tabindex="0" role="region" aria-label="Steps to run the visual edit and MCP handoff loop"><code>${escapeHtml(DEMO_REPRO_LOOP)}</code></pre>
      </div>
    </section>

    <section class="band band-0" id="walkthrough" aria-labelledby="h-walkthrough">
      <div class="wrap">
        <div class="section-head">
          <h2 id="h-walkthrough">60-second walkthrough script &amp; transcript</h2>
          <p class="section-summary">${escapeHtml(d.releaseNote)}</p>
        </div>
        <div class="table-scroll" tabindex="0" role="region" aria-label="60-second walkthrough shot list and transcript">
          <table class="support-table">
            <caption>60-second verified walkthrough of Dezzi</caption>
            <thead>
              <tr>
                <th scope="col">Time</th>
                <th scope="col">What is on screen</th>
                <th scope="col">Narration / Captions</th>
              </tr>
            </thead>
            <tbody>
${walkRows}
            </tbody>
          </table>
        </div>
      </div>
    </section>`

  return renderSubpageHtml(entity, {
    currentSlug: "demo",
    crumbName: "Live edit demo",
    canonical: entity.demoUrl,
    mdHref: "index.md",
    mdTitle: "Dezzi Live Edit Demo (Markdown)",
    title,
    desc,
    jsonLd,
    bodyHtml,
    dateModified,
  })
}

function buildDemoMd(entity, dateModified) {
  const d = entity.demo
  return [
    "# Dezzi Reproducible Live Edit Demo",
    "",
    `> Verified on ${d.date}. ${d.releaseNote} (Node ${d.nodeVersion}, ${d.browser}, React ${d.reactVersion}, Vite ${d.viteVersion}).`,
    "",
    `- **Canonical page:** ${entity.demoUrl}`,
    `- **Change ID:** \`${d.changeId}\``,
    `- **Ports used:** app \`${d.ports.app}\`, proxy \`${d.ports.proxy}\`, ws \`${d.ports.ws}\`, mcp \`${d.ports.mcp}\``,
    `- **Last updated:** ${dateModified}`,
    "",
    `> **How this run was made:** ${d.methodology}`,
    "",
    "## Brief delivered by `wait_for_change`",
    "",
    "```markdown",
    d.brief,
    "```",
    "",
    "## Reviewed `git diff` (1 file, 1 class)",
    "",
    "```diff",
    d.diff,
    "```",
    "",
    `\`git status --short\`: \`${d.gitStatus.trim()}\` (host \`package.json\` untouched).`,
    "",
    "## `resolve_change` response",
    "",
    "```json",
    d.resolveJson,
    "```",
    "",
    "## Pass-rule measurements",
    "",
    "| Check | Measured result | Status |",
    "| --- | --- | --- |",
    ...d.checks.map((c) => `| ${c.rule} | ${c.measured} | PASS |`),
    "",
    "## Steps to repeat from an empty directory",
    "",
    "### 1. Create `pricing-app/` and `dezzi.config.mjs`",
    "",
    "```sh",
    DEMO_REPRO_FILES,
    "```",
    "",
    "### 2. Install, commit, and start Vite",
    "",
    "```sh",
    DEMO_REPRO_APP,
    "```",
    "",
    "### 3. Start Dezzi with explicit `HOME` and absolute `--config`",
    "",
    "```sh",
    DEMO_REPRO_DEZZI,
    "```",
    "",
    "### 4. Run the visual edit and MCP handoff loop",
    "",
    "```sh",
    DEMO_REPRO_LOOP,
    "```",
    "",
    "## 60-second walkthrough transcript",
    "",
    `${d.releaseNote}`,
    "",
    "| Time | Picture | Narration |",
    "| --- | --- | --- |",
    ...d.walkthrough.map((w) => `| ${w.time} | ${w.picture} | ${w.words} |`),
    "",
  ].join("\n")
}

/* ---------- 5. /compare/ (HTML + MD) ---------- */

function buildCompareJsonLd(entity, dateModified) {
  const title = "Dezzi vs Other Agentic Design Tools — Compare Visual Editors for Live Apps"
  const desc = "Compare Dezzi with Onlook, Stagewise, Lovable, v0, Figma, Builder.io Code, and Browser DevTools on local privacy, host footprint, frameworks, and MCP support."
  return {
    title,
    desc,
    data: buildSubpageJsonLd(entity, {
      url: entity.compareUrl,
      crumbName: "Compare tools",
      title,
      desc,
      extraNodes: (pageId) => [
        {
          "@type": "FAQPage",
          "@id": `${entity.compareUrl}#faq`,
          isPartOf: { "@id": pageId },
          mainEntity: entity.faq.map(({ q, a }) => ({
            "@type": "Question",
            name: q,
            acceptedAnswer: { "@type": "Answer", text: a },
          })),
        },
      ],
    }, dateModified),
  }
}

function buildCompareHtml(entity, dateModified) {
  const { title, desc, data } = buildCompareJsonLd(entity, dateModified)
  const longDate = formatLongDate(dateModified)

  const compCols = entity.comparison.columns
  const compHead = compCols
    .map((c) => c.highlight
      ? `              <th scope="col" class="col-dezzi"><span class="dezzi-tag"><span class="dezzi-dot" aria-hidden="true"></span>${escapeHtml(c.label)}</span></th>`
      : `              <th scope="col">${escapeHtml(c.label)}</th>`)
    .join("\n")

  const compRows = entity.comparison.rows
    .map((r) => {
      const cells = compCols
        .map((c) => c.highlight
          ? `              <td class="col-dezzi">${escapeHtml(r[c.key])}</td>`
          : `              <td>${escapeHtml(r[c.key])}</td>`)
        .join("\n")
      return `            <tr>\n              <th scope="row">${escapeHtml(r.label)}</th>\n${cells}\n            </tr>`
    })
    .join("\n")

  const sourceLinks = entity.comparison.sources
    .map((s) => `        <li><a href="${escapeHtml(s.url)}" target="_blank" rel="noopener">${escapeHtml(s.name)}</a> — ${escapeHtml(s.note)}</li>`)
    .join("\n")

  const fitsHtml = entity.whenDezziFits
    .map((item, idx) => {
      const span = idx === entity.whenDezziFits.length - 1 && entity.whenDezziFits.length % 2 === 1 ? " span-2" : ""
      return `        <article class="fit-cell${span}">\n          <h3>${escapeHtml(item.title)}</h3>\n          <p>${escapeHtml(item.body)}</p>\n        </article>`
    })
    .join("\n")

  const altHtml = entity.whenAnotherToolFits
    .map((item) => `        <div class="alt-row">\n          <h3 class="alt-name">${escapeHtml(item.name)}</h3>\n          <p class="alt-body">${escapeHtml(item.body)}</p>\n        </div>`)
    .join("\n")

  const fwRows = entity.frameworks
    .map((fw) => `            <tr>\n              <th scope="row">${escapeHtml(fw.name)}</th>\n              <td>${escapeHtml(fw.status)}</td>\n              <td>${escapeHtml(fw.runtimes)}</td>\n              <td>${escapeHtml(fw.limit)}</td>\n            </tr>`)
    .join("\n")

  const agentRows = entity.agents
    .map((ag) => `            <tr>\n              <th scope="row">${escapeHtml(ag.name)}</th>\n              <td>${escapeHtml(ag.acp)}</td>\n              <td><code>${escapeHtml(ag.mcp)}</code></td>\n              <td><code>${escapeHtml(ag.plugin)}</code></td>\n              <td>${escapeHtml(ag.mcpApp)}</td>\n            </tr>`)
    .join("\n")

  const toolItems = entity.mcp.tools
    .map((t) => `        <li><code>${escapeHtml(t.name)}</code> — ${escapeHtml(t.purpose)}</li>`)
    .join("\n")

  const faqHtml = entity.faq
    .map(({ q, a }) => `        <article class="qa-item">\n          <h3>${escapeHtml(q)}</h3>\n          <p class="qa-a">${escapeHtml(a)}</p>\n        </article>`)
    .join("\n")

  const bodyHtml = `    <section class="band band-0 hero" aria-labelledby="page-title">
      <div class="wrap">
        <h1 id="page-title">Dezzi vs Other Agentic Design Tools</h1>
        <p class="lead">Dezzi is an open-source (MIT), local-first agentic design tool that attaches to your running React (Next.js or Vite with React), Angular, or plain HTML app over a <code>127.0.0.1</code> loopback proxy and hands visual edits and pinned notes to your coding agent via remote HTTP MCP or ACP. Your host app never imports Dezzi, and 0 KB ships to production.</p>
        <div class="hero-actions">
          <a class="btn btn-primary" href="${escapeHtml(entity.downloadUrl)}">Download for Mac</a>
          <a class="btn btn-secondary" href="../setup/">Setup guide</a>
          <a class="btn btn-secondary" href="../demo/">Live edit demo</a>
          <a class="btn btn-secondary" href="${escapeHtml(entity.codeRepository)}" target="_blank" rel="noopener">GitHub</a>
        </div>
        <div class="meta-strip">
          <span>Sources checked <time datetime="${escapeHtml(entity.comparison.checkedAt)}">${escapeHtml(longDate)}</time></span>
          <span>MIT License · $0 · 0 accounts · 0 telemetry · v${escapeHtml(entity.softwareVersion)}</span>
          <a href="index.md">Read as Markdown</a>
          <a href="../llms.txt">llms.txt</a>
        </div>
      </div>
    </section>

    <section class="band band-1" id="comparison" aria-labelledby="h-comparison">
      <div class="wrap">
        <div class="section-head">
          <h2 id="h-comparison">How Dezzi compares with other visual editors and AI UI tools</h2>
          <p class="section-summary">Compare architecture, host-code footprint, framework support, design-system tokens, coding-agent protocols, privacy, and licensing side by side. Checked against primary sources on ${escapeHtml(entity.comparison.checkedAt)}.</p>
        </div>
        <p class="scroll-hint" aria-hidden="true">Scroll horizontally to view all columns &rarr;</p>
        <div class="table-scroll" tabindex="0" role="region" aria-label="Agentic design tools comparison table">
          <table class="compare-table">
            <caption>Comparison of Dezzi, Onlook, Stagewise, Lovable, v0 Design Mode, Figma with Dev Mode and MCP, Builder.io Code, and Browser DevTools</caption>
            <thead>
              <tr>
                <th scope="col">Dimension</th>
${compHead}
              </tr>
            </thead>
            <tbody>
${compRows}
            </tbody>
          </table>
        </div>
        <p class="table-note">${escapeHtml(entity.comparison.hostFootprintNote)}</p>
        <h3 class="sub-heading">Competitor sources (checked ${escapeHtml(entity.comparison.checkedAt)})</h3>
        <ul class="tools-list">
${sourceLinks}
        </ul>
      </div>
    </section>

    <section class="band band-0" id="fit" aria-labelledby="h-fit">
      <div class="wrap">
        <div class="section-head">
          <h2 id="h-fit">When Dezzi is the best fit</h2>
          <p class="section-summary">Dezzi is built for teams and builders editing existing local web apps with their own coding agent—not replacing your repo or IDE.</p>
        </div>
        <div class="fit-grid">
${fitsHtml}
        </div>

        <div class="section-head alt-heading">
          <h2 id="h-alternatives">When another tool fits better</h2>
          <p class="section-summary">Pick one of these tools when its workflow matches your project better than a local loopback visual editor.</p>
        </div>
        <div class="alt-list">
${altHtml}
        </div>
      </div>
    </section>

    <section class="band band-1" id="support" aria-labelledby="h-support">
      <div class="wrap">
        <div class="section-head">
          <h2 id="h-support">Supported frameworks, coding agents, and MCP tools</h2>
          <p class="section-summary">Checked against <code>main</code> <code>${escapeHtml(entity.checkedCommit)}</code> on ${escapeHtml(entity.checkedAt)}. See <a href="../compatibility/">Compatibility &amp; known limits</a> for platform and packaging details.</p>
        </div>

        <h3 class="sub-heading">Supported frameworks</h3>
        <div class="table-scroll" tabindex="0" role="region" aria-label="Supported frameworks table">
          <table class="support-table">
            <caption>Frameworks supported by Dezzi (checked ${escapeHtml(entity.checkedAt)})</caption>
            <thead>
              <tr>
                <th scope="col">Framework</th>
                <th scope="col">Status</th>
                <th scope="col">Runtimes</th>
                <th scope="col">Limit</th>
              </tr>
            </thead>
            <tbody>
${fwRows}
            </tbody>
          </table>
        </div>

        <h3 class="sub-heading">Supported coding agents &amp; MCP clients</h3>
        <div class="table-scroll" tabindex="0" role="region" aria-label="Supported coding agents and MCP clients table">
          <table class="support-table">
            <caption>Coding agents and MCP clients supported by Dezzi</caption>
            <thead>
              <tr>
                <th scope="col">Coding agent</th>
                <th scope="col">Local ACP runs</th>
                <th scope="col">Remote HTTP MCP</th>
                <th scope="col">Agent Plugin</th>
                <th scope="col">MCP App side panel</th>
              </tr>
            </thead>
            <tbody>
${agentRows}
            </tbody>
          </table>
        </div>

        <h3 class="sub-heading">11 MCP tools at <code>${escapeHtml(entity.mcp.endpoint)}</code></h3>
        <ul class="tools-list">
${toolItems}
        </ul>
      </div>
    </section>

    <section class="band band-0" id="faq" aria-labelledby="h-faq">
      <div class="wrap">
        <div class="section-head">
          <h2 id="h-faq">Frequently asked questions</h2>
          <p class="section-summary">Direct answers to common questions about Dezzi’s install path, Mac download status, frameworks, coding agents, Undo checkpoints, and licensing.</p>
        </div>
        <div class="qa-list">
${faqHtml}
        </div>
      </div>
    </section>`

  return renderSubpageHtml(entity, {
    currentSlug: "compare",
    crumbName: "Compare tools",
    canonical: entity.compareUrl,
    mdHref: "index.md",
    mdTitle: "Compare Dezzi (Markdown)",
    title,
    desc,
    jsonLd: data,
    bodyHtml,
    dateModified,
  })
}

function buildCompareMd(entity, dateModified) {
  const cols = entity.comparison.columns
  const lines = [
    "# Dezzi vs Other Agentic Design Tools",
    "",
    "> Dezzi is an open-source (MIT), local-first agentic design tool that attaches to your running React (Next.js or Vite with React), Angular, or plain HTML app over a `127.0.0.1` loopback proxy and hands visual edits and pinned notes to your coding agent via remote HTTP MCP or ACP. Your host app never imports Dezzi, and 0 KB ships to production.",
    "",
    `- **Canonical comparison page:** ${entity.compareUrl}`,
    `- **Homepage:** ${entity.url}`,
    `- **Setup guide:** ${entity.setupUrl} ([Markdown](${entity.url}setup.md))`,
    `- **Compatibility & limits:** ${entity.compatibilityUrl}`,
    `- **Live edit demo:** ${entity.demoUrl}`,
    `- **LLM index:** ${entity.url}llms.txt`,
    `- **GitHub (MIT):** ${entity.codeRepository}`,
    `- **Sources checked:** ${entity.comparison.checkedAt} (updated ${dateModified})`,
    "",
    "## Side-by-side comparison",
    "",
    `| Dimension | ${cols.map((c) => c.label).join(" | ")} |`,
    `| --- | ${cols.map(() => "---").join(" | ")} |`,
    ...entity.comparison.rows.map((r) => `| ${r.label} | ${cols.map((c) => r[c.key]).join(" | ")} |`),
    "",
    `*Note:* ${entity.comparison.hostFootprintNote}`,
    "",
    `### Competitor sources (checked ${entity.comparison.checkedAt})`,
    "",
    ...entity.comparison.sources.map((s) => `- [${s.name}](${s.url}) — ${s.note}`),
    "",
    "## When Dezzi is the best fit",
    "",
    ...entity.whenDezziFits.map((item) => `- **${item.title}:** ${item.body}`),
    "",
    "## When another tool fits better",
    "",
    ...entity.whenAnotherToolFits.map((item) => `- **${item.name}:** ${item.body}`),
    "",
    `## Supported frameworks (checked against \`main\` \`${entity.checkedCommit}\` on ${entity.checkedAt})`,
    "",
    "| Framework | Status | Runtimes | Limit |",
    "| --- | --- | --- | --- |",
    ...entity.frameworks.map((fw) => `| ${fw.name} | ${fw.status} | ${fw.runtimes} | ${fw.limit} |`),
    "",
    "## Supported coding agents & MCP clients",
    "",
    "| Coding agent | Local ACP runs | Remote HTTP MCP | Agent Plugin | MCP App side panel |",
    "| --- | --- | --- | --- | --- |",
    ...entity.agents.map((ag) => `| ${ag.name} | ${ag.acp} | \`${ag.mcp}\` | \`${ag.plugin}\` | ${ag.mcpApp} |`),
    "",
    `### 11 MCP tools at \`${entity.mcp.endpoint}\``,
    "",
    ...entity.mcp.tools.map((t) => `- \`${t.name}\` — ${t.purpose}`),
    "",
    "## Frequently asked questions",
    "",
  ]

  for (const { q, a } of entity.faq) {
    lines.push(`### ${q}`)
    lines.push("")
    lines.push(a)
    lines.push("")
  }

  return lines.join("\n")
}

/* ---------- 6. 404.html ---------- */

function build404Html(entity) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Page Not Found — Dezzi</title>
  <meta name="robots" content="noindex, follow">
  <meta name="color-scheme" content="dark">
  <meta name="theme-color" content="#000000">
  <style>
    :root {
      color-scheme: dark;
      --bg: #000;
      --line: rgb(255 255 255 / 0.14);
      --text: #fafafa;
      --text-2: #a1a1aa;
      --accent: #798cff;
      --font: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100vh;
      display: grid;
      place-items: center;
      padding: 32px 20px;
      background: var(--bg);
      color: var(--text);
      font-family: var(--font);
      line-height: 1.6;
    }
    main { max-width: 540px; width: 100%; }
    h1 { margin: 0 0 12px; font-size: clamp(32px, 6vw, 48px); font-weight: 500; letter-spacing: -0.03em; line-height: 1.1; }
    p { margin: 0 0 24px; color: var(--text-2); }
    .links { display: flex; flex-wrap: wrap; gap: 10px; }
    a {
      display: inline-flex;
      align-items: center;
      min-height: 44px;
      padding: 0 16px;
      border-radius: 10px;
      border: 1px solid var(--line);
      color: var(--text);
      text-decoration: none;
      font-size: 14.5px;
      font-weight: 500;
    }
    a.primary { background: var(--text); color: #0b0b0b; border-color: transparent; }
    a:focus-visible { outline: 2px solid var(--accent); outline-offset: 3px; }
  </style>
</head>
<body>
  <main id="main" tabindex="-1">
    <h1>Page not found</h1>
    <p>Nothing lives at this address on the Dezzi site. Pick one of the pages below.</p>
    <nav class="links" aria-label="Dezzi pages">
      <a class="primary" href="${escapeHtml(entity.url)}">Dezzi home</a>
      <a href="${escapeHtml(entity.setupUrl)}">Setup guide</a>
      <a href="${escapeHtml(entity.compatibilityUrl)}">Compatibility &amp; limits</a>
      <a href="${escapeHtml(entity.demoUrl)}">Live edit demo</a>
      <a href="${escapeHtml(entity.compareUrl)}">Compare tools</a>
      <a href="${escapeHtml(entity.codeRepository)}" target="_blank" rel="noopener">GitHub</a>
    </nav>
  </main>
</body>
</html>
`
}

/* ---------- 7. llms.txt, robots.txt, sitemap.xml ---------- */

function buildLlmsTxt(entity) {
  return [
    `# ${entity.name}`,
    "",
    `> ${entity.description}`,
    "",
    `${entity.disambiguatingDescription}`,
    "",
    "## Start Here (Coding Agents & Overview)",
    "",
    `- [Setup Guide (HTML)](${entity.setupUrl}) ([Markdown: setup.md](${entity.url}setup.md)): Clone Dezzi (not published on npm), connect remote HTTP MCP at \`${entity.mcp.endpoint}\`, install Claude Code / Codex ACP adapters, and check Mac download status.`,
    `- [Compatibility & Known Limitations (HTML)](${entity.compatibilityUrl}) ([Markdown](${entity.compatibilityUrl}index.md)): Dated matrix (checked ${entity.checkedAt} against \`main\` \`${entity.checkedCommit}\`) covering frameworks, coding agents, platforms, and known limits.`,
    `- [Reproducible Live Edit Demo (HTML)](${entity.demoUrl}) ([Markdown](${entity.demoUrl}index.md)): Verified React edit, real \`wait_for_change\` brief, reviewed 1-line git diff, and HMR verification.`,
    `- [Compare Dezzi vs Other Agentic Design Tools (HTML)](${entity.compareUrl}) ([Markdown](${entity.compareUrl}index.md)): Dated side-by-side matrix with primary sources and 12 FAQs.`,
    `- [Dezzi Homepage (Markdown)](${entity.url}index.md): Concise mirror of the homepage.`,
    `- [Full documentation (llms-full.txt)](${entity.url}llms-full.txt): Homepage, setup, compatibility, demo, and comparison in one file.`,
    "",
    "## Core Technical Facts",
    "",
    `- **Shipped version:** GitHub release \`v${entity.softwareVersion}\` (internal files report \`${entity.packageVersion}\`; \`0.1.2\` is not shipped).`,
    "- **Install:** Not published on npm. From a git clone, run `npm install` and `npx dezzi` (Node.js 20.9+).",
    `- **Mac download:** ${entity.macDownloadNote}`,
    "- **Frameworks:** React (Next.js App & Pages Router, Vite with React), Angular, plain HTML. Vue, Svelte, Solid, and Astro are not supported.",
    "- **Visual edits:** Every visual edit goes to your coding agent (Dezzi does not write Tailwind classes directly to source; on Tailwind projects the brief also names the class to change).",
    "- **Host app footprint:** 0 KB in production; zero host imports; `package.json` untouched when run from a git clone; local dev state goes in `.local/dezzi/`.",
    "- **Privacy & network:** Loopback-only (`127.0.0.1`), 0 accounts, 0 API keys, 0 telemetry, MIT License. Dezzi checks GitHub for updates (disable with `DEZZI_NO_UPDATE_CHECK=1`), and your coding agent uses its own model service.",
    `- **MCP endpoint:** \`${entity.mcp.endpoint}\` (Streamable HTTP; never stdio; connect one waiting agent per Dezzi; 11 tools: ${entity.mcp.tools.map((t) => `\`${t.name}\``).join(", ")}).`,
    "- **Local ACP agents:** Cursor, Gemini CLI, Antigravity, plus Claude Code (`npm install -g @agentclientprotocol/claude-agent-acp`) and Codex (`npm install -g @agentclientprotocol/codex-acp`).",
    "- **MCP App panel:** `open_dezzi` renders `ui://dezzi/editor.html` beside chat in SEP-1865 hosts (verified in Antigravity 2.35.1).",
    "- **Platforms:** GitHub Actions CI is configured for Ubuntu and macOS in the repo but currently disabled on `phil8-li/dezzi` (last `main` CI run: 2026-10-23); last full local macOS test run: 2026-12-25. Windows is expected to run from a git clone but is untested.",
    "",
    "## Repository Documentation & Plugin",
    "",
    `- [GitHub Repository (phil8-li/dezzi)](${entity.codeRepository})`,
    `- [Download Dezzi for Mac (.dmg, unsigned v${entity.softwareVersion})](${entity.downloadUrl})`,
    `- [Agent Handoff & MCP Docs](${entity.codeRepository}/blob/main/docs/agent-handoff.md)`,
    `- [Agent Plugin Package (currently untested)](${entity.codeRepository}/blob/main/docs/agent-plugin.md)`,
    `- [Dezzi Skill (SKILL.md)](${entity.codeRepository}/blob/main/plugin/skills/dezzi/SKILL.md)`,
    `- [Using Dezzi](${entity.codeRepository}/blob/main/docs/using.md)`,
    `- [Architecture & Security Model](${entity.codeRepository}/blob/main/docs/architecture.md)`,
    `- [Angular Hosts Guide](${entity.codeRepository}/blob/main/docs/angular.md)`,
    `- [Comparison Guide (Repo)](${entity.codeRepository}/blob/main/docs/comparison.md)`,
    "",
  ].join("\n")
}

function buildRobotsTxt(entity) {
  const bots = [
    "Googlebot",
    "Google-Extended",
    "OAI-SearchBot",
    "GPTBot",
    "ChatGPT-User",
    "ClaudeBot",
    "Claude-SearchBot",
    "Claude-User",
    "PerplexityBot",
    "Applebot",
    "Applebot-Extended",
    "bingbot",
  ]
  return [
    `# ${entity.url}robots.txt`,
    "User-agent: *",
    "Allow: /",
    "",
    ...bots.flatMap((bot) => [`User-agent: ${bot}`, "Allow: /", ""]),
    `Sitemap: ${entity.url}sitemap.xml`,
    "",
  ].join("\n")
}

function buildSitemapXml(entity, dateModified) {
  // Canonical HTML pages only; Markdown mirrors and llms.txt stay linked via <link rel="alternate">.
  const locs = [
    entity.url,
    entity.setupUrl,
    entity.compatibilityUrl,
    entity.demoUrl,
    entity.compareUrl,
  ]
  const rows = locs.map((loc) => `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${dateModified}</lastmod>\n  </url>`)
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...rows,
    "</urlset>",
    "",
  ].join("\n")
}

function run() {
  const entity = JSON.parse(fs.readFileSync(ENTITY_PATH, "utf8"))
  const rawIndex = fs.readFileSync(INDEX_PATH, "utf8")
  const dateModified = entity.updatedDate

  const nextIndex = injectHomeJsonLd(rawIndex, entity, dateModified)
  const overview = buildIndexMd(nextIndex, entity, dateModified)
  const setupMd = buildSetupMd(entity, dateModified)
  const compatibilityMd = buildCompatibilityMd(entity, dateModified)
  const demoMd = buildDemoMd(entity, dateModified)
  const comparisonMd = buildCompareMd(entity, dateModified)
  const full = [
    `# ${entity.name} — full documentation`,
    `Source: ${entity.url} | Checked against main ${entity.checkedCommit} | Updated: ${dateModified}`,
    ...[overview, setupMd, compatibilityMd, demoMd, comparisonMd].map((text) => `---\n\n${text.trimEnd()}`),
  ].join("\n\n") + "\n"

  const outputs = [
    [INDEX_PATH, nextIndex],
    [path.join(ROOT, "index.md"), overview],
    [path.join(ROOT, "setup", "index.html"), buildSetupHtml(entity, dateModified)],
    [path.join(ROOT, "setup.md"), setupMd],
    [path.join(ROOT, "compatibility", "index.html"), buildCompatibilityHtml(entity, dateModified)],
    [path.join(ROOT, "compatibility", "index.md"), compatibilityMd],
    [path.join(ROOT, "demo", "index.html"), buildDemoHtml(entity, dateModified)],
    [path.join(ROOT, "demo", "index.md"), demoMd],
    [path.join(ROOT, "compare", "index.html"), buildCompareHtml(entity, dateModified)],
    [path.join(ROOT, "compare", "index.md"), comparisonMd],
    [path.join(ROOT, "404.html"), build404Html(entity)],
    [path.join(ROOT, "llms-full.txt"), full],
    [path.join(ROOT, "llms.txt"), buildLlmsTxt(entity)],
    [path.join(ROOT, "robots.txt"), buildRobotsTxt(entity)],
    [path.join(ROOT, "sitemap.xml"), buildSitemapXml(entity, dateModified)],
  ]

  if (CHECK_MODE) {
    const stale = []
    for (const [file, expected] of outputs) {
      const actual = fs.existsSync(file) ? fs.readFileSync(file, "utf8") : null
      if (actual !== expected) stale.push(path.relative(ROOT, file))
    }
    if (stale.length) {
      console.error(`aeo-gen --check FAILED: ${stale.length} file(s) out of date:`)
      for (const f of stale) console.error(`  - ${f}`)
      console.error("Run: node tools/aeo-gen.mjs")
      process.exit(1)
    }
    console.log(`aeo-gen --check OK (${outputs.length} files up to date)`)
    return
  }

  for (const [file, content] of outputs) {
    fs.mkdirSync(path.dirname(file), { recursive: true })
    fs.writeFileSync(file, content, "utf8")
    console.log(`wrote ${path.relative(ROOT, file)} (${Buffer.byteLength(content, "utf8")} bytes)`)
  }
}

run()
