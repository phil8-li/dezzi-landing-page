# Dezzi — Open-Source Agentic Design Tool & Visual Editor

> Dezzi is an open-source agentic design tool. Visually edit running React, Angular, or HTML apps like Figma and send edits to your coding agent via MCP.

Open-source (MIT), local-first agentic design tool and Figma-like visual editor that attaches to running React (Next.js, Vite), Angular, and HTML dev servers over a 127.0.0.1 loopback proxy and hands edits and notes to coding agents via ACP or remote HTTP MCP. Host apps never import Dezzi and 0 KB ships to production.

- **Canonical website:** https://phil8-li.github.io/dezzi-landing-page/
- **Source repository (MIT):** https://github.com/phil8-li/dezzi
- **Download for Mac (.dmg):** https://github.com/phil8-li/dezzi/releases/latest/download/Dezzi-for-Mac.dmg
- **Compare tools & FAQ:** [https://phil8-li.github.io/dezzi-landing-page/compare/](https://phil8-li.github.io/dezzi-landing-page/compare/) ([Markdown](https://phil8-li.github.io/dezzi-landing-page/compare/index.md))
- **Coding-agent setup guide:** [https://phil8-li.github.io/dezzi-landing-page/setup.md](https://phil8-li.github.io/dezzi-landing-page/setup.md)
- **LLM index:** [https://phil8-li.github.io/dezzi-landing-page/llms.txt](https://phil8-li.github.io/dezzi-landing-page/llms.txt)
- **Last updated:** 2026-12-15

## Bring Dezzi to your vibe-coded, React, Angular, and HTML apps

Dezzi runs beside your local dev server on `127.0.0.1` and opens a Figma-like visual editor on top of your live app. Every visual change or pinned note becomes a structured brief handed directly to your coding agent.

## Design like Figma. On the real thing.

- **Direct edit:** Double-click any rendered text or element on your running app to edit typography, layout, color, border radius, effects, or delete directly on the live page.
- **Spacing:** Adjust margin and padding in a nested four-side box-model editor with live snapping to your project's spacing tokens.
- **Color:** Pick text, surface, and border colors from your project's own color tokens right on the running element.
- **Rulers:** Toggle page-coordinate rulers, pull out snapping guides, and hold Option over any sibling element to measure exact pixel gaps.

## Bring your design system. Stay consistent.

- **Libraries:** Browse your repository's component libraries, icon sets, and design-system manifests straight inside the editor.
- **Tokens:** Match typed CSS values to Tailwind CSS v3/v4 tokens, CSS custom properties, or shadcn/ui semantic tokens and bind them in two keystrokes.
- **Audit:** Run built-in design-system linting on the live page to flag off-scale values and apply one-click lint fixes.

## Every page on one board. One click back to live.

- **Board:** View every route of your running app laid out side by side as frames on one Canvas board, with the active page marked Live.
- **Live:** Click any route frame to jump straight back into full interactive live editing on that page.

## Point at it. Leave a note.

- **Pin:** Press C and click any element to drop a numbered comment pin anchored to its real component and source file.
- **Draw:** Hold Space to circle, underline, or point at any region of the running UI and attach a note to the drawing.
- **Ask agent:** Right-click any element to send a ready-made visual request to your coding agent alongside your edits and pinned notes.

## Send it to your agent. Every change lands in your code.

- **Connect:** Pick a local coding agent via ACP (Claude Code, Cursor, Codex, Gemini CLI, Antigravity) or connect any remote HTTP MCP client at http://127.0.0.1:5747/mcp.
- **Send:** Click Send to agent to package all visual style edits, pinned comments, and drawings into one plain-language brief with exact source file locations.
- **Review:** Watch streamed tool calls, answer inline permission prompts, inspect changed source lines, and revert any run with checkpointed one-click Undo.
- **Pick:** Let your coding agent propose 2 to 3 live CSS style variants via propose_options so you hover-preview and pick the winner on the real page.

## Your machine. No account, no key.

- **127.0.0.1** — Servers listen on loopback only.
- **0 KB** — Editor code in your production build.
- **0** — Accounts, API keys, analytics or model calls in Dezzi.
- **MIT** — Open source, so every line is yours to read.

## Supported frameworks & coding agents

| Framework | Runtimes | Source mapping |
| --- | --- | --- |
| React (Next.js) | App Router and Pages Router; no next.config changes required | Component owner chain, classes, and text matched against JSX source files |
| React (Vite) | Any local Vite dev server | Component owner chain, classes, and text matched against JSX/TSX source files |
| Angular | Angular CLI / @angular/core apps detected from package.json | Angular component and template resolution |
| Plain HTML | Any static HTTP server (such as python3 -m http.server or npx serve); no package.json required | Matches rendered page to HTML files on disk |

Supported coding agents: **Claude Code**, **Cursor**, **Codex**, **Gemini CLI**, **Antigravity** (ACP local runs + remote HTTP MCP), plus **VS Code (GitHub Copilot)**, **OpenCode**, and any remote HTTP MCP client at `http://127.0.0.1:5747/mcp`.

## Get it running. Browser or Mac.

Needs **Node.js 20.9+** and a running React (Next.js or Vite), Angular, or plain HTML app.

### In your browser (macOS, Linux, Windows)

```sh
git clone https://github.com/phil8-li/dezzi
cd dezzi && npm install
npx dezzi
```

### As a Mac app (Electron Dock app with auto-updates)

Download directly: [https://github.com/phil8-li/dezzi/releases/latest/download/Dezzi-for-Mac.dmg](https://github.com/phil8-li/dezzi/releases/latest/download/Dezzi-for-Mac.dmg)

Or install from a git clone:

```sh
git clone https://github.com/phil8-li/dezzi
cd dezzi && npm install
node desktop/mac/install.mjs
```

Or let your coding agent set it up: follow [setup.md](https://phil8-li.github.io/dezzi-landing-page/setup.md) or copy the [setup prompt](https://github.com/phil8-li/dezzi#with-an-ai-agent).

## Contribute

A fresh clone is green: **153 test suites**.

- [Report a bug](https://github.com/phil8-li/dezzi/issues/new?template=bug_report.yml)
- [Read the contributing guide](https://github.com/phil8-li/dezzi/blob/main/CONTRIBUTING.md)
- [Suggest a feature](https://github.com/phil8-li/dezzi/issues/new?template=feature_request.yml)

## Links

- [Compare Dezzi vs other agentic design tools](https://phil8-li.github.io/dezzi-landing-page/compare/)
- [Coding-agent setup guide (setup.md)](https://phil8-li.github.io/dezzi-landing-page/setup.md)
- [LLM index (llms.txt)](https://phil8-li.github.io/dezzi-landing-page/llms.txt)
- [GitHub repository](https://github.com/phil8-li/dezzi)
- [Agent handoff (MCP & ACP) docs](https://github.com/phil8-li/dezzi/blob/main/docs/agent-handoff.md)
- [Agent plugin docs](https://github.com/phil8-li/dezzi/blob/main/docs/agent-plugin.md)
- [Security policy](https://github.com/phil8-li/dezzi/blob/main/SECURITY.md)
