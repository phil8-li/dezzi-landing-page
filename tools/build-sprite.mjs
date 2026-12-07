#!/usr/bin/env node
/**
 * Writes assets/icons.svg: a sprite of the editor's own glyphs, so the
 * landing page draws the same marks the product does.
 *
 *   node tools/build-sprite.mjs                                     (clone at ../app)
 *   DEZZI_REPO=<path to dezzi> node tools/build-sprite.mjs
 *
 * Reads src/core/icons.ts through esbuild rather than copying path data by
 * hand, so a redrawn glyph in the editor is one re-run away from the site.
 */

import fs from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"
import { createRequire } from "node:module"

const here = path.dirname(fileURLToPath(import.meta.url))
// The Dezzi checkout whose glyphs the page draws: a sibling checkout of
// phil8-li/dezzi (../app or ../dezzi), or DEZZI_REPO.
const repo = path.resolve(
  process.env.DEZZI_REPO ??
    (fs.existsSync(path.join(here, "..", "..", "app", "src", "core", "icons.ts"))
      ? path.join(here, "..", "..", "app")
      : path.join(here, "..", "..", "dezzi"))
)
const require = createRequire(import.meta.url)
const esbuild = require(path.join(repo, "node_modules", "esbuild"))

const NAMES = [
  "ArrowRight", "Check", "Code", "Component", "Copy", "Cursor", "ExternalLink",
  "Eye", "GapColumn", "Grid2x2", "Image", "ListChecks", "Lock", "MessageSquare",
  "PanelLeft", "PanelRight", "Pencil", "Play", "Ruler", "Search", "Send",
  "SpaceBetweenHorizontal", "ToolUndo", "Trash", "Type", "Plus",
  "CornerRadius", "Opacity", "FlowHorizontal", "ToolRedo", "Sun", "ToolClose",
]
// Landing-page-only symbols not carried in the editor's pruned icon set.
const SITE_SYMBOLS = [
  `  <symbol id="i-Sparkles" viewBox="0 0 24 24"><path d="M13.8255 6.2609C13.3991 6.2227 12.1409 5.9609 12.1409 5.9609A1.7391 1.7391 0 0 1 10.7345 4.5536S10.4718 3.2955 10.4345 2.87A0.87 0.87 0 1 0 8.6955 2.87C8.6573 3.2955 8.3945 4.5536 8.3945 4.5536A1.7391 1.7391 0 0 1 6.9882 5.96S5.73 6.2236 5.3036 6.26A0.87 0.87 0 0 0 5.3036 8C5.73 8.0373 6.9882 8.3 6.9882 8.3A1.7391 1.7391 0 0 1 8.3945 9.7073S8.6573 10.9655 8.6945 11.3909A0.87 0.87 0 1 0 10.4345 11.3909C10.4718 10.9655 10.7345 9.7073 10.7345 9.7073A1.7391 1.7391 0 0 1 12.1409 8.3009S13.3991 8.0373 13.8255 8A0.87 0.87 0 1 0 13.8255 6.2609zM21.13 14.1782C20.7691 14.1509 19.6973 13.9555 19.6973 13.9555A1.5945 1.5945 0 0 1 18.3682 12.6255S18.1727 11.5545 18.1445 11.1927A0.87 0.87 0 0 0 16.4055 11.1927C16.3782 11.5536 16.1873 12.6245 16.1873 12.6245A1.5945 1.5945 0 0 1 14.8509 13.9609S13.7809 14.1518 13.42 14.1791A0.87 0.87 0 0 0 13.42 15.9173C13.7809 15.9445 14.8518 16.1355 14.8518 16.1355A1.5945 1.5945 0 0 1 16.1882 17.4718S16.3791 18.5418 16.4064 18.9027A0.87 0.87 0 0 0 18.1445 18.9027C18.1727 18.5418 18.3682 17.4709 18.3682 17.4709A1.5945 1.5945 0 0 1 19.6973 16.1409S20.7691 15.9455 21.13 15.9173A0.87 0.87 0 0 0 21.13 14.1782zM9.7682 16.8118C9.4727 16.7936 8.5945 16.6664 8.5945 16.6664A1.4491 1.4491 0 0 1 7.3336 15.4055S7.2064 14.5273 7.1882 14.2318A0.87 0.87 0 0 0 5.4491 14.2318C5.4309 14.5273 5.3045 15.4055 5.3045 15.4055A1.4491 1.4491 0 0 1 4.0436 16.6664S3.1645 16.7936 2.87 16.8118A0.87 0.87 0 1 0 2.87 18.5509C3.1645 18.5691 4.0436 18.6955 4.0436 18.6955A1.4491 1.4491 0 0 1 5.3045 19.9564S5.4318 20.8355 5.45 21.13A0.87 0.87 0 1 0 7.1882 21.13C7.2064 20.8355 7.3336 19.9564 7.3336 19.9564A1.4491 1.4491 0 0 1 8.5945 18.6955S9.4727 18.5682 9.7673 18.55A0.87 0.87 0 1 0 9.7673 16.8118z" fill="currentColor" stroke="none"/></symbol>`,
]
// The toolbar draws these filled while they are on; the sprite carries that
// weight too, as i-<Name>-filled, so the page's toolbar matches the editor's.
const FILLED = ["Cursor", "MessageSquare", "Grid2x2", "PanelLeft", "PanelRight"]

const source = fs.readFileSync(path.join(repo, "src", "core", "icons.ts"), "utf8")
const { code } = await esbuild.transform(source, { loader: "ts", format: "esm" })
const mod = await import(`data:text/javascript;base64,${Buffer.from(code).toString("base64")}`)
const icons = Object.fromEntries(mod.ICON_NAMES.map((name) => [name, null]))
// ICONS itself is not exported; drawIcon needs a DOM. Read the table through
// the one export that reaches it without a document: a tiny fake.
const shapesOf = (name, weight = "auto") => {
  const nodes = []
  const fake = {
    createElementNS: (_ns, tag) => {
      const node = { tag, attrs: {}, children: [], style: { setProperty() {} } }
      node.setAttribute = (key, value) => { node.attrs[key] = value }
      node.append = (...kids) => node.children.push(...kids)
      nodes.push(node)
      return node
    },
  }
  globalThis.document = fake
  const svg = mod.icon(name, 16, weight)
  delete globalThis.document
  return svg.children
}

const escape = (value) => String(value).replace(/&/g, "&amp;").replace(/"/g, "&quot;")
const render = (node) => {
  const attrs = Object.entries(node.attrs).map(([k, v]) => ` ${k}="${escape(v)}"`).join("")
  const kids = node.children.map(render).join("")
  return kids ? `<${node.tag}${attrs}>${kids}</${node.tag}>` : `<${node.tag}${attrs}/>`
}

const missing = NAMES.filter((name) => !(name in icons))
if (missing.length) {
  console.error(`✗ not in src/core/icons.ts: ${missing.join(", ")}`)
  process.exit(1)
}

const symbols = [
  ...NAMES.map((name) => `  <symbol id="i-${name}" viewBox="0 0 24 24">${shapesOf(name).map(render).join("")}</symbol>`),
  ...FILLED.map((name) => `  <symbol id="i-${name}-filled" viewBox="0 0 24 24"><g fill="currentColor">${shapesOf(name, "filled").map(render).join("")}</g></symbol>`),
  ...SITE_SYMBOLS,
]
const out = [
  `<!-- Generated by tools/build-sprite.mjs from src/core/icons.ts. Do not edit. -->`,
  `<svg xmlns="http://www.w3.org/2000/svg" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">`,
  ...symbols,
  `</svg>`,
  ``,
].join("\n")
fs.writeFileSync(path.join(here, "..", "assets", "icons.svg"), out)
console.log(`✓ assets/icons.svg — ${NAMES.length} glyphs, ${FILLED.length} filled`)
