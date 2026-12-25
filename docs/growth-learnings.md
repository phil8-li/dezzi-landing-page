# Dezzi landing-page growth log

## 1. Funnel Math & Source of Truth

Use one UTC date range for the landing page and `/compare/`. Record which pages are in scope. Here **visits** means GoatCounter pageviews excluding event hits, not unique people. Clicks can repeat, so these ratios are events per visit and may exceed 100%.

| Stage | Calculation and source |
| --- | --- |
| Channel traffic | GoatCounter: `source:<val>` count / visits, with `campaign:<val>` as a separate total. Break down pageviews by `utm_source`, `utm_medium`, `utm_campaign` and `utm_content` in the page path. Attribute tagged sources first, then an external referrer host. Count `direct` only without a tag or referrer; untagged same-host navigations emit no source. |
| Intent | GoatCounter: separately divide `engaged:30s` (visible time), `scroll:50`, `scroll:90` and `demo:interaction` by visits. For the stage interaction rate use homepage visits only. |
| Activation | GoatCounter: `(download:dmg + download:zip + copy:clone-commands + copy:mac-install-commands) / visits`. Also report each component separately. Download and copy clicks signal intent, not successful installation or app use. |
| Other exits | GoatCounter: `click:github-repo / visits`, `click:releases / visits`, `click:compare / visits`. Exclude these from activation. |
| Downstream proof | GitHub: check repository Traffic views, clones and referring sites, star changes and Releases asset download-count deltas per version. Align the dates; do not infer that every GitHub action came through the landing page. |
| Search visibility | Search Console, if connected: queries, impressions, clicks and CTR = clicks / impressions, broken down by page. |

Named events do not contain UTM dimensions. Do not join anonymous totals into per-person journeys or claim source-specific conversions from those totals. Compare matched windows with similar traffic mix. Flag launches, outages, DNT/GPC and blockers as coverage limits. Missing data or a zero denominator means unknown, not zero.

## 2. Standardized UTM Link Matrix

Use these examples for the next release launch (0.1.2 is not shipped yet). Keep source and medium fixed; use one `utm_campaign` of at most 24 characters per release and change `utm_content` for each post ID or hook variant. Use public labels only, never personal information.

| Placement | Ready-to-use URL |
| --- | --- |
| X | https://phil8-li.github.io/dezzi-landing-page/?utm_source=x&utm_medium=social&utm_campaign=launch-next&utm_content=edit-demo |
| LinkedIn | https://phil8-li.github.io/dezzi-landing-page/?utm_source=linkedin&utm_medium=social&utm_campaign=launch-next&utm_content=agent-handoff |
| Hacker News | https://phil8-li.github.io/dezzi-landing-page/?utm_source=hn&utm_medium=community&utm_campaign=launch-next&utm_content=show-hn |
| Reddit | https://phil8-li.github.io/dezzi-landing-page/?utm_source=reddit&utm_medium=community&utm_campaign=launch-next&utm_content=react-demo |
| Ruanyifeng | https://phil8-li.github.io/dezzi-landing-page/?utm_source=ruanyifeng&utm_medium=newsletter&utm_campaign=launch-next&utm_content=local-editor |
| GitHub README | https://phil8-li.github.io/dezzi-landing-page/?utm_source=github_readme&utm_medium=referral&utm_campaign=launch-next&utm_content=overview |
| Directory | https://phil8-li.github.io/dezzi-landing-page/?utm_source=directory&utm_medium=referral&utm_campaign=launch-next&utm_content=mcp-listing |

## 3. Hard Judgment Rules

- One hypothesis per PR. Target **at least 20% relative activation lift**. Skip cosmetic tweaks. Predeclare the metric, prediction, page scope, control and observation window.
- Relative lift = `(test rate / baseline rate − 1) × 100%`. If the baseline is zero or missing, do not invent a percentage. Never extrapolate small samples.
- Wait **at least 7 full days AND (at least 100 visits OR at least 30 conversion events)** in each window before KEEP or REVERT. Below that mark EARLY SIGNAL and prioritize demonstrable friction such as broken links. The sample floor alone is not proof.
- KEEP a credible ≥20% gain with guardrails intact. REVERT a clear loss or a well-measured miss. Mark ambiguous or confounded outcomes INCONCLUSIVE. Roll back broken or unsafe behavior immediately, independent of experiment scoring.
- Marketing pages only. No product, CLI, plugin or desktop telemetry, cookies, persistent IDs or fingerprinting. Respect DNT/GPC. Protect visible product claims and SEO/AEO. Require `node check.mjs --only static`, `npm test`, `node tools/aeo-gen.mjs --check`, `node tools/aeo-audit.mjs` and `node tools/track-smoke.mjs`. Keep core <276 KB, first view <2.5 MB, each image <700 KB, each video <4 MB and tracking <2900 bytes.

## 4. Experiment Ledger

| ID | Date | Lane (A:Conversion / B:Dist-AEO) | Channel/UTM | Hypothesis | Predicted Lift | PR URL | Target Metric | Window | Baseline | Result | Delta | Prediction Accuracy | Verdict (KEEP / REVERT / INCONCLUSIVE / EARLY SIGNAL) | Distilled Rule |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Phase 1 baseline | Pending enablement | A:Conversion | All | Measure download and command-copy intent before testing changes | — | — | Activation rate | First eligible window after verification | PENDING OWNER GOATCOUNTER CODE | — | — | — | — | — |

## 5. Proven Rules, Do Not Repeat & Initial ICE-Ranked Experiment Queue

**Proven Rules:** No measured conversion wins yet. Add a rule only with a ledger ID, channel, observed delta and limits on reuse.

**Do Not Repeat:** No rejected tests yet. Record failed ideas with evidence before rerunning them; do not change a hook and a CTA in one test or count repo visits as installs.

**Initial ICE-Ranked Experiment Queue:** Impact × Confidence × Ease, each 1–10. Scores are planning judgments, not observed results. Each candidate targets ≥20% relative activation lift.

| Rank | Hypothesis and expected mechanism | Primary diagnostic | I × C × E |
| --- | --- | --- | --- |
| 1 | Let the hero’s Browser & CLI control reveal the clone commands in place instead of jumping to the install cards. Test whether one less context switch increases setup attempts. | `copy:clone-commands` | 9 × 8 × 9 = 648 |
| 2 | Put the browser setup route beside the Mac action on the comparison page so evaluators can try Dezzi without a GitHub detour. | Browser command copies across matched site windows | 9 × 7 × 9 = 567 |
| 3 | Link directly from the agent handoff stage to the existing install cards so visitors who just saw the full editing loop have an immediate next step. | Both copy actions and DMG clicks | 8 × 7 × 8 = 448 |
| 4 | Put the real Mac app capture beside the first download action to resolve uncertainty about what the DMG opens. | `download:dmg` | 9 × 6 × 7 = 378 |
| 5 | Test a short, real React edit-to-agent demonstration instead of a feature list in a tagged community post. Hold the destination constant and compare matched traffic windows. | Activation with `source:reddit` share as context | 8 × 6 × 7 = 336 |

## 6. Reusable Cross-Project Growth Playbook

Define one observable install-intent action per install route. Tag distribution links, collect a clean control, diagnose one leak, and test one change. Record the denominator and downstream checks. Transfer a winning mechanism to another project as a hypothesis, not a guaranteed result.

### Autonomous Weekly Cycle

1. Read this log, the current draft and prior decisions. Check the deployment date.
2. Pull fresh GoatCounter, GitHub and connected Search Console exports. **Stop if required exports are missing**; request them and leave results blank.
3. Record counts, rates, relative lift and Prediction Accuracy (absolute gap between predicted and observed lift, in percentage points). Apply the judgment rules and update verdicts.
4. Diagnose the largest supported leak: low intent, high intent with few install clicks, or click growth without corresponding GitHub activity. State uncertainties.
5. Re-score the top three hypotheses by ICE, excluding repeats without new evidence.
6. Execute only #1 as a draft PR with a prediction, rollback plan, checks and ledger link. Do not auto-merge.
7. Output a numbers-first brief: dates, visits, activations, rates, delta, evidence limits, decision and next test.

### Manual Owner Setup Checklist

- [ ] Create a GoatCounter site for this landing page. Turn **"ignore query strings" OFF**. The first-party `js/track.js` sets no cookies, never reads or writes Web Storage, and makes no network requests with `GOATCOUNTER_SITE_CODE === ""`. When enabled, upstream `gc.zgo.at/count.js` sends cookieless telemetry including referrer, screen width and the full query string, and checks `localStorage.skipgc` for owner opt-out. The four-key allowlist applies to the page path, not every provider field. Keep secrets out of URLs. This applies only to the marketing site, never the product runtime.
- [ ] Set `GOATCOUNTER_SITE_CODE` in `js/track.js` to the site code, not a URL. Blank disables injection. Verify a tagged visit and one action on the published site, plus DNT/GPC suppression, before recording a baseline.
- [ ] Upload `assets/og.jpg` (1200×630) in the Dezzi GitHub repository under Settings → Social preview.
- [ ] Add the owner-issued `google-site-verification` token to the homepage head, verify the site in Search Console and submit https://phil8-li.github.io/dezzi-landing-page/sitemap.xml.
