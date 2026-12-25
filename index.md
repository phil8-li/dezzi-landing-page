# Dezzi — Open-Source Agentic Design Tool & Visual Editor

> Dezzi is an open-source agentic design tool. Visually edit running React, Angular, or HTML apps like Figma and send edits to your coding agent via MCP.

Dezzi is an open-source agentic design tool: edit running React, Angular, or HTML apps like Figma, then send changes to your coding agent via MCP.

- **Canonical website:** https://phil8-li.github.io/dezzi-landing-page/
- **Source repository (MIT):** https://github.com/phil8-li/dezzi
- **Shipped release:** v0.1.1 (files inside report 0.1.0; 0.1.2 is not shipped)
- **Setup guide:** [https://phil8-li.github.io/dezzi-landing-page/setup/](https://phil8-li.github.io/dezzi-landing-page/setup/) ([Markdown](https://phil8-li.github.io/dezzi-landing-page/setup.md))
- **Compatibility & known limits:** [https://phil8-li.github.io/dezzi-landing-page/compatibility/](https://phil8-li.github.io/dezzi-landing-page/compatibility/) ([Markdown](https://phil8-li.github.io/dezzi-landing-page/compatibility/index.md))
- **Reproducible live edit demo:** [https://phil8-li.github.io/dezzi-landing-page/demo/](https://phil8-li.github.io/dezzi-landing-page/demo/) ([Markdown](https://phil8-li.github.io/dezzi-landing-page/demo/index.md))
- **Compare tools & FAQ:** [https://phil8-li.github.io/dezzi-landing-page/compare/](https://phil8-li.github.io/dezzi-landing-page/compare/) ([Markdown](https://phil8-li.github.io/dezzi-landing-page/compare/index.md))
- **LLM index:** [https://phil8-li.github.io/dezzi-landing-page/llms.txt](https://phil8-li.github.io/dezzi-landing-page/llms.txt)
- **Last updated:** 2026-12-25

## On the homepage

- **Design like Figma. On the real thing.** — Direct edit, Spacing, Color, Rulers.
- **Bring your design system. Stay consistent.** — Libraries, Tokens, Audit.
- **Every page on one board. One click back to live.** — Multi-route Canvas board (up to 16 routes).
- **Point at it. Leave a note.** — Pin, Draw (drag in Notes mode; hold Space to pass clicks through to the app), Ask agent.
- **Send it to your agent. Every change lands in your code.** — Connect, Send, Review, Pick.

## Your machine. No account, no key.

- **127.0.0.1** — Servers listen on loopback only.
- **0 KB** — Editor code in your production build.
- **0** — Accounts, API keys, analytics or model calls in Dezzi.
- **MIT** — Open source, so every line is yours to read.

Dezzi checks GitHub for updates unless disabled with `DEZZI_NO_UPDATE_CHECK=1`, and your coding agent connects to its own model service. Local dev state goes in `.local/dezzi/`.

## Get it running. Browser or Mac.

Dezzi is **not published on npm**. Requires **Node.js 20.9+** and a running React (Next.js or Vite with React), Angular, or plain HTML app.

### In your browser (from a git clone)

```sh
git clone https://github.com/phil8-li/dezzi
cd dezzi && npm install
npx dezzi
```

### As a Mac app

> **macOS note:** The Mac download is not signed or notarized. macOS asks you to confirm it once, or you can run the installer with bash. It needs Node.js 20.9 or later and fetches Electron (about 105 MB) during setup. A git clone avoids the prompt.

Download directly: [https://github.com/phil8-li/dezzi/releases/latest/download/Dezzi-for-Mac.dmg](https://github.com/phil8-li/dezzi/releases/latest/download/Dezzi-for-Mac.dmg)

Or install from a git clone (avoids the macOS unsigned prompt):

```sh
git clone https://github.com/phil8-li/dezzi
cd dezzi && npm install
node desktop/mac/install.mjs
```

## Contribute

153 passed, 4 skipped, 0 failed across 157 suites run (`library-signin-live` excluded with `--skip`; checked 2026-12-25).

- [Report a bug](https://github.com/phil8-li/dezzi/issues/new?template=bug_report.yml)
- [Read the contributing guide](https://github.com/phil8-li/dezzi/blob/main/CONTRIBUTING.md)
- [Suggest a feature](https://github.com/phil8-li/dezzi/issues/new?template=feature_request.yml)
