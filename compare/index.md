# Dezzi vs Other Agentic Design Tools

> Dezzi is an open-source (MIT), local-first agentic design tool that attaches to your running React (Next.js or Vite with React), Angular, or plain HTML app over a `127.0.0.1` loopback proxy and hands visual edits and pinned notes to your coding agent via remote HTTP MCP or ACP. Your host app never imports Dezzi, and 0 KB ships to production.

- **Canonical comparison page:** https://phil8-li.github.io/dezzi-landing-page/compare/
- **Homepage:** https://phil8-li.github.io/dezzi-landing-page/
- **Setup guide:** https://phil8-li.github.io/dezzi-landing-page/setup/ ([Markdown](https://phil8-li.github.io/dezzi-landing-page/setup.md))
- **Compatibility & limits:** https://phil8-li.github.io/dezzi-landing-page/compatibility/
- **Live edit demo:** https://phil8-li.github.io/dezzi-landing-page/demo/
- **LLM index:** https://phil8-li.github.io/dezzi-landing-page/llms.txt
- **GitHub (MIT):** https://github.com/phil8-li/dezzi
- **Sources checked:** 2026-12-25 (updated 2026-12-25)

## Side-by-side comparison

| Dimension | Dezzi | Onlook (v2.0) | Stagewise | Lovable | v0 (Design Mode) | Figma + Dev Mode / MCP | Builder.io Code | Browser DevTools |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Primary category | Local visual editor + note layer for coding agents | Local-first visual canvas for code | Open-source agentic desktop IDE with browser | Cloud prompt-to-app builder with Visual Edits | Cloud AI UI platform with Design Mode | Cloud vector design tool + official MCP server | Cloud visual IDE & PR platform for teams | Built-in browser DOM & CSS inspector |
| Runtime model | Local loopback proxy (127.0.0.1) + Mac app (unsigned v0.1.1) & CLI from git clone | Local Electron desktop app + Git worktrees | Local desktop IDE + integrated Chromium browser | Cloud browser workspace & managed hosting | Cloud browser sandbox & Vercel preview runtime | Cloud design file + remote MCP (mcp.figma.com/mcp) | Cloud sandbox + Git sync (+ local workspaces) | Local browser inspection (ephemeral edits) |
| Host app footprint | 0 KB in prod / zero host imports (package.json untouched from clone; local state in .local/dezzi/) | Zero runtime SDK (local Git worktree) | Zero host imports | Cloud-hosted React/Tailwind project | Cloud-hosted project (GitHub sync) | Separate design file (not live app DOM) | Connects to Git repo + design-system index | 0 KB (changes lost on reload) |
| Supported frameworks | React (Next.js, Vite with React), Angular, plain HTML (Vue/Svelte/Solid/Astro not supported) | Web frameworks your local dev server runs | Framework-agnostic web apps | React + Tailwind CSS | React, Next.js, Tailwind CSS, shadcn/ui, HTML | Design files (not tied to a running dev server) | React, Next.js, Vue, Svelte, Angular | Any rendered web page |
| Design tokens & lint | Project token pickers, box-model snapping, icon sets, built-in DS lint | Responsive frames & design-system-aware prompting | Prompt-driven inspection & console/debugger access | Direct Tailwind tweaks; design systems on Pro+ | Tailwind & shadcn/ui visual side panel | Native Figma Variables & Code Connect | Indexed design systems; DS Intelligence on Enterprise | Raw computed CSS custom properties only |
| Coding agents & MCP | Remote HTTP MCP (11 tools, one waiting agent) + ACP local runs (adapters for Claude Code & Codex) + MCP App | Connects to Claude Code or ChatGPT/Codex + MCP connectors | Built-in multi-agent BYOK, supported coding subscriptions, or local Ollama & vLLM | Built-in Lovable cloud agent + MCP connectors | Built-in v0 models (Mini / Pro / Max) | Official Figma MCP bridges design files to agents | Built-in AI + Builder MCP (Claude Code, Cursor, Codex) + Slack/Jira | None built in (separate Chrome DevTools MCP is read/inspect only) |
| Privacy, accounts & telemetry | Loopback-only (127.0.0.1); 0 accounts, 0 API keys, 0 telemetry (checks GitHub for updates unless disabled; agent uses its own model) | Local app; official binaries enable usage telemetry by default | Local IDE; uses BYOK API keys, supported subscriptions, or local model | Cloud account required | Cloud account required | Cloud account required | Cloud account required; AI training on by default on Free & Pro | Local in browser |
| License & pricing | MIT open source; $0 | Apache-2.0 source (bundled icons/brand assets proprietary); free app | AGPL-3.0; free BYOK/local, paid hosted/enterprise | Proprietary SaaS; Free tier, Pro $25/mo, Business $50/mo | Proprietary SaaS; Free tier, paid Plus plan (see v0.app/pricing), Business $100/user/mo | Proprietary SaaS; paid Dev/Full seats for heavy MCP usage | Proprietary SaaS; Free (60 credits/mo), Pro $24/user/mo, Team $40/user/mo (check billing cycle) | Built into browser; $0 |

*Note:* In-app React annotation libraries such as Agentation (npm install agentation -D, React 18+ only, PolyForm Shield) and framework middleware agents such as Frontman (Next.js, Astro, and Vite middleware; Apache-2.0 / AGPL-3.0) require adding packages or middleware inside your host app. Dezzi avoids host-app dependencies by attaching as an external loopback proxy; local dev state lives in .local/dezzi/.

### Competitor sources (checked 2026-12-25)

- [Onlook](https://github.com/onlook-dev/onlook) — README, license, and default telemetry docs checked 2026-12-25
- [Stagewise](https://github.com/stagewise-io/stagewise) — AGPL-3.0 license, BYOK, coding subscriptions, and local model docs checked 2026-12-25
- [Lovable](https://lovable.dev/pricing) — Free, Pro $25/mo, Business $50/mo checked 2026-12-25
- [v0 by Vercel](https://v0.app/pricing) — Business $100/user/mo verified; check v0.app/pricing for current Plus rate (2026-12-25)
- [Figma MCP](https://www.figma.com/developers) — Dev Mode and official Figma MCP overview checked 2026-12-25
- [Builder.io](https://www.builder.io/pricing) — Free 60 credits, Pro $24, Team $40 checked 2026-12-25 (confirm monthly vs annual billing)

## When Dezzi is the best fit

- **You already have a running React, Angular, or HTML app:** Polish vibe-coded prototypes or existing production codebases visually like Figma instead of describing pixel, spacing, and color tweaks in chat.
- **No host imports and no production code:** Dezzi proxies your dev server on 127.0.0.1. Your app never imports Dezzi, 0 KB ships to production, and package.json stays untouched when run from a git clone. Local dev state goes in .local/dezzi/.
- **Your coding agent writes every visual edit:** Connect any remote HTTP MCP client at http://127.0.0.1:5747/mcp (one waiting agent at a time) or launch Claude Code, Cursor, Codex, Gemini CLI, or Antigravity via ACP under your own sign-in. Dezzi itself writes files only for one-click lint fixes, saved control defaults, and checkpointed Undo.
- **Local-first privacy and permissive MIT licensing:** No cloud repo sync, no third-party accounts, no stored API keys, and zero telemetry under the MIT License. Dezzi checks GitHub for updates (disable with DEZZI_NO_UPDATE_CHECK=1), and your coding agent uses its own model service.
- **Design-system fidelity and visual precision:** Use nested four-side box-model spacing with live token snapping, page rulers and snapping guides, Option-hover gap measurement, built-in design-system linting, multi-route Canvas view (up to 16 pages), and pinned notes plus freehand drawing.

## When another tool fits better

- **Lovable or v0 by Vercel:** Choose Lovable or v0 when you are starting from zero with no codebase yet and want a managed cloud sandbox, backend wiring, and one-click hosted deployment.
- **Builder.io Code (formerly Fusion):** Choose Builder.io Code when non-technical PMs or marketers need cloud-hosted previews, SSO/RBAC, Slack/Jira bots, and PR approval workflows without running a local dev server.
- **Figma + Dev Mode / MCP:** Choose Figma for early-stage multiplayer vector exploration, brand systems, and wireframing before code exists, or when Figma files remain your design organization's source of truth.
- **Onlook (v2.0):** Dezzi runs cross-platform in a browser from a git clone via npx dezzi (GitHub Actions CI is configured for Ubuntu and macOS but currently disabled on phil8-li/dezzi, last main CI run 2026-10-23; last full local macOS test run 2026-12-25; Windows is untested), while its Mac Electron installer (.dmg, unsigned in v0.1.1) is macOS-first. Choose Onlook if a packaged Windows desktop installer or Git-worktree responsive frame isolation is required today.
- **Stagewise:** Choose Stagewise if you want an all-in-one agentic desktop IDE with integrated Chromium, debugger context, and BYOK, coding-subscription, or local Ollama/vLLM model orchestration instead of attaching to your existing coding agent.
- **Browser DevTools:** Keep Browser DevTools open alongside Dezzi for network waterfalls, memory profiling, JavaScript breakpoints, and console debugging. Dezzi focuses on visual design editing, tokens, annotations, and coding-agent handoff.
- **Native mobile & Vue/Svelte/Solid/Astro:** Dezzi supports React (Next.js, Vite with React), Angular, and plain HTML served over HTTP. Vue, Svelte, Solid, and Astro are not supported; for iOS SwiftUI or Android Compose use native IDE previews.

## Supported frameworks (checked against `main` `973eb38` on 2026-12-25)

| Framework | Status | Runtimes | Limit |
| --- | --- | --- | --- |
| React + Next.js | Supported | App Router and Pages Router; no next.config changes required | Source match can be ranked rather than certain; every visual edit goes to your coding agent (Tailwind briefs also name the class to change). |
| React + Vite | Supported | Local Vite dev server running React | Vite support means Vite with React only. |
| Angular | Supported | Angular CLI / @angular/core apps detected from package.json | Angular edits go to your coding agent. If two template elements match equally, Dezzi names only the component file. |
| Plain HTML | Supported | Any local static HTTP server (python3 -m http.server, npx serve); no package.json required | Start your own static server; plain HTML has no framework component names. |
| Vue, Svelte, Solid, Astro | Not supported | Not supported | Not supported. A project with a root index.html opens as plain HTML by fallback; without one it falls back to React. |

## Supported coding agents & MCP clients

| Coding agent | Local ACP runs | Remote HTTP MCP | Agent Plugin | MCP App side panel |
| --- | --- | --- | --- | --- |
| Claude Code | Yes — install adapter first: npm install -g @agentclientprotocol/claude-agent-acp | `claude mcp add --transport http dezzi http://127.0.0.1:5747/mcp` | `claude plugin install dezzi --marketplace phil8-li/dezzi (Untested)` | No (uses wait_for_change loop) |
| Cursor | Yes (agent acp) | `.cursor/mcp.json with http://127.0.0.1:5747/mcp` | `cp -R ~/dezzi/plugin ~/.cursor/plugins/local/dezzi (Untested)` | Host supports MCP Apps (Dezzi panel untested) |
| Codex | Yes — install adapter first: npm install -g @agentclientprotocol/codex-acp | `Remote HTTP MCP at http://127.0.0.1:5747/mcp` | `codex plugin marketplace add phil8-li/dezzi (Untested)` | No (uses wait_for_change loop) |
| Gemini CLI | Yes (gemini --acp) | `Remote HTTP MCP at http://127.0.0.1:5747/mcp` | `Connect via remote HTTP MCP + plugin/skills/dezzi/SKILL.md` | No (uses wait_for_change loop) |
| Antigravity | Yes (agy acp) | `~/.gemini/config/mcp_config.json with http://127.0.0.1:5747/mcp` | `agy plugin install ~/dezzi/plugin (Untested)` | Yes (verified in Antigravity 2.35.1) |
| VS Code (GitHub Copilot) | No (connect via HTTP MCP) | `.vscode/mcp.json (type: http, url: http://127.0.0.1:5747/mcp)` | `Uses remote HTTP MCP + plugin/skills/dezzi/SKILL.md` | Host supports MCP Apps (Dezzi panel untested) |
| OpenCode & any HTTP MCP client | No (connect via HTTP MCP) | `Remote HTTP MCP at http://127.0.0.1:5747/mcp` | `Uses remote HTTP MCP + plugin/skills/dezzi/SKILL.md` | Depends on host SEP-1865 support |

### 11 MCP tools at `http://127.0.0.1:5747/mcp`

- `wait_for_change` — Long-poll until the designer presses Send to agent; returns pending changes with markdown brief, source files, and project root.
- `list_changes` — List sent changes without blocking, filtered by status (pending, taken, resolved, rejected, all).
- `get_change` — Return one full change record by id, including full brief, status, resolution, and summary.
- `resolve_change` — Mark a change applied, rejected, or forwarded with a designer-facing summary.
- `update_change` — Report live activity and changed files on the editor's Working row while editing.
- `list_unsent` — Read unsent notes and edits currently on Dezzi's Actions tab without sending or mutating them.
- `select_element` — Select an element by CSS selector (optionally navigating to a page first) in any open editor.
- `propose_options` — Display 2 to 3 live CSS style variants beside an element so the designer previews on hover and picks one.
- `apps` — Manage Dezzi's apps by action: list, archive, restore, rename (Mac app), and commands.
- `open_dezzi` — Open Dezzi as an MCP App panel beside chat (or return the browser URL in non-MCP-App clients).
- `get_selection` — Return the element currently selected in Dezzi, including component, source file, and page.

## Frequently asked questions

### What is Dezzi?

Dezzi is an MIT-licensed, local-first agentic design tool and Figma-like visual editor that attaches to your running React (Next.js or Vite with React), Angular, or plain HTML app over a 127.0.0.1 loopback proxy and sends your visual edits and pinned notes to your coding agent via remote HTTP MCP or local ACP runs.

### What is an agentic design tool?

An agentic design tool lets you edit a live running web application visually—adjusting layout, spacing, typography, color, design tokens, or pinned annotations—while a coding agent writes the resulting changes directly into your repository's source code.

### How do I install Dezzi and edit a running React or Next.js app?

Dezzi is not published on npm. Clone https://github.com/phil8-li/dezzi, run cd dezzi && npm install, and run npx dezzi inside that git clone (Node.js 20.9+ required). Pick your running app from the start screen (or run npx dezzi --dev --open 3000 inside the clone), edit elements visually, and press Send so your coding agent applies each change in source.

### Does Dezzi add code or dependencies to my project or production build?

No. Your host app never imports Dezzi and 0 KB of editor code ships in your production build. When run from a separate git clone, package.json stays untouched (adding dezzi as an optional devDependency does edit package.json). Dezzi writes local development state to .local/dezzi/ in your project; add .local/dezzi/ to .gitignore.

### Does Dezzi send my code to the cloud or require an account or API key?

Dezzi binds only to 127.0.0.1, requires no account or subscription, stores zero API keys, calls no model itself, and collects zero telemetry. Dezzi checks GitHub for updates on main (disable with DEZZI_NO_UPDATE_CHECK=1), and your coding agent connects to its own model service under your existing sign-in.

### Which coding agents and MCP clients work with Dezzi?

Any remote HTTP MCP client connects at http://127.0.0.1:5747/mcp (11 tools; never stdio; use one waiting agent per Dezzi). Dezzi also launches Cursor, Gemini CLI, Antigravity, Claude Code (install adapter: npm install -g @agentclientprotocol/claude-agent-acp), and Codex (install adapter: npm install -g @agentclientprotocol/codex-acp) directly via ACP. Optional Agent Plugins are currently marked untested.

### What is the difference between remote HTTP MCP, ACP local runs, and the MCP App panel?

Remote HTTP MCP exposes 11 tools at http://127.0.0.1:5747/mcp so your active agent session polls and resolves changes (connect one waiting agent at a time). In ACP local runs, Dezzi launches your installed coding agent in your project folder with streamed progress and checkpointed Undo. In SEP-1865 MCP App hosts (verified in Antigravity 2.35.1), open_dezzi embeds Dezzi beside your chat.

### Does Dezzi work with or without Tailwind CSS and my design system tokens?

Yes. Every visual edit goes to your coding agent regardless of CSS stack—Dezzi does not write Tailwind classes directly to source files. On Tailwind projects, the brief also names the Tailwind class to change. Dezzi reads Tailwind v3/v4 tokens, CSS custom properties, shadcn/ui tokens, icon sets, DESIGN.md, and custom manifests.

### Which frameworks are supported, and does Dezzi support Vue or Svelte?

Dezzi supports React (Next.js App and Pages Router, and Vite with React), Angular (component names from Angular dev mode; equal template matches name only the component file), and plain HTML on your own static server. Vue, Svelte, Solid, and Astro are not supported.

### Can I undo changes my coding agent makes from Dezzi?

Yes, on local ACP runs inside a git repository. Dezzi records a git checkpoint before the agent writes so clicking Undo restores files modified during that run and deletes files it created. If any file was edited after the run ended, Undo changes nothing on the first click, names that file, and offers Undo the rest as a second step.

### How does Dezzi compare to Onlook, Stagewise, Lovable, v0, Builder.io Code, and Figma?

Dezzi focuses on zero-import local visual editing for existing React, Angular, and HTML codebases under MIT with open HTTP MCP and ACP handoff. Unlike Lovable, v0, and Builder.io Code, it requires no cloud sandbox or subscription; unlike Figma, it edits live running DOM; unlike Stagewise, it keeps your existing IDE and coding agent; and unlike Onlook, it includes a full box-model token and DS-lint inspector, an open HTTP MCP server + MCP App panel, pure MIT licensing without proprietary bundled assets, and zero default telemetry.

### Is Dezzi free and open source, and is the Mac download signed or notarized?

Yes, Dezzi is free and MIT open source. The CLI runs from a git clone with Node.js 20.9+ (GitHub Actions CI is configured for Ubuntu and macOS but currently disabled on phil8-li/dezzi, last main CI run 2026-10-23; last full local macOS test run 2026-12-25; Windows is expected to run but untested). The shipped v0.1.1 Mac download (Dezzi-for-Mac.dmg) is not signed or notarized, needs Node.js 20.9+, and fetches Electron (~105 MB); macOS asks you to confirm it once, or you can run the installer with bash or install from a git clone.
