# Set up Dezzi for your coding agent

For AI coding agents (**Claude Code**, **Cursor**, **Codex**, **Gemini CLI**, **Antigravity**, **VS Code / GitHub Copilot**, **OpenCode**, or any remote HTTP MCP client). Execute the steps in order and show each command before running it.

**Critical rule:** Dezzi runs beside the user's app as a local loopback proxy (`127.0.0.1`). The host app NEVER imports Dezzi and 0 KB ships to production. Do NOT add `dezzi` to the host project's `package.json` or source files. (Dezzi writes local development state to `.local/dezzi/`; add `.local/dezzi/` to `.gitignore`.)

- Website: https://phil8-li.github.io/dezzi-landing-page/
- HTML setup guide: https://phil8-li.github.io/dezzi-landing-page/setup/
- Compatibility & limits: https://phil8-li.github.io/dezzi-landing-page/compatibility/
- Repository (MIT): https://github.com/phil8-li/dezzi
- Shipped release: v0.1.1 (internal files report 0.1.0; 0.1.2 is not shipped)
- MCP endpoint: `http://127.0.0.1:5747/mcp` (Streamable HTTP — **never** add as stdio; use one waiting agent per Dezzi)
- Checked against `main` 973eb38 on 2026-12-25 (updated 2026-12-25)

## 1. Check prerequisites

- **Node.js 20.9 or later:** `node --version`
- **Git:** `git --version`
- A local React (Next.js or Vite with React), Angular, or plain HTML app to edit. (Vue, Svelte, Solid, and Astro are not supported.)
- GitHub Actions CI is configured for Ubuntu and macOS in the repo but currently disabled on `phil8-li/dezzi` (last `main` CI run: 2026-10-23); last full local macOS test run: 2026-12-25. Windows is expected to run from a git clone but is not covered by our tests.

## 2. Clone and install Dezzi (outside the host app)

Dezzi is **not published on npm** (`"private": true`). Always run `npx dezzi` inside a git clone. If the user already has a Dezzi checkout, reuse it in place of `~/dezzi`. Otherwise:

```sh
git clone https://github.com/phil8-li/dezzi.git ~/dezzi
cd ~/dezzi && npm install
```

## 3. Connect Dezzi via Remote HTTP MCP (verified path first)

### Option A — Add the Remote HTTP MCP server manually (verified)

Always register `dezzi` as a **remote HTTP** MCP server at `http://127.0.0.1:5747/mcp`. Never register it as a local stdio command. Connect **one waiting agent per Dezzi** (changes are not claimed, so two waiting agents both receive the same change).

- **Claude Code:**

```sh
claude mcp add --transport http dezzi http://127.0.0.1:5747/mcp
```

- **Cursor (`.cursor/mcp.json`):**

```json
{
  "mcpServers": {
    "dezzi": { "url": "http://127.0.0.1:5747/mcp" }
  }
}
```

- **Antigravity (`~/.gemini/config/mcp_config.json`):**

```json
{
  "mcpServers": {
    "dezzi": { "url": "http://127.0.0.1:5747/mcp" }
  }
}
```

- **VS Code / GitHub Copilot (`.vscode/mcp.json`):**

```json
{
  "servers": {
    "dezzi": { "type": "http", "url": "http://127.0.0.1:5747/mcp" }
  }
}
```

- **Gemini CLI, OpenCode, or any other HTTP MCP client:** add a remote HTTP MCP server named `dezzi` pointing at `http://127.0.0.1:5747/mcp`.

Also add this line to the user's local instructions file for the project (for example `CLAUDE.local.md`), or ask which file to use:

```text
For Dezzi work, follow ~/dezzi/plugin/skills/dezzi/SKILL.md.
```

### Direct ACP launch from Dezzi (optional adapters for Claude Code & Codex)

Dezzi can launch Cursor (`agent acp`), Gemini CLI (`gemini --acp`), and Antigravity (`agy acp`) directly from its **Send to** menu. Claude Code and Codex require installing their ACP adapter first:

```sh
npm install -g @agentclientprotocol/claude-agent-acp   # Claude Code
npm install -g @agentclientprotocol/codex-acp          # Codex
```

### Option B — Install the Agent Plugin (currently untested)

Every plugin install step below is currently marked **Untested** in `docs/agent-plugin.md`. If you install a plugin after adding a manual MCP entry, remove the manual entry so tools are not duplicated.

| Coding agent | Install command | Status |
| --- | --- | --- |
| Claude Code | `claude plugin install dezzi --marketplace phil8-li/dezzi` | Untested |
| Codex | `codex plugin marketplace add phil8-li/dezzi` (then install **dezzi** in the ChatGPT desktop Plugins Directory) | Untested |
| Cursor | `cp -R ~/dezzi/plugin ~/.cursor/plugins/local/dezzi` (copy, do not symlink; then run **Developer: Reload Window**) | Untested |
| Antigravity | `agy plugin install ~/dezzi/plugin` (or copy `~/dezzi/plugin` to `~/.gemini/config/plugins/dezzi`) | Untested |

## 4. Start Dezzi

- **On macOS from a git clone (recommended; avoids the macOS unsigned-download prompt):**
  If Dezzi is not already installed in `/Applications/Dezzi.app` or the Dock, run:

```sh
node ~/dezzi/desktop/mac/install.mjs
```

  This installs the `dev.dezzi.desk` LaunchAgent (starts at login and keeps Dezzi running), downloads stock Electron (~105 MB, SHA-256 verified), and opens `Dezzi.app`.

- **macOS direct download (`v0.1.1`):** [https://github.com/phil8-li/dezzi/releases/latest/download/Dezzi-for-Mac.dmg](https://github.com/phil8-li/dezzi/releases/latest/download/Dezzi-for-Mac.dmg). The Mac download is not signed or notarized. macOS asks you to confirm it once, or you can run the installer with bash. It needs Node.js 20.9 or later and fetches Electron (about 105 MB) during setup. A git clone avoids the prompt.

- **On Linux, Windows (untested in CI), or browser-only macOS:**
  Tell the user to start Dezzi inside the git clone:

```sh
cd ~/dezzi && npx dezzi
```

  To attach directly to a known dev-server port (for example `3000`), run `npx dezzi --dev --open 3000` inside the git clone.

## 5. Verification & stop conditions

1. Confirm `~/dezzi/dist/dezzi.js` exists (built by `npm install`).
2. Confirm the host project's `package.json` was NOT modified.
3. **Stop condition — do NOT block waiting on Dezzi's MCP tools yet.** Tools such as `wait_for_change` and `open_dezzi` only answer while an app is open in Dezzi, and some clients require a restart to load newly added MCP servers.
4. Tell the user:

   > "Dezzi is set up. Pick this app on its start screen, change anything, and press Send to agent."

If any step fails, stop and show the user the exact failing command and its last lines of output. Do not guess config paths or fall back to stdio.

## 11 MCP tools quick reference

| Tool | Purpose |
| --- | --- |
| `wait_for_change` | Long-poll until the designer presses Send to agent; returns pending changes with markdown brief, source files, and project root. |
| `list_changes` | List sent changes without blocking, filtered by status (pending, taken, resolved, rejected, all). |
| `get_change` | Return one full change record by id, including full brief, status, resolution, and summary. |
| `resolve_change` | Mark a change applied, rejected, or forwarded with a designer-facing summary. |
| `update_change` | Report live activity and changed files on the editor's Working row while editing. |
| `list_unsent` | Read unsent notes and edits currently on Dezzi's Actions tab without sending or mutating them. |
| `select_element` | Select an element by CSS selector (optionally navigating to a page first) in any open editor. |
| `propose_options` | Display 2 to 3 live CSS style variants beside an element so the designer previews on hover and picks one. |
| `apps` | Manage Dezzi's apps by action: list, archive, restore, rename (Mac app), and commands. |
| `open_dezzi` | Open Dezzi as an MCP App panel beside chat (or return the browser URL in non-MCP-App clients). |
| `get_selection` | Return the element currently selected in Dezzi, including component, source file, and page. |

MCP resources: `ui://dezzi/editor.html` (SEP-1865 MCP App side panel; verified in Antigravity 2.35.1) and `dezzi://apps/<key>/design-system` (project `DESIGN.md` or detected tokens).

## Related links

- [Dezzi homepage (Markdown)](https://phil8-li.github.io/dezzi-landing-page/index.md)
- [Compatibility & known limits](https://phil8-li.github.io/dezzi-landing-page/compatibility/index.md)
- [Reproducible live edit demo](https://phil8-li.github.io/dezzi-landing-page/demo/index.md)
- [Compare Dezzi vs other agentic design tools](https://phil8-li.github.io/dezzi-landing-page/compare/index.md)
- [LLM index (llms.txt)](https://phil8-li.github.io/dezzi-landing-page/llms.txt)
- [Full agent handoff docs](https://github.com/phil8-li/dezzi/blob/main/docs/agent-handoff.md)
- [Agent plugin specification & notes](https://github.com/phil8-li/dezzi/blob/main/docs/agent-plugin.md)
