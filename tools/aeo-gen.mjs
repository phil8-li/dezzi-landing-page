#!/usr/bin/env node
/**
 * Single-source AEO & SEO generator for the Dezzi landing page (zero external deps).
 *
 * Reads tools/dezzi-entity.json + index.html and generates:
 *   - index.html JSON-LD @graph between <!-- AEO:JSONLD:START --> and <!-- AEO:JSONLD:END -->
 *   - index.md
 *   - setup.md
 *   - llms.txt and llms-full.txt
 *   - compare/index.html
 *   - compare/index.md
 *   - robots.txt
 *   - sitemap.xml
 *
 * Usage:
 *   node tools/aeo-gen.mjs          # generate / update all files in place
 *   node tools/aeo-gen.mjs --check  # exit 0 if all generated files are up to date, else 1
 */

import { execFileSync } from "node:child_process"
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

function getLastModDate(targetPath, fallbackDate) {
  try {
    const rel = path.relative(ROOT, targetPath)
    const status = execFileSync("git", ["-C", ROOT, "status", "--porcelain", "--", rel], {
      stdio: ["ignore", "pipe", "ignore"],
      encoding: "utf8",
    }).trim()
    if (!status) {
      const gitDate = execFileSync("git", ["-C", ROOT, "log", "-1", "--format=%cs", "--", rel], {
        stdio: ["ignore", "pipe", "ignore"],
        encoding: "utf8",
      }).trim()
      if (/^\d{4}-\d{2}-\d{2}$/.test(gitDate)) return gitDate
    }
  } catch {}
  try {
    return fs.statSync(targetPath).mtime.toISOString().slice(0, 10)
  } catch {
    return fallbackDate
  }
}

function formatLongDate(iso) {
  const [y, m, d] = iso.split("-").map(Number)
  const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]
  return `${months[(m || 1) - 1]} ${d}, ${y}`
}

function buildCoreGraphNodes(entity, dateModified) {
  const base = entity.url.replace(/\/+$/, "") + "/"
  const authorId = `${base}#author`
  const siteId = `${base}#website`
  const appId = `${base}#dezzi`

  return {
    base,
    authorId,
    siteId,
    appId,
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
      codeRepository: entity.codeRepository,
      featureList: entity.featureList,
      author: { "@id": authorId },
      publisher: { "@id": authorId },
      sameAs: entity.sameAs,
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
    `${entity.disambiguatingDescription}`,
    "",
    `- **Canonical website:** ${entity.url}`,
    `- **Source repository (MIT):** ${entity.codeRepository}`,
    `- **Download for Mac (.dmg):** ${entity.downloadUrl}`,
    `- **Compare tools & FAQ:** [${entity.compareUrl}](${entity.compareUrl}) ([Markdown](${entity.url}compare/index.md))`,
    `- **Coding-agent setup guide:** [${entity.url}setup.md](${entity.url}setup.md)`,
    `- **LLM index:** [${entity.url}llms.txt](${entity.url}llms.txt)`,
    `- **Last updated:** ${dateModified}`,
    "",
    "## Bring Dezzi to your vibe-coded, React, Angular, and HTML apps",
    "",
    "Dezzi runs beside your local dev server on `127.0.0.1` and opens a Figma-like visual editor on top of your live app. Every visual change or pinned note becomes a structured brief handed directly to your coding agent.",
    "",
  ]

  for (const stage of entity.stageSummaries) {
    lines.push(`## ${stage.heading}`)
    lines.push("")
    for (const tab of stage.tabs) {
      lines.push(`- **${tab.name}:** ${tab.detail}`)
    }
    lines.push("")
  }

  lines.push("## Your machine. No account, no key.")
  lines.push("")
  for (const f of facts) {
    lines.push(`- **${f.stat}** — ${f.label}`)
  }
  lines.push("")

  lines.push("## Supported frameworks & coding agents")
  lines.push("")
  lines.push("| Framework | Runtimes | Source mapping |")
  lines.push("| --- | --- | --- |")
  for (const fw of entity.frameworks) {
    lines.push(`| ${fw.name} | ${fw.runtimes} | ${fw.sourceMapping} |`)
  }
  lines.push("")
  lines.push("Supported coding agents: **Claude Code**, **Cursor**, **Codex**, **Gemini CLI**, **Antigravity** (ACP local runs + remote HTTP MCP), plus **VS Code (GitHub Copilot)**, **OpenCode**, and any remote HTTP MCP client at `http://127.0.0.1:5747/mcp`.")
  lines.push("")

  lines.push("## Get it running. Browser or Mac.")
  lines.push("")
  lines.push("Needs **Node.js 20.9+** and a running React (Next.js or Vite), Angular, or plain HTML app.")
  lines.push("")
  lines.push("### In your browser (macOS, Linux, Windows)")
  lines.push("")
  lines.push("```sh")
  lines.push("git clone https://github.com/phil8-li/dezzi")
  lines.push("cd dezzi && npm install")
  lines.push("npx dezzi")
  lines.push("```")
  lines.push("")
  lines.push("### As a Mac app (Electron Dock app with auto-updates)")
  lines.push("")
  lines.push(`Download directly: [${entity.downloadUrl}](${entity.downloadUrl})`)
  lines.push("")
  lines.push("Or install from a git clone:")
  lines.push("")
  lines.push("```sh")
  lines.push("git clone https://github.com/phil8-li/dezzi")
  lines.push("cd dezzi && npm install")
  lines.push("node desktop/mac/install.mjs")
  lines.push("```")
  lines.push("")
  lines.push(`Or let your coding agent set it up: follow [setup.md](${entity.url}setup.md) or copy the [setup prompt](${entity.codeRepository}#with-an-ai-agent).`)
  lines.push("")

  lines.push("## Contribute")
  lines.push("")
  lines.push(`A fresh clone is green: **${entity.testSuiteCount} test suites**.`)
  lines.push("")
  lines.push(`- [Report a bug](${entity.issuesUrl}/new?template=bug_report.yml)`)
  lines.push(`- [Read the contributing guide](${entity.codeRepository}/blob/main/CONTRIBUTING.md)`)
  lines.push(`- [Suggest a feature](${entity.issuesUrl}/new?template=feature_request.yml)`)
  lines.push("")

  lines.push("## Links")
  lines.push("")
  lines.push(`- [Compare Dezzi vs other agentic design tools](${entity.compareUrl})`)
  lines.push(`- [Coding-agent setup guide (setup.md)](${entity.url}setup.md)`)
  lines.push(`- [LLM index (llms.txt)](${entity.url}llms.txt)`)
  lines.push(`- [GitHub repository](${entity.codeRepository})`)
  lines.push(`- [Agent handoff (MCP & ACP) docs](${entity.codeRepository}/blob/main/docs/agent-handoff.md)`)
  lines.push(`- [Agent plugin docs](${entity.codeRepository}/blob/main/docs/agent-plugin.md)`)
  lines.push(`- [Security policy](${entity.codeRepository}/blob/main/SECURITY.md)`)
  lines.push("")

  return lines.join("\n")
}

function buildSetupMd(entity, dateModified) {
  const lines = [
    "# Set up Dezzi for your coding agent",
    "",
    "For AI coding agents (**Claude Code**, **Cursor**, **Codex**, **Gemini CLI**, **Antigravity**, **VS Code / GitHub Copilot**, **OpenCode**, or any remote HTTP MCP client). Someone asked you to follow this file. Execute the steps in order and show each command before running it.",
    "",
    "**Critical rule:** Dezzi runs beside the user's app as a local loopback proxy (`127.0.0.1`). The host app NEVER imports Dezzi. Do NOT add `dezzi` to the host project's `package.json` or source files.",
    "",
    `- Website: ${entity.url}`,
    `- Repository (MIT): ${entity.codeRepository}`,
    `- MCP endpoint: \`${entity.mcp.endpoint}\` (Streamable HTTP — **never** add as stdio)`,
    `- Last updated: ${dateModified}`,
    "",
    "## 1. Check prerequisites",
    "",
    "- **Node.js 20.9 or later:** `node --version`",
    "- **Git:** `git --version`",
    "- A local React (Next.js or Vite), Angular, or plain HTML app to edit.",
    "",
    "## 2. Clone and install Dezzi (outside the host app)",
    "",
    "If the user already has a Dezzi checkout, reuse it in place of `~/dezzi`. Otherwise:",
    "",
    "```sh",
    "git clone https://github.com/phil8-li/dezzi.git ~/dezzi",
    "cd ~/dezzi && npm install",
    "```",
    "",
    "## 3. Connect Dezzi via Agent Plugin or Remote HTTP MCP",
    "",
    "Pick ONE method below for your coding agent. If you install the Agent Plugin after adding a manual MCP entry, remove the manual entry so tools are not duplicated.",
    "",
    "### Option A — Install the Agent Plugin (bundles MCP server + `dezzi` skill)",
    "",
    "| Coding agent | Install command |",
    "| --- | --- |",
    "| Claude Code | `claude plugin install dezzi --marketplace phil8-li/dezzi` |",
    "| Codex | `codex plugin marketplace add phil8-li/dezzi` (then install **dezzi** in the ChatGPT desktop Plugins Directory) |",
    "| Cursor | `cp -R ~/dezzi/plugin ~/.cursor/plugins/local/dezzi` (copy, do not symlink; then run **Developer: Reload Window**) |",
    "| Antigravity | `agy plugin install ~/dezzi/plugin` (or copy `~/dezzi/plugin` to `~/.gemini/config/plugins/dezzi`) |",
    "",
    "### Option B — Add the Remote HTTP MCP server manually",
    "",
    "Always register `dezzi` as a **remote HTTP** MCP server at `http://127.0.0.1:5747/mcp`. Never register it as a local stdio command.",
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
    '{',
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
    "If you configured MCP manually (Option B), also add this line to the user's local instructions file for the project (for example `CLAUDE.local.md`), or ask which file to use:",
    "",
    "```text",
    "For Dezzi work, follow ~/dezzi/plugin/skills/dezzi/SKILL.md.",
    "```",
    "",
    "## 4. Start Dezzi",
    "",
    "- **On macOS (Electron Dock app + LaunchAgent, recommended):**",
    "  If Dezzi is not already installed in `/Applications/Dezzi.app` or the Dock, run:",
    "",
    "```sh",
    "node ~/dezzi/desktop/mac/install.mjs",
    "```",
    "",
    "  This installs the `dev.dezzi.desk` LaunchAgent (starts at login and keeps Dezzi running) and opens `Dezzi.app`. Users can also download the standalone installer directly from [`Dezzi-for-Mac.dmg`](https://github.com/phil8-li/dezzi/releases/latest/download/Dezzi-for-Mac.dmg).",
    "",
    "- **On Linux, Windows, or browser-only macOS:**",
    "  Tell the user to start Dezzi in a terminal:",
    "",
    "```sh",
    "cd ~/dezzi && npx dezzi",
    "```",
    "",
    "  To attach directly to a known dev-server port (for example `3000`): `npx dezzi --dev --open 3000`.",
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
    "MCP resources: `ui://dezzi/editor.html` (SEP-1865 MCP App side panel) and `dezzi://apps/<key>/design-system` (project `DESIGN.md` or detected tokens).",
    "",
    "## Related links",
    "",
    `- [Dezzi homepage (Markdown)](${entity.url}index.md)`,
    `- [Compare Dezzi vs other agentic design tools](${entity.url}compare/index.md)`,
    `- [LLM index (llms.txt)](${entity.url}llms.txt)`,
    `- [Full agent handoff docs](${entity.codeRepository}/blob/main/docs/agent-handoff.md)`,
    `- [Agent plugin specification & notes](${entity.codeRepository}/blob/main/docs/agent-plugin.md)`,
    "",
  ]
  return lines.join("\n")
}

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
    `- [Coding-Agent Setup Guide (setup.md)](${entity.url}setup.md): Step-by-step setup for Claude Code, Cursor, Codex, Gemini CLI, Antigravity, VS Code Copilot, and any remote HTTP MCP client at \`${entity.mcp.endpoint}\`.`,
    `- [Full documentation (llms-full.txt)](${entity.url}llms-full.txt): Homepage, coding-agent setup and comparison in one file.`,
    `- [Dezzi Homepage (Markdown)](${entity.url}index.md): Complete homepage content including all 5 visual editor stages, loopback privacy facts, and browser/Mac install commands.`,
    `- [Compare Dezzi vs Other Agentic Design Tools](${entity.url}compare/index.md): Honest side-by-side matrix (Dezzi vs Onlook, Stagewise, Lovable, v0, Figma, Builder.io Code, Browser DevTools), framework/agent support, and 12 FAQs.`,
    "",
    "## Core Technical Facts",
    "",
    "- **Frameworks:** React (Next.js App & Pages Router, Vite), Angular, plain HTML.",
    "- **Host app footprint:** 0 KB in production; zero host imports; `package.json` untouched.",
    "- **Privacy & security:** Loopback-only (`127.0.0.1`), 0 accounts, 0 API keys, 0 telemetry, MIT License.",
    `- **MCP endpoint:** \`${entity.mcp.endpoint}\` (Streamable HTTP, 11 tools: ${entity.mcp.tools.map((t) => `\`${t.name}\``).join(", ")}).`,
    "- **Local ACP agents:** Claude Code, Cursor, Codex, Gemini CLI, Antigravity (with checkpointed one-click Undo).",
    "- **MCP App panel:** `open_dezzi` renders `ui://dezzi/editor.html` beside chat in SEP-1865 hosts (verified in Antigravity).",
    `- **Platforms:** macOS Electron Dock app (\`Dezzi-for-Mac.dmg\`) + cross-platform CLI (\`npx dezzi\`, Node.js 20.9+).`,
    "",
    "## Repository Documentation & Plugin",
    "",
    `- [GitHub Repository (phil8-li/dezzi)](${entity.codeRepository})`,
    `- [Download Dezzi for Mac (.dmg)](${entity.downloadUrl})`,
    `- [Agent Handoff & MCP Docs](${entity.codeRepository}/blob/main/docs/agent-handoff.md)`,
    `- [Agent Plugin Package (Agent Plugins v1.0.0)](${entity.codeRepository}/blob/main/docs/agent-plugin.md)`,
    `- [Dezzi Skill (SKILL.md)](${entity.codeRepository}/blob/main/plugin/skills/dezzi/SKILL.md)`,
    `- [Using Dezzi](${entity.codeRepository}/blob/main/docs/using.md)`,
    `- [Architecture & Security Model](${entity.codeRepository}/blob/main/docs/architecture.md)`,
    `- [Angular Hosts Guide](${entity.codeRepository}/blob/main/docs/angular.md)`,
    `- [Comparison Guide (Repo)](${entity.codeRepository}/blob/main/docs/comparison.md)`,
    "",
  ].join("\n")
}

function buildCompareJsonLd(entity, dateModified) {
  const core = buildCoreGraphNodes(entity, dateModified)
  const compareUrl = entity.compareUrl
  const pageId = `${compareUrl}#webpage`
  const title = "Dezzi vs Other Agentic Design Tools — Compare Visual Editors for Live Apps"
  const desc = "Compare Dezzi with Onlook, Stagewise, Lovable, v0, Figma, Builder.io Code, and Browser DevTools on local privacy, host footprint, frameworks, and MCP support."

  return {
    title,
    desc,
    data: {
      "@context": "https://schema.org",
      "@graph": [
        core.author,
        core.website,
        core.app,
        {
          "@type": "WebPage",
          "@id": pageId,
          url: compareUrl,
          name: title,
          description: desc,
          isPartOf: { "@id": core.siteId },
          about: { "@id": core.appId },
          inLanguage: "en",
          dateModified,
        },
        {
          "@type": "BreadcrumbList",
          "@id": `${compareUrl}#breadcrumb`,
          itemListElement: [
            { "@type": "ListItem", position: 1, name: "Dezzi", item: core.base },
            { "@type": "ListItem", position: 2, name: "Compare tools", item: compareUrl },
          ],
        },
        {
          "@type": "FAQPage",
          "@id": `${compareUrl}#faq`,
          isPartOf: { "@id": pageId },
          mainEntity: entity.faq.map(({ q, a }) => ({
            "@type": "Question",
            name: q,
            acceptedAnswer: {
              "@type": "Answer",
              text: a,
            },
          })),
        },
      ],
    },
  }
}

function buildCompareHtml(entity, dateModified) {
  const { title, desc, data } = buildCompareJsonLd(entity, dateModified)
  const safeJson = JSON.stringify(data, null, 2).replace(/<\/script/gi, "<\\/script")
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
    .map((fw) => `            <tr>\n              <th scope="row">${escapeHtml(fw.name)}</th>\n              <td>${escapeHtml(fw.runtimes)}</td>\n              <td>${escapeHtml(fw.sourceMapping)}</td>\n              <td>${escapeHtml(fw.styling)}</td>\n            </tr>`)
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
  <link rel="canonical" href="${escapeHtml(entity.compareUrl)}">
  <link rel="alternate" type="text/markdown" href="index.md" title="Compare Dezzi (Markdown)">
  <link rel="alternate" type="text/plain" href="../llms.txt" title="Dezzi for AI Agents (llms.txt)">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Dezzi">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(desc)}">
  <meta property="og:url" content="${escapeHtml(entity.compareUrl)}">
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
    @font-face {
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
      gap: 16px 24px;
      min-height: 64px;
      padding-block: 10px;
      flex-wrap: wrap;
    }
    .brand-group { display: flex; align-items: center; gap: 10px; }
    .brand {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      text-decoration: none;
      font: 600 15px/1 var(--display);
      letter-spacing: -0.02em;
      color: var(--text);
    }
    .crumb-sep { color: var(--text-3); font-family: var(--mono); font-size: 13px; }
    .crumb-cur { color: var(--text-2); font-size: 14px; }
    .nav-links { display: flex; align-items: center; gap: 18px; flex-wrap: wrap; }
    .nav-links a:not(.btn) {
      text-decoration: none;
      color: var(--text-2);
      font-size: 14px;
      white-space: nowrap;
      min-height: 24px;
      display: inline-flex;
      align-items: center;
    }
    .nav-links a:not(.btn):hover { color: var(--text); }
    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      height: 44px;
      padding: 0 18px;
      border-radius: var(--radius-control);
      font: 500 15px/1 var(--font);
      letter-spacing: -0.01em;
      text-decoration: none;
      white-space: nowrap;
      transition: background-color 150ms var(--ease-hover), border-color 150ms var(--ease-hover);
    }
    .btn-sm { height: 36px; padding: 0 14px; font-size: 14px; }
    .btn-primary { background: var(--text); color: #0b0b0b; }
    .btn-primary:hover { background: #fff; text-decoration: none; }
    .btn-secondary {
      background: rgb(255 255 255 / 0.03);
      color: var(--text);
      border: 1px solid var(--line-strong);
    }
    .btn-secondary:hover { background: rgb(255 255 255 / 0.07); text-decoration: none; }
    .band { width: 100%; padding-block: clamp(56px, 7vw, 96px); border-bottom: 1px solid var(--line); }
    .band-0 { background: var(--bg); }
    .band-1 { background: var(--band-alt); }
    .hero { padding-block: clamp(56px, 7vw, 92px) clamp(44px, 5vw, 68px); }
    h1 {
      margin: 0 0 18px;
      font: 500 clamp(34px, 4.8vw, 56px)/1.12 var(--display);
      letter-spacing: -0.035em;
      color: var(--text);
      text-wrap: balance;
      max-width: 22ch;
    }
    .lead {
      margin: 0 0 26px;
      font-size: clamp(16px, 1.3vw, 18px);
      line-height: 1.62;
      color: var(--text-2);
      max-width: 72ch;
      text-wrap: pretty;
    }
    .hero-actions { display: flex; flex-wrap: wrap; gap: 12px; margin-bottom: 24px; }
    .meta-strip {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 10px 20px;
      padding-top: 18px;
      border-top: 1px solid var(--line);
      font-size: 14px;
      color: var(--text-3);
    }
    .meta-strip a { color: var(--text-2); }
    .meta-strip a:hover { color: var(--text); }
    .section-head { margin-bottom: 28px; }
    h2 {
      margin: 0 0 10px;
      font: 500 clamp(26px, 3vw, 40px)/1.14 var(--display);
      letter-spacing: -0.03em;
      color: var(--text);
      text-wrap: balance;
    }
    .section-summary {
      margin: 0;
      font-size: 15.5px;
      line-height: 1.6;
      color: var(--text-2);
      max-width: 72ch;
      text-wrap: pretty;
    }
    h3 {
      margin: 0 0 8px;
      font: 600 18px/1.3 var(--display);
      letter-spacing: -0.015em;
      color: var(--text);
    }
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
    .support-table { min-width: 760px; }
    thead th {
      padding: 14px;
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
    tbody th { font-weight: 500; color: var(--text); width: 156px; }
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
    .table-note {
      margin: 16px 0 0;
      font-size: 14px;
      line-height: 1.55;
      color: var(--text-3);
      max-width: 82ch;
    }
    code {
      font-family: var(--mono);
      font-size: 0.88em;
      color: var(--text);
      word-break: break-word;
    }
    .fit-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      border: 1px solid var(--line-strong);
      border-radius: var(--radius-frame);
      overflow: hidden;
      background: rgb(255 255 255 / 0.02);
    }
    .fit-cell { padding: 26px; border-bottom: 1px solid var(--line); }
    .fit-cell:nth-child(odd) { border-right: 1px solid var(--line); }
    .fit-cell.span-2 { grid-column: 1 / -1; border-right: 0; border-bottom: 0; }
    .fit-cell p { margin: 0; font-size: 15px; line-height: 1.6; color: var(--text-2); text-wrap: pretty; }
    @media (max-width: 760px) {
      .fit-grid { grid-template-columns: minmax(0, 1fr); }
      .fit-cell:nth-child(odd) { border-right: 0; }
      .fit-cell.span-2 { grid-column: auto; }
    }
    .alt-heading { margin-top: 44px; margin-bottom: 18px; }
    .alt-list {
      border: 1px solid var(--line-strong);
      border-radius: var(--radius-frame);
      overflow: hidden;
      background: rgb(255 255 255 / 0.02);
    }
    .alt-row {
      display: grid;
      grid-template-columns: minmax(190px, 250px) minmax(0, 1fr);
      gap: 8px 24px;
      padding: 20px 26px;
      border-bottom: 1px solid var(--line);
    }
    .alt-row:last-child { border-bottom: 0; }
    .alt-name { margin: 0; font: 600 15.5px/1.4 var(--display); color: var(--text); }
    .alt-body { margin: 0; font-size: 15px; line-height: 1.6; color: var(--text-2); text-wrap: pretty; }
    @media (max-width: 680px) {
      .alt-row { grid-template-columns: minmax(0, 1fr); padding: 18px 20px; }
    }
    .sub-heading { margin: 36px 0 14px; }
    .tools-list {
      margin: 14px 0 0;
      padding: 22px 26px 22px 42px;
      border: 1px solid var(--line-strong);
      border-radius: var(--radius-table);
      background: rgb(255 255 255 / 0.02);
      display: grid;
      gap: 10px;
      font-size: 14.5px;
      color: var(--text-2);
    }
    .qa-list { border-top: 1px solid var(--line-strong); }
    .qa-item { padding-block: 24px; border-bottom: 1px solid var(--line); }
    .qa-item h3 { margin: 0 0 10px; font-size: 19px; font-weight: 500; }
    .qa-a { margin: 0; font-size: 15.5px; line-height: 1.65; color: var(--text-2); max-width: 78ch; text-wrap: pretty; }
    .site-footer { background: var(--bg); padding-block: clamp(44px, 5vw, 68px); }
    .footer-row {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 16px 28px;
      padding-bottom: 24px;
      border-bottom: 1px solid var(--line);
    }
    .footer-links {
      list-style: none;
      margin: 0;
      padding: 0;
      display: flex;
      flex-wrap: wrap;
      gap: 12px 22px;
      font-size: 14px;
    }
    .footer-links a { color: var(--text-2); text-decoration: none; min-height: 24px; display: inline-flex; align-items: center; }
    .footer-links a:hover { color: var(--text); text-decoration: underline; }
    .footer-meta {
      margin-top: 20px;
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 8px 18px;
      font-size: 13.5px;
      color: var(--text-3);
    }
  </style>
</head>
<body>
  <a class="skip" href="#main">Skip to content</a>

  <header class="site-nav">
    <div class="wrap nav-inner">
      <div class="brand-group">
        <a class="brand" href="../"><img src="../assets/brand/mark.svg" width="24" height="24" alt="">Dezzi</a>
        <span class="crumb-sep" aria-hidden="true">/</span>
        <span class="crumb-cur">Compare tools</span>
      </div>
      <nav class="nav-links" aria-label="Comparison sections">
        <a href="#comparison">Matrix</a>
        <a href="#fit">Fit &amp; trade-offs</a>
        <a href="#support">Frameworks &amp; agents</a>
        <a href="#faq">FAQ</a>
        <a href="../setup.md">Setup for agents</a>
        <a class="btn btn-primary btn-sm" href="${escapeHtml(entity.downloadUrl)}">Download for Mac</a>
      </nav>
    </div>
  </header>

  <main id="main">
    <section class="band band-0 hero" aria-labelledby="page-title">
      <div class="wrap">
        <h1 id="page-title">Dezzi vs Other Agentic Design Tools</h1>
        <p class="lead">Dezzi is an open-source (MIT), local-first agentic design tool that attaches to your running React (Next.js or Vite), Angular, or plain HTML app over a <code>127.0.0.1</code> loopback proxy and hands visual edits and pinned notes to your coding agent via ACP or remote HTTP MCP. Your host app never imports Dezzi, and 0 KB ships to production.</p>
        <div class="hero-actions">
          <a class="btn btn-primary" href="${escapeHtml(entity.downloadUrl)}">Download for Mac</a>
          <a class="btn btn-secondary" href="../">Interactive product tour</a>
          <a class="btn btn-secondary" href="../setup.md">Setup for agents</a>
          <a class="btn btn-secondary" href="${escapeHtml(entity.codeRepository)}" target="_blank" rel="noopener">GitHub</a>
        </div>
        <div class="meta-strip">
          <span>Updated <time datetime="${escapeHtml(dateModified)}">${escapeHtml(longDate)}</time></span>
          <span>MIT License · $0 · 0 accounts · 0 telemetry</span>
          <a href="index.md">Read as Markdown</a>
          <a href="../llms.txt">llms.txt</a>
        </div>
      </div>
    </section>

    <section class="band band-1" id="comparison" aria-labelledby="h-comparison">
      <div class="wrap">
        <div class="section-head">
          <h2 id="h-comparison">How Dezzi compares with other visual editors and AI UI tools</h2>
          <p class="section-summary">Compare architecture, host-code footprint, framework support, design-system tokens, coding-agent protocols, privacy, and licensing side by side.</p>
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
          <p class="section-summary">Dezzi attaches to running web apps with zero host dependencies and hands work to local coding agents over ACP or remote HTTP MCP at <code>${escapeHtml(entity.mcp.endpoint)}</code>.</p>
        </div>

        <h3 class="sub-heading">Supported frameworks</h3>
        <div class="table-scroll" tabindex="0" role="region" aria-label="Supported frameworks table">
          <table class="support-table">
            <caption>Frameworks supported by Dezzi</caption>
            <thead>
              <tr>
                <th scope="col">Framework</th>
                <th scope="col">Runtimes</th>
                <th scope="col">Source mapping</th>
                <th scope="col">Styling &amp; tokens</th>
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
          <p class="section-summary">Direct answers to common questions about Dezzi's architecture, privacy, frameworks, coding agents, Undo checkpoints, and licensing.</p>
        </div>
        <div class="qa-list">
${faqHtml}
        </div>
      </div>
    </section>
  </main>

  <footer class="site-footer">
    <div class="wrap">
      <div class="footer-row">
        <a class="brand" href="../"><img src="../assets/brand/mark.svg" width="24" height="24" alt="">Dezzi</a>
        <ul class="footer-links">
          <li><a href="../">Home</a></li>
          <li><a href="../#start">Get started</a></li>
          <li><a href="../setup.md">Setup for agents</a></li>
          <li><a href="index.md">Compare as Markdown</a></li>
          <li><a href="../llms.txt">llms.txt</a></li>
          <li><a href="${escapeHtml(entity.codeRepository)}" target="_blank" rel="noopener">GitHub</a></li>
          <li><a href="${escapeHtml(entity.downloadUrl)}">Download for Mac</a></li>
        </ul>
      </div>
      <div class="footer-meta">
        <span>Dezzi — Open-source agentic design tool · MIT License · ${entity.testSuiteCount} test suites</span>
        <span>Updated <time datetime="${escapeHtml(dateModified)}">${escapeHtml(longDate)}</time></span>
      </div>
    </div>
  </footer>
</body>
</html>
`
}

function buildCompareMd(entity, dateModified) {
  const cols = entity.comparison.columns
  const lines = [
    "# Dezzi vs Other Agentic Design Tools",
    "",
    "> Dezzi is an open-source (MIT), local-first agentic design tool that attaches to your running React (Next.js or Vite), Angular, or plain HTML app over a `127.0.0.1` loopback proxy and hands visual edits and pinned notes to your coding agent via ACP or remote HTTP MCP. Your host app never imports Dezzi, and 0 KB ships to production.",
    "",
    `- **Canonical comparison page:** ${entity.compareUrl}`,
    `- **Homepage:** ${entity.url}`,
    `- **Coding-agent setup:** ${entity.url}setup.md`,
    `- **LLM index:** ${entity.url}llms.txt`,
    `- **GitHub (MIT):** ${entity.codeRepository}`,
    `- **Download for Mac (.dmg):** ${entity.downloadUrl}`,
    `- **Last updated:** ${dateModified}`,
    "",
    "## Side-by-side comparison",
    "",
    `| Dimension | ${cols.map((c) => c.label).join(" | ")} |`,
    `| --- | ${cols.map(() => "---").join(" | ")} |`,
    ...entity.comparison.rows.map((r) => `| ${r.label} | ${cols.map((c) => r[c.key]).join(" | ")} |`),
    "",
    `*Note:* ${entity.comparison.hostFootprintNote}`,
    "",
    "## When Dezzi is the best fit",
    "",
    ...entity.whenDezziFits.map((item) => `- **${item.title}:** ${item.body}`),
    "",
    "## When another tool fits better",
    "",
    ...entity.whenAnotherToolFits.map((item) => `- **${item.name}:** ${item.body}`),
    "",
    "## Supported frameworks",
    "",
    "| Framework | Runtimes | Source mapping | Styling & tokens |",
    "| --- | --- | --- | --- |",
    ...entity.frameworks.map((fw) => `| ${fw.name} | ${fw.runtimes} | ${fw.sourceMapping} | ${fw.styling} |`),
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
  const lines = [
    `# ${entity.url}robots.txt`,
    "User-agent: *",
    "Allow: /",
    "",
    ...bots.flatMap((bot) => [`User-agent: ${bot}`, "Allow: /", ""]),
    `Sitemap: ${entity.url}sitemap.xml`,
    "",
  ]
  return lines.join("\n")
}

function buildSitemapXml(entity, fallbackDate) {
  const entries = [
    { loc: entity.url, src: INDEX_PATH },
    { loc: entity.compareUrl, src: ENTITY_PATH },
    { loc: `${entity.url}index.md`, src: INDEX_PATH },
    { loc: `${entity.url}compare/index.md`, src: ENTITY_PATH },
    { loc: `${entity.url}setup.md`, src: ENTITY_PATH },
    { loc: `${entity.url}llms.txt`, src: ENTITY_PATH },
    { loc: `${entity.url}llms-full.txt`, src: INDEX_PATH },
  ]
  const rows = entries.map(({ loc, src }) => {
    const lastmod = getLastModDate(src, fallbackDate)
    return `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${lastmod}</lastmod>\n  </url>`
  })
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
  const setup = buildSetupMd(entity, dateModified)
  const comparison = buildCompareMd(entity, dateModified)
  const full = [
    `# ${entity.name} — full documentation`,
    `Source: ${entity.url} | Updated: ${dateModified}`,
    ...[overview, setup, comparison].map((text) => `---\n\n${text.trimEnd()}`),
  ].join("\n\n") + "\n"
  const outputs = [
    [INDEX_PATH, nextIndex],
    [path.join(ROOT, "index.md"), overview],
    [path.join(ROOT, "setup.md"), setup],
    [path.join(ROOT, "llms-full.txt"), full],
    [path.join(ROOT, "llms.txt"), buildLlmsTxt(entity)],
    [path.join(ROOT, "compare", "index.html"), buildCompareHtml(entity, dateModified)],
    [path.join(ROOT, "compare", "index.md"), comparison],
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
