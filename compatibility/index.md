# Dezzi Compatibility & Known Limitations

> Checked against `main` `973eb38` on 2026-12-25. Shipped GitHub release: `v0.1.1` (internal manifests report `0.1.0`; `0.1.2` is not shipped).

- **Canonical page:** https://phil8-li.github.io/dezzi-landing-page/compatibility/
- **Setup guide:** https://phil8-li.github.io/dezzi-landing-page/setup/ ([Markdown](https://phil8-li.github.io/dezzi-landing-page/setup.md))
- **Live edit demo:** https://phil8-li.github.io/dezzi-landing-page/demo/
- **Last updated:** 2026-12-25

## Framework support

| Framework | Status | Runtime | Limit to state |
| --- | --- | --- | --- |
| React + Next.js | Supported | App Router and Pages Router; no next.config changes required | Source match can be ranked rather than certain; every visual edit goes to your coding agent (Tailwind briefs also name the class to change). |
| React + Vite | Supported | Local Vite dev server running React | Vite support means Vite with React only. |
| Angular | Supported | Angular CLI / @angular/core apps detected from package.json | Angular edits go to your coding agent. If two template elements match equally, Dezzi names only the component file. |
| Plain HTML | Supported | Any local static HTTP server (python3 -m http.server, npx serve); no package.json required | Start your own static server; plain HTML has no framework component names. |
| Vue, Svelte, Solid, Astro | Not supported | Not supported | Not supported. A project with a root index.html opens as plain HTML by fallback; without one it falls back to React. |

## Coding agents & MCP clients

| Coding agent | Local ACP runs | Remote HTTP MCP | Agent Plugin | MCP App panel |
| --- | --- | --- | --- | --- |
| Claude Code | Yes — install adapter first: npm install -g @agentclientprotocol/claude-agent-acp | `claude mcp add --transport http dezzi http://127.0.0.1:5747/mcp` | `claude plugin install dezzi --marketplace phil8-li/dezzi (Untested)` | No (uses wait_for_change loop) |
| Cursor | Yes (agent acp) | `.cursor/mcp.json with http://127.0.0.1:5747/mcp` | `cp -R ~/dezzi/plugin ~/.cursor/plugins/local/dezzi (Untested)` | Host supports MCP Apps (Dezzi panel untested) |
| Codex | Yes — install adapter first: npm install -g @agentclientprotocol/codex-acp | `Remote HTTP MCP at http://127.0.0.1:5747/mcp` | `codex plugin marketplace add phil8-li/dezzi (Untested)` | No (uses wait_for_change loop) |
| Gemini CLI | Yes (gemini --acp) | `Remote HTTP MCP at http://127.0.0.1:5747/mcp` | `Connect via remote HTTP MCP + plugin/skills/dezzi/SKILL.md` | No (uses wait_for_change loop) |
| Antigravity | Yes (agy acp) | `~/.gemini/config/mcp_config.json with http://127.0.0.1:5747/mcp` | `agy plugin install ~/dezzi/plugin (Untested)` | Yes (verified in Antigravity 2.35.1) |
| VS Code (GitHub Copilot) | No (connect via HTTP MCP) | `.vscode/mcp.json (type: http, url: http://127.0.0.1:5747/mcp)` | `Uses remote HTTP MCP + plugin/skills/dezzi/SKILL.md` | Host supports MCP Apps (Dezzi panel untested) |
| OpenCode & any HTTP MCP client | No (connect via HTTP MCP) | `Remote HTTP MCP at http://127.0.0.1:5747/mcp` | `Uses remote HTTP MCP + plugin/skills/dezzi/SKILL.md` | Depends on host SEP-1865 support |

## Platforms & packaging

| Platform / Package | Status | Details |
| --- | --- | --- |
| macOS (git clone + CLI / Dock app) | Supported (verified locally 2026-12-25) | Run npx dezzi or node desktop/mac/install.mjs from a git clone. Avoids macOS unsigned-download quarantine prompts; needs Node.js 20.9+. GitHub Actions CI is configured for macOS and Ubuntu in the repo but currently disabled on phil8-li/dezzi (last main CI run 2026-10-23); verified by full local macOS test run on 2026-12-25 (153 passed, 4 skipped, 0 failed across 157 suites run). |
| macOS (.dmg / .zip download, v0.1.1) | Supported — unsigned & unnotarized | Not signed or notarized in v0.1.1. macOS asks you to confirm once (or run Install Dezzi.command with bash). Needs Node.js 20.9+, runs npm ci, and fetches Electron (~105 MB). |
| Linux (Ubuntu) | Supported (CI configured, currently disabled) | Run npx dezzi inside a git clone with Node.js 20.9+. Browser editor only (no packaged desktop installer). GitHub Actions CI is configured for Ubuntu and macOS in the repo but currently disabled on phil8-li/dezzi (last main CI run 2026-10-23); last full local test run was on macOS on 2026-12-25. |
| Windows | Expected to run — untested | Expected to run from a git clone with Node.js 20.9+, but not covered by our local tests or CI (GitHub Actions CI is configured for Ubuntu and macOS only and is currently disabled). |

## Known limitations

- **Not published on npm:** Dezzi has "private": true in package.json. Always clone the repository, run npm install inside the checkout, and run npx dezzi from inside that clone. Running npx dezzi outside a clone fails.
- **Every visual edit goes to your coding agent (React, Tailwind, Angular):** Dezzi does not write Tailwind classes or JSX/Angular template edits directly to source files. Every visual edit becomes a structured note for your coding agent; on Tailwind projects, the brief also names the class to change. Dezzi itself writes files only for one-click DS lint fixes, saved control defaults, and Undo.
- **One waiting MCP agent per Dezzi:** Sent changes are not claimed when read. Two agents waiting on wait_for_change at the same time both receive the same change (verified by test/mcp-handoff-cases.mjs).
- **Source matching can be ranked or absent:** Dezzi gives exact source file and line locations when it can match the element cleanly. When uncertain, the brief lists up to three ranked Probable source candidates (or none). On Angular, if two template elements match equally, Dezzi names only the component file.
- **Canvas board shows up to 16 routes:** Canvas view renders at most 16 pages on one board. Dynamic routes appear when a link in the app points to a concrete page URL.
- **Undo requires git and uses a two-step conflict flow:** Checkpointed Undo for local ACP runs requires a git repository. If any file was edited after the run ended, clicking Undo changes nothing first, names the conflicting file, and offers Undo the rest as a second step.
- **Local state folder in your project:** Your app never imports Dezzi and 0 KB ships to production, and package.json stays untouched when run from a separate git clone. Dezzi writes local development state (briefs, options, endpoint.json) to .local/dezzi/ in the host project; add .local/dezzi/ to .gitignore.
- **Network boundaries (updates and your agent):** Dezzi binds strictly to 127.0.0.1 and collects zero telemetry, accounts, or API keys. Two external connections still happen: Dezzi checks GitHub for updates on main (disable with DEZZI_NO_UPDATE_CHECK=1; applying an update requires your click), and your coding agent connects to its own model service under your sign-in.
- **Mac download signing & version drift:** The public v0.1.1 Mac download is not signed or notarized and fetches Electron (~105 MB) using Node.js 20.9+. Files inside v0.1.1 report version 0.1.0, updates follow main rather than tags, and 0.1.2 is an unshipped draft.
- **Agent plugins are currently untested:** Install steps in docs/agent-plugin.md for Claude Code, Codex, Cursor, and Antigravity are marked Untested. Use manual remote HTTP MCP configuration as the primary setup path.
