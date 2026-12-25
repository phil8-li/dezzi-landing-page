# Dezzi Reproducible Live Edit Demo

> Verified on 2026-12-25. Run on main commit 973eb38 (9 commits after release tag v0.1.1; not run on the v0.1.1 download). (Node v26.8.2, Chromium 153.0.8010.12, React 19.3.0, Vite 8.3.1).

- **Canonical page:** https://phil8-li.github.io/dezzi-landing-page/demo/
- **Change ID:** `chg-2-lk017b`
- **Ports used:** app `5391`, proxy `5392`, ws `5393`, mcp `5394`
- **Last updated:** 2026-12-25

> **How this run was made:** A Playwright verification harness scripted the browser clicks and held the HTTP MCP connection (wait_for_change and resolve_change), while a coding agent read the delivered brief and edited src/App.jsx. The minimal sample app (pricing-app) uses hand-written Tailwind-named classes in src/app.css without a Tailwind build step, paired with host: { tailwind: true } in dezzi.config.mjs.

## Brief delivered by `wait_for_change`

```markdown
## Page Feedback: /
**App:** pricing-app
**URL:** http://localhost:5391/
**Viewport:** 1020×800

**Change:** items are browser previews not yet in source; apply each in code.

### 1. button "Start free trial"
**Location:** #root > .page > .pricing-card > #cta
**Source:** src/App.jsx:9:9
**React:** <App>
**Change:** Change the corner radius to 16px (was 12px)
**Instructions:**
- Set `border-radius: 16px` (was `12px`).
- Tailwind: replace `rounded-xl` with `rounded-[16px]`.
- Edit <App> (`src/App.jsx:9`).
```

## Reviewed `git diff` (1 file, 1 class)

```diff
diff --git a/src/App.jsx b/src/App.jsx
index 97ec48d..74b9e01 100644
--- a/src/App.jsx
+++ b/src/App.jsx
@@ -6,7 +6,7 @@ export default function App() {
         <h1 className="plan-title">Pro</h1>
         <p className="plan-price">$24 <span className="plan-period">/ seat / month</span></p>
         <p className="plan-copy">Visual reviews, shared tokens, and local coding-agent handoff for every web app.</p>
-        <button id="cta" type="button" className="cta rounded-xl bg-indigo-600 px-4 py-2 text-white">
+        <button id="cta" type="button" className="cta rounded-2xl bg-indigo-600 px-4 py-2 text-white">
           Start free trial
         </button>
       </section>
```

`git status --short`: `M src/App.jsx` (host `package.json` untouched).

## `resolve_change` response

```json
{
  "ok": true,
  "id": "chg-2-lk017b",
  "status": "resolved",
  "state": "done",
  "resolution": "applied"
}
```

## Pass-rule measurements

| Check | Measured result | Status |
| --- | --- | --- |
| Before edit (#cta border-radius) | computed 12px · inline "" · class rounded-xl | PASS |
| During Dezzi preview | computed 16px · inline "16px" · pin 1 queued | PASS |
| After agent edit + Vite HMR | computed 16px · inline "" (preview dropped) · class rounded-2xl | PASS |
| git diff scope | 1 file (src/App.jsx), 1 line changed | PASS |
| git status --short | M src/App.jsx (package.json untouched) | PASS |
| Actions tab after resolve_change | Row 1 reads Done (green); grey checkmark pin on button | PASS |

## Steps to repeat from an empty directory

### 1. Create `pricing-app/` and `dezzi.config.mjs`

```sh
# From a brand-new empty directory:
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
EOF
```

### 2. Install, commit, and start Vite

```sh
# Terminal 1 — install pricing-app, commit initial state, and start Vite on 127.0.0.1:5391
cd pricing-app
npm install
git init -b main && git add .
git -c user.name="Demo" -c user.email="demo@example.com" -c commit.gpgsign=false commit -m "Initial pricing card app"
npm run dev
```

### 3. Start Dezzi with explicit `HOME` and absolute `--config`

```sh
# Terminal 2 — from the demo root folder (beside pricing-app/ and dezzi.config.mjs)
# Clone Dezzi once (not published on npm), or set DEZZI_DIR to an existing checkout:
DEZZI_DIR="${DEZZI_DIR:-$PWD/dezzi}"
if [ ! -d "$DEZZI_DIR" ]; then
  git clone https://github.com/phil8-li/dezzi.git "$DEZZI_DIR"
  (cd "$DEZZI_DIR" && npm install)
fi

# Pass an ABSOLUTE --config path (Dezzi resolves relative --config inside --project-root)
# and an explicit private HOME so an existing Dezzi install is untouched:
HOME="$PWD/home" DEZZI_NO_UPDATE_CHECK=1 \
  DEZZI_CHOOSER_URL="" DEZZI_MCP_TOKEN="" DEZZI_DESK_LABEL="" \
  node "$DEZZI_DIR/cli.mjs" \
  --config "$PWD/dezzi.config.mjs" \
  --project-root "$PWD/pricing-app" \
  --no-start --no-open 5391
```

### 4. Run the visual edit and MCP handoff loop

```sh
# 4. Run the edit + MCP handoff loop:
#    - Connect one coding agent to http://127.0.0.1:5394/mcp (Streamable HTTP; never stdio)
#    - Have the agent call wait_for_change
#    - Open http://localhost:5392/ in a browser
#    - Click "Start free trial" (#cta), set Corner radius 12 -> 16 in Design, press Enter
#    - Open Actions, select Connect to: MCP, and click Send to chat (1)
#    - Apply the 1-line edit in pricing-app/src/App.jsx (rounded-xl -> rounded-2xl)
#    - Confirm Vite HMR updates #cta to computed 16px with inline "" (preview dropped)
#    - Call resolve_change(id, resolution="applied", summary=...) and verify row 1 reads Done
```

## 60-second walkthrough transcript

Run on main commit 973eb38 (9 commits after release tag v0.1.1; not run on the v0.1.1 download).

| Time | Picture | Narration |
| --- | --- | --- |
| 0–6 s | Running React pricing app and src/App.jsx:9 | This is a running React app. Its button uses rounded-xl—a 12-pixel corner radius. |
| 6–14 s | Open the app through Dezzi's loopback proxy | Dezzi runs beside your dev server on loopback. The app never imports it, and zero kilobytes ship to production. |
| 14–26 s | Select Start free trial, change Corner radius 12 to 16 | Select the button on the real page and change Corner radius from 12 to 16. Dezzi previews it immediately and queues one action. |
| 26–36 s | Press Send to chat; show the wait_for_change brief | Press Send. A coding agent listening over HTTP MCP receives the element, the source line, and the Tailwind class to replace. |
| 36–48 s | Coding agent edits src/App.jsx; show the 1-line git diff | The coding agent changes one class in one file. Your repository stays clean—package.json is untouched. |
| 48–56 s | Vite hot-reloads; inline preview drops; row says Done | Vite hot-reloads. Dezzi drops its preview and marks the row Done—so the page now shows your real code. |
| 56–60 s | Clone and run commands | Clone Dezzi, run npx dezzi inside the folder, and connect over HTTP MCP. Open source under MIT. |
