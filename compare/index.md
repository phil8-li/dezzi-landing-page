# Dezzi vs Other Agentic Design Tools

> Dezzi is an open-source (MIT), local-first agentic design tool that attaches to your running React (Next.js or Vite), Angular, or plain HTML app over a `127.0.0.1` loopback proxy and hands visual edits and pinned notes to your coding agent via ACP or remote HTTP MCP. Your host app never imports Dezzi, and 0 KB ships to production.

- **Canonical comparison page:** https://phil8-li.github.io/dezzi-landing-page/compare/
- **Homepage:** https://phil8-li.github.io/dezzi-landing-page/
- **Coding-agent setup:** https://phil8-li.github.io/dezzi-landing-page/setup.md
- **LLM index:** https://phil8-li.github.io/dezzi-landing-page/llms.txt
- **GitHub (MIT):** https://github.com/phil8-li/dezzi
- **Download for Mac (.dmg):** https://github.com/phil8-li/dezzi/releases/latest/download/Dezzi-for-Mac.dmg
- **Last updated:** 2026-12-15

## Side-by-side comparison

| Dimension | Dezzi | Onlook (v2.0) | Stagewise | Lovable | v0 (Design Mode) | Figma + Dev Mode / MCP | Builder.io Code | Browser DevTools |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Primary category | Local visual editor + note layer for coding agents | Local-first visual canvas for code | Open-source agentic desktop IDE with browser | Cloud prompt-to-app builder with Visual Edits | Cloud AI UI platform with Design Mode | Cloud vector design tool + official MCP server | Cloud visual IDE & PR platform for teams | Built-in browser DOM & CSS inspector |
| Runtime model | 100% local loopback proxy (127.0.0.1) + Mac app & CLI | Local Electron desktop app + Git worktrees | Local desktop IDE + integrated Chromium browser | Cloud browser workspace & managed hosting | Cloud browser sandbox & Vercel preview runtime | Cloud design file + remote MCP (mcp.figma.com/mcp) | Cloud sandbox + Git sync (+ local workspaces) | Local browser inspection (ephemeral edits) |
| Host app footprint | 0 KB / zero imports (package.json untouched) | Zero runtime SDK (local Git worktree) | Zero host imports | Cloud-hosted React/Tailwind project | Cloud-hosted project (GitHub sync) | Separate design file (not live app DOM) | Connects to Git repo + design-system index | 0 KB (changes lost on reload) |
| Supported frameworks | React (Next.js, Vite), Angular, plain HTML | Web frameworks your local dev server runs | Framework-agnostic web apps | React + Tailwind CSS | React, Next.js, Tailwind CSS, shadcn/ui, HTML | Design files (not tied to a running dev server) | React, Next.js, Vue, Svelte, Angular | Any rendered web page |
| Design tokens & lint | Project token pickers, box-model snapping, icon sets, built-in DS lint | Responsive frames & design-system-aware prompting | Prompt-driven inspection & console/debugger access | Direct Tailwind tweaks; design systems on Pro+ | Tailwind & shadcn/ui visual side panel | Native Figma Variables & Code Connect | Indexed design systems; DS Intelligence on Enterprise | Raw computed CSS custom properties only |
| Coding agents & MCP | ACP local runs (Claude Code, Cursor, Codex, Gemini CLI, Antigravity) + Remote HTTP MCP (11 tools) + MCP App | Connects to Claude Code or ChatGPT/Codex + MCP connectors | Built-in multi-agent BYOK / local Ollama & vLLM orchestrator | Built-in Lovable cloud agent + MCP connectors | Built-in v0 models (Mini / Pro / Max) | Official Figma MCP bridges design files to agents | Built-in AI + Builder MCP (Claude Code, Cursor, Codex) + Slack/Jira | None built in (separate Chrome DevTools MCP is read/inspect only) |
| Privacy, accounts & telemetry | 100% local (127.0.0.1); 0 accounts, 0 API keys, 0 telemetry | Local app; official binaries enable usage telemetry by default | Local IDE; requires BYOK API keys or local model | Cloud account required | Cloud account required | Cloud account required | Cloud account required; AI training on by default on Free & Pro | 100% local |
| License & pricing | MIT open source; $0 | Apache-2.0 source (bundled icons/brand assets proprietary); free app | AGPL-3.0; free BYOK/local, paid hosted/enterprise | Proprietary SaaS; Free tier, Pro $25/mo, Business $50/mo | Proprietary SaaS; Free tier, Plus $30/user/mo, Business $100/user/mo | Proprietary SaaS; paid Dev/Full seats for heavy MCP usage | Proprietary SaaS; Free (60 credits/mo), Pro $24/user/mo, Team $40/user/mo | Built into browser; $0 |

*Note:* In-app React annotation libraries such as Agentation (npm install agentation -D, React 18+ only, PolyForm Shield) and framework middleware agents such as Frontman (Next.js, Astro, and Vite middleware; Apache-2.0 / AGPL-3.0) require adding packages or middleware inside your host app. Dezzi avoids any host-app dependency by attaching as an external loopback proxy.

## When Dezzi is the best fit

- **You already have a running React, Angular, or HTML app:** Polish vibe-coded prototypes or existing production codebases visually like Figma instead of describing pixel, spacing, and color tweaks in chat.
- **Zero footprint in your repository is non-negotiable:** Dezzi proxies your dev server on 127.0.0.1. Your app never imports Dezzi, package.json stays untouched, and 0 KB ships to production.
- **You want your existing coding agent to stay the single code writer:** Launch Claude Code, Cursor, Codex, Gemini CLI, or Antigravity via ACP under your own sign-in, or connect any remote HTTP MCP client at http://127.0.0.1:5747/mcp with checkpointed one-click Undo.
- **100% local privacy and permissive MIT licensing matter:** No cloud repo sync, no third-party accounts, no stored API keys, and zero telemetry—released under pure MIT open source.
- **Design-system fidelity and visual precision are essential:** Use nested four-side box-model spacing with live token snapping, page rulers and snapping guides, Option-hover gap measurement, built-in design-system linting, multi-route Canvas view, and pinned notes plus freehand drawing.

## When another tool fits better

- **Lovable or v0 by Vercel:** Choose Lovable or v0 when you are starting from zero with no codebase yet and want a managed cloud sandbox, backend wiring, and one-click hosted deployment.
- **Builder.io Code (formerly Fusion):** Choose Builder.io Code when non-technical PMs or marketers need cloud-hosted previews, SSO/RBAC, Slack/Jira bots, and PR approval workflows without running a local dev server.
- **Figma + Dev Mode / MCP:** Choose Figma for early-stage multiplayer vector exploration, brand systems, and wireframing before code exists, or when Figma files remain your design organization's source of truth.
- **Onlook (v2.0):** Dezzi runs cross-platform in any browser via npx dezzi (macOS, Linux, Windows), while its packaged Electron desktop installer (.dmg) is currently macOS-first. Choose Onlook if a packaged Windows desktop installer or Git-worktree responsive frame isolation is required today.
- **Stagewise:** Choose Stagewise if you want a full standalone agentic IDE with integrated Chromium, debugger context, and BYOK or local Ollama/vLLM model orchestration instead of attaching to your existing coding agent.
- **Browser DevTools:** Keep Browser DevTools open alongside Dezzi for network waterfalls, memory profiling, JavaScript breakpoints, and console debugging. Dezzi focuses on visual design editing, tokens, annotations, and coding-agent handoff.
- **Native mobile & Vue/Svelte/Astro internals:** Dezzi targets web DOM apps in React (Next.js, Vite), Angular, and plain HTML served over HTTP. For iOS SwiftUI or Android Compose use native IDE previews; for Vue, Svelte, or Astro dev-server internals evaluate Frontman, Onlook, or Builder.io Code.

## Supported frameworks

| Framework | Runtimes | Source mapping | Styling & tokens |
| --- | --- | --- | --- |
| React (Next.js) | App Router and Pages Router; no next.config changes required | Component owner chain, classes, and text matched against JSX source files | Tailwind CSS v3/v4, CSS custom properties, shadcn/ui, custom manifests |
| React (Vite) | Any local Vite dev server | Component owner chain, classes, and text matched against JSX/TSX source files | Tailwind CSS v3/v4, CSS custom properties, shadcn/ui, custom manifests |
| Angular | Angular CLI / @angular/core apps detected from package.json | Angular component and template resolution | CSS custom properties, Tailwind CSS, design-system manifests |
| Plain HTML | Any static HTTP server (such as python3 -m http.server or npx serve); no package.json required | Matches rendered page to HTML files on disk | CSS custom properties, CDN Tailwind CSS, inline/linked stylesheets |

## Supported coding agents & MCP clients

| Coding agent | Local ACP runs | Remote HTTP MCP | Agent Plugin | MCP App side panel |
| --- | --- | --- | --- | --- |
| Claude Code | Yes (claude-agent-acp) | `Remote HTTP MCP (claude mcp add --transport http dezzi http://127.0.0.1:5747/mcp)` | `claude plugin install dezzi --marketplace phil8-li/dezzi` | No (uses wait_for_change loop) |
| Cursor | Yes (agent acp) | `Remote HTTP MCP (.cursor/mcp.json)` | `cp -R ~/dezzi/plugin ~/.cursor/plugins/local/dezzi` | Host supports MCP Apps (Dezzi panel untested) |
| Codex | Yes (codex-acp) | `Remote HTTP MCP` | `codex plugin marketplace add phil8-li/dezzi` | No (uses wait_for_change loop) |
| Gemini CLI | Yes (gemini --acp) | `Remote HTTP MCP at http://127.0.0.1:5747/mcp` | `Connect via remote HTTP MCP + plugin/skills/dezzi/SKILL.md` | No (uses wait_for_change loop) |
| Antigravity | Yes (agy acp) | `Remote HTTP MCP (~/.gemini/config/mcp_config.json)` | `agy plugin install ~/dezzi/plugin` | Yes (verified in Antigravity 2.35.1) |
| VS Code (GitHub Copilot) | No (connect via MCP) | `Remote HTTP MCP (.vscode/mcp.json)` | `Uses remote HTTP MCP + plugin/skills/dezzi/SKILL.md` | Host supports MCP Apps (Dezzi panel untested) |
| OpenCode & any MCP client | No (connect via MCP) | `Remote HTTP MCP at http://127.0.0.1:5747/mcp` | `Uses remote HTTP MCP + plugin/skills/dezzi/SKILL.md` | Depends on host SEP-1865 support |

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

Dezzi is an MIT-licensed, local-first agentic design tool and Figma-like visual editor that attaches to your running React (Next.js or Vite), Angular, or plain HTML app over a 127.0.0.1 loopback proxy and sends your visual edits and pinned notes to your coding agent via ACP or remote HTTP MCP.

### What is an agentic design tool?

An agentic design tool lets you edit a live running web application visually—adjusting layout, spacing, typography, color, design tokens, or pinned annotations—while a coding agent writes the resulting changes directly into your repository's source code.

### How do I visually edit a vibe-coded React or Next.js app with Claude Code, Cursor, or Codex?

Start your app's dev server as usual, launch Dezzi via the Mac app or npx dezzi, and pick your running app from the start screen (or run npx dezzi --dev --open 3000). Edit elements visually or pin notes on the live page, then click Send to agent so Claude Code, Cursor, Codex, Gemini CLI, or Antigravity applies every change in source.

### Does Dezzi add code or dependencies to my project or production build?

No. Your host app never imports Dezzi, package.json stays untouched, and 0 KB of editor code ships in your production build because Dezzi injects its editor strictly through a local development proxy on 127.0.0.1.

### Does Dezzi send my code to the cloud or require an account or API key?

No. Dezzi binds only to 127.0.0.1, requires no account or subscription, stores zero API keys, calls no model itself, and collects zero telemetry. Your local coding agent runs under your existing sign-in, and the optional GitHub update check can be disabled with DEZZI_NO_UPDATE_CHECK=1.

### Which coding agents and MCP clients work with Dezzi?

Dezzi launches Claude Code, Cursor, Codex, Gemini CLI, and Antigravity directly via ACP, and connects to any remote HTTP MCP client—including VS Code (GitHub Copilot) and OpenCode—at http://127.0.0.1:5747/mcp with 11 MCP tools and an Agent Plugins v1.0.0 package.

### What is the difference between ACP local runs, remote HTTP MCP, and the MCP App panel?

In ACP local runs, Dezzi launches your installed coding agent directly in your project folder with streamed progress and one-click Undo. Remote HTTP MCP exposes 11 tools at http://127.0.0.1:5747/mcp so your active agent session polls and resolves changes. In SEP-1865 MCP App hosts (verified in Antigravity), open_dezzi embeds the live Dezzi editor in a side panel beside your chat.

### Can I use Dezzi with my own design system tokens, Tailwind CSS, and component library?

Yes. Dezzi reads Tailwind CSS v3 and v4 tokens, CSS custom properties, shadcn/ui semantic tokens, host icon sets, DESIGN.md (exposed to agents as MCP resource dezzi://apps/<key>/design-system), and custom manifests in dezzi.config.mjs, with box-model token snapping and built-in design-system linting.

### Does Dezzi work on existing Angular and plain HTML apps, not just React and Next.js?

Yes. Alongside React (Next.js App Router, Pages Router, and Vite), Dezzi detects Angular CLI / @angular/core projects for component and template resolution, and attaches to plain HTML pages served by any static HTTP server with no package.json required.

### Can I undo changes my coding agent makes from Dezzi?

Yes. When Dezzi runs a local coding agent via ACP, it creates a temporary git index checkpoint before the agent edits files. Clicking Undo restores files modified during that run and deletes files the run created, while leaving untouched any file changed after the run ended.

### How does Dezzi compare to Onlook, Stagewise, Lovable, v0, Builder.io Code, and Figma?

Dezzi focuses on zero-import local visual editing for existing React, Angular, and HTML codebases with pure MIT licensing and open ACP + remote HTTP MCP handoff. Unlike Lovable, v0, and Builder.io Code, it requires no cloud sandbox or subscription; unlike Figma, it edits live running DOM rather than a separate design file; unlike Stagewise, it keeps your existing IDE and coding agent; and unlike Onlook, it includes a full Figma-like token/lint inspector, Angular and HTML support, an open MCP server + MCP App panel, and zero default telemetry.

### Is Dezzi free and open source, and which platforms does it support?

Yes. Dezzi is free and open source under the MIT License. Its CLI and browser editor run on macOS, Linux, and Windows with Node.js 20.9+, and macOS users also get a standalone downloadable Electron Dock app (Dezzi-for-Mac.dmg) with built-in automatic updates.
