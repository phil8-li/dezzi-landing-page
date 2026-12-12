# The page's scripts and files: a manual for section builders

The landing page is one static page with no build step: `index.html` is the
only markup, and each section has its own stylesheet and script beside a shared
frame (`styles.css`, `main.js`, `js/core.js`). This manual tells a section
builder where things are, what the shared runtime gives you, and what a section
must not touch.

## 1. File layout

| Path | Holds |
| --- | --- |
| `index.html` | the page's only markup: the head (with every `<link>`), the nav, every section's element in page order (`<section id="<id>" …>`; the footer's is `<footer … id="footer">`), the toolbar template and the sprite |
| `css/<id>.css` | the section's own rules |
| `js/<id>.js` | the section's script, exporting `setup(root, ctx)` |
| `stages/<name>.js`, `stages/<name>.css` | a built product demo (`stages/README.md`) |
| `stages/stagekit.js`, `stagekit.css`, `look-dezzi.css`, `cursor-talk.svg`, `README.md` | the stage kit, including the demo cursor (the avatar cursor, `point` and `talk`) |
| `styles.css` | font faces, `:root` tokens, the base, and every rule two sections share |
| `main.js` | the entry: builds `ctx`, sets up the first view, loads the section scripts |
| `js/core.js` | the frame loop, scenes, arrivals, queries, math, headings, glow, copy buttons and their events, the accent (`ACCENTS`, the product's eight), the pinned tracks' heights |
| `js/stages.js` | stage loading and the pinned tab switcher (`ctx.stage`, `ctx.tabs`), loaded with the first section script |
| `js/top.js` | the hero, including its hand-off to `#edit` |
| `avatar/**` | the avatar kit (`avatar/index.js`, `avatar/README.md`) |
| `backgrounds.js` | the WebGL blinds behind the hero |

The sections, in page order: `top` (the hero), `edit`, `system`, `canvas`,
`notes`, `agent`, `mac`, `private`, `start`, `contribute`, `footer`. Every one
has its element in `index.html`, its `css/<id>.css` and its `js/<id>.js`.

## 2. How a section's script loads, and what `setup` gets

`main.js` finds every `main > section[id]` and `body > footer[id]`. The hero
(`top`) is the first view: the entry imports `js/top.js` directly and sets it
up at once. Every other section is watched; when it comes within one screen of
the viewport, the entry runs `import(`./js/${id}.js`)`, waits for the runtime
only sections use (`js/stages.js`, which adds `ctx.stage` and `ctx.tabs`), and
calls `setup` once:

```js
// js/private.js
export function setup(root, ctx) {
  // root: the section's element (#private). ctx: the shared runtime, below.
  ctx.onArrive(root.querySelector("[data-count-from]"), () => { /* … */ })
}
```

- Query inside `root`. Do not reach into another section.
- `setup` runs once and never again. Return nothing, or `{ destroy() {} }`.
- The markup must read well before the script arrives and without script at
  all: the section's element in `index.html` is finished markup, and the script
  only adds behavior.
- A failed import or a throw in `setup` prints a console warning and leaves
  the section as its markup; the rest of the page still runs.
- What the shared runtime already does for every section, before your script
  arrives: headings brighten word by word, `[data-rise]` and `[data-reveal]`
  arrive, `[data-glow]` frames follow the pointer, `[data-copy]` buttons copy
  (and fire `copy:done` and `copy:reset`), every `[data-tabs]` track gets its
  height, and `initAvatars()` upgrades every `[data-avatar]` host. You do not
  call these.

## 3. `ctx`, field by field

| Field | What it is | Example |
| --- | --- | --- |
| `ctx.reduced` | like a MediaQueryList for `prefers-reduced-motion: reduce`: `.matches`, `addEventListener("change", fn)`. On a change, the page runs every listener, then resets the headings, then calls `ctx.measure()` | `if (ctx.reduced.matches) return` |
| `ctx.finePointer` | the MediaQueryList for `(hover: hover) and (pointer: fine)` | `if (!ctx.finePointer.matches) return` |
| `ctx.addScene(element, update)` | calls `update(rect, viewportHeight)` on the page's one animation frame loop while `element` is within a quarter screen of the viewport, and once more as it leaves. Not called under reduced motion | `ctx.addScene(track, (rect, vh) => { bar.style.scale = ctx.clamp(-rect.top / vh) })` |
| `ctx.requestTick()` | asks for one more frame of the loop (scroll and resize already ask) | `ctx.requestTick()` after you change state a scene reads |
| `ctx.everyFrame(fn)` | runs `fn(viewportHeight)` at the start of every frame the loop draws, also under reduced motion. The nav uses it | `ctx.everyFrame(() => badge.classList.toggle("is-on", scrollY > 0))` |
| `ctx.onArrive(element, run)` | the first time `element` is 20% in view: adds `.is-in` to it, then calls `run()`, once | `ctx.onArrive(card, () => card.dataset.played = "")` |
| `ctx.measure()` | re-measures everything that registered with `onMeasure` (the hero, the headings), then asks for a frame. Runs on resize, on font load and on a motion change | `ctx.measure()` after your section changed height |
| `ctx.onMeasure(fn)` | adds `fn` to what `ctx.measure()` runs | `ctx.onMeasure(() => (box = root.getBoundingClientRect()))` |
| `ctx.stage(element)` | (in section scripts; not yet there when `js/top.js` sets up) mounts the stage named by `element.dataset.stage` (loads `stages/<name>.js`, the kit's sheets and the stage's own sheet), hides the poster once styled, resolves to its handle `{ set(beat, { instant }), play(), pause(), destroy() }`, or to `null` if it failed (the poster stays). Calling it again returns the same promise | `const stage = await ctx.stage(root.querySelector("[data-stage]")); stage?.set(1)` |
| `ctx.tabs(track, { onChange })` | (in section scripts, like `ctx.stage`) the pinned, scroll-walked tab switcher: every tab owns a stretch of scroll (`data-weights` on the tablist), scrolling walks the tabs and sets the beat of the track's `[data-stage]`, a click or an arrow key scrolls to the tab's stretch. With reduced motion nothing pins and a tab jumps to its beat's rest. Returns `{ index, choose(i) }`; `onChange(i)` runs when the selected tab changes | `ctx.tabs(root.querySelector("[data-tabs]"), { onChange: (i) => (caption.textContent = names[i]) })` |
| `ctx.avatar(name)` | the avatar kit's handle for the avatar named `name` (`{ el, set(mood), play(mood, ms), look(x, y) }`), or `null` until it is mounted (`avatar/README.md` once the kit lands) | `ctx.avatar("hero")?.set("happy")` |
| `ctx.accent` | the page's one accent (below) | `ctx.accent.set("teal")` |
| `ctx.clamp(v, min = 0, max = 1)`, `ctx.range(v, start, end)`, `ctx.lerp(a, b, t)`, `ctx.easeOut(t)`, `ctx.easeInOut(t)` | the small math helpers. `range` maps `v` from `start…end` to `0…1`, clamped | `const t = ctx.easeOut(ctx.range(p, 0.2, 0.6))` |
| `ctx.$(selector, scope)`, `ctx.$$(selector, scope)` | `querySelector`, and `querySelectorAll` as an array | `ctx.$$(".way", root)` |

### The accent: `ctx.accent`

The product's eight accents, in the product's order: `indigo`, `red`,
`orange`, `yellow`, `green`, `teal`, `violet`, `pink` (`ACCENTS` in
`js/core.js`, copied from the app's `src/core/accent-colors.ts` and the dark
entries of `ACCENT_SETS` in `src/core/tokens.ts`). Every load starts in
Indigo, and nothing is stored.

| Member | What it is |
| --- | --- |
| `list` | the eight, frozen: `{ id, name, hex, ring, fill, on, text }`. `hex` is the accent itself (the avatar's coat starts from it); the other four are its dark-theme roles |
| `get()` | the current one |
| `set(key)` | `key` is an id (`"pink"`), an index into `list`, or one of an accent's own colors (`hex` or `ring`); anything else changes nothing. It writes `--accent` (ring), `--accent-fill`, `--accent-on`, `--accent-text` and `--accent-glow` on `<html>`, fires the window event `accent` with `detail: [ring, fill]` (the WebGL blinds retint on it), calls the kit's `applyAccent(hex)` (every avatar, and every kit-drawn stage cursor, repaints through tone properties), then every `onChange` listener. Returns the current accent |
| `onChange(fn)` | `fn(accent)` after every `set`; returns a function that removes `fn` |

Use the tokens, never an accent's raw values, so a retint reaches your
section: `--accent` for strokes, rings and marks; `--accent-text` for a word
in the accent (4.5:1 or more on black in all eight); `--accent-fill` for a
filled shape, with `--accent-on` for the text or glyph on it (white on
indigo, red, violet and pink; near-black #0c1014 on orange, yellow, green and
teal, where white fails). The footer's Color control only calls `set`.

### Events

| Event | On | When | Detail |
| --- | --- | --- | --- |
| `accent` | `window` | `ctx.accent.set` | `[ring, fill]` |
| `copy:done` (bubbles) | the `[data-copy]` button | the button shows its check (once per copy, not again while it shows) | `{ text }` |
| `copy:reset` (bubbles) | the `[data-copy]` button | the check goes, 1.6s later | — |
| `arrive` | the element given to `ctx.onArrive` | its first arrival | — |

A section listens on its own root: `root.addEventListener("copy:done", …)`
(the start avatar winks between `copy:done` and `copy:reset`).

## 4. Shared CSS primitives

All in `styles.css`. Use them as they are; restyle inside your own section with
selectors that start with `#<id>`.

| Class or attribute | What it gives |
| --- | --- |
| `.section` | a section with the page's top padding (`--section`); the last one also gets it at the bottom |
| `.section-pinned` | a feature section whose stage pins (less top padding) |
| `.wrap`, `.wrap-wide` | the centred column: 1120px (`--wrap`) or 1240px (`--wrap-wide`) plus gutters |
| `.section-head` + `h2` + `.dim` | the centred two-tone heading; `.dim` is the grey half. Every `h2` brightens word by word |
| `.visual` | the section's visual at the one shared width (`--visual`), `--head-gap` under the heading |
| `.btn`, `.btn-primary`, `.btn-secondary` | buttons that rise, sweep a band of light and press |
| `.frame`, `.frame-view` | the rim around a screenshot and its 16:10 window; add `data-glow` for the pointer light |
| `.stage`, `.stage-poster` | a stage root and its poster in one cell of a `.frame-view` |
| `.switcher`, `.switcher-tabs`, `.switcher-pill`, `.switcher-frame` | the segmented control over a frame, its travelling pill and the frame's width |
| `.tabs-track`, `.tabs-stage` | the tall track and the sticky stage of a pinned section (height from `--tabs`, one `--stretch` of 130vh per tab weight) |
| `.copy` + `data-copy` in a `data-copy-root` | a copy button; it copies the root's `.t-cmd` lines (or `data-copy-text`) |
| `data-reveal` | the element's children arrive in reading order when it comes into view |
| `data-rise` | the element rises in once when it comes into view |
| `.icon` | a sprite glyph (`assets/icons.svg#i-<Name>`) stroked in the current colour |
| `.visually-hidden`, `.dim`, `kbd` | hidden but read, the grey text colour, a key cap |
| `.hero-blinds`, `.footer-blinds` (+ `.is-on`) | the WebGL blinds' hosts and their fade masks |
| `[data-hug-target]` | what an avatar holds (below) |
| `.brand-avatar`, `.brand-name` | the nav brand's 24px avatar host and its word |

### Shared rules a section relies on

1. **One lockup for pinned sections: head, tablist, frame.** At every width
   a pinned feature section (`.section-pinned .switcher`) puts its tablist
   under the section title (`--tabs-gap` below it, in DOM order), then the
   frame below the avatar room (`--av-room`, defaulting to `--lockup-room`,
   104px). Every pinned section shares `--lockup-room` and `--lockup-tabs`
   (`--tabs-gap` + 44px) in `--chrome`, so every frame takes the same width at
   a given screen size (930 by 581 at 1440 by 900) and tabbed sections share
   one vertical lockup without jumping between sections. The avatar on the
   frame's top edge fits in `--av-room` (its painted height over the edge plus
   room to the tablist, or to the heading in a section with no tablist). A
   section may set its own `--av-room` on its root only to make the room
   smaller, or as a phone value; a larger one shrinks that section's frame
   (`--chrome` takes the larger of the lockup and the section's room plus its
   tablist). With no script the gap over the frame is `--tabs-gap` under a
   tablist and `--head-gap` without one. The frame's width (`--film-w`) is what
   the column leaves in one screen after the nav, the heading (`--head-h`) and
   `--chrome`.
   A `.section-head h2` wraps with `text-wrap: pretty` and its `.dim` phrase
   balances inside itself (balance on the whole h2 under 371px).
2. **Hug targets.** `[data-hug-target]` is `position: relative` and
   `overflow: visible` (the rule wins over a section's single-class
   `overflow`), so a front hug's fur is never clipped. Put the attribute only
   on an element whose own clipping you do not need. **On a feature frame the
   hug wrapper is the `.frame` element** (the `.switcher-frame` around
   `.frame-view`): for a stage it has no padding and no border, so its box is
   exactly the capture's, and it does not clip, while `.frame-view` inside it
   clips the capture to its 14px corners. Put the avatar host in `.frame`,
   after `.frame-view`, never inside `.frame-view`. On a card, the card is the
   target. The facts card (`.facts`) clips its cells; the private avatar's
   target is the "0" cell, which it never crosses. Layering (behind or in
   front of the target) is the kit's; a target with a fill of its own that
   forms a stacking context (an `opacity` or `transform` mid-arrival, an
   `isolation`) puts a `z-index: -1` host above that fill, so keep a behind
   hug's target free of those, or ask the kit how it layers.
3. **The focus ring.** Every control keeps today's ring: `:focus-visible`,
   2px `--accent`, 3px offset. A new control (`role="slider"`,
   `role="radio"`, `input`, `select`, `textarea`) gets 2px `--accent-text`
   with 2px offset. Both clear 3:1 on black in all eight accents. Never
   remove a ring without putting one of these back.
4. **The footer clips.** `body > footer` is `overflow: clip`: the giant's fur
   may run past the viewport's sides and bottom only there, so nothing
   scrolls sideways at 375, 768, 1440 or 1920. The footer's sheet never sets
   another `overflow` on the footer.
5. **The nav comes and goes.** It slides in when `#edit` pins and slides out
   again when the footer's top reaches 64px from the viewport's top (main.js,
   `showNav`): the last screen is the footer alone.
6. **The nav brand.** `<a class="brand">` holds `<span class="avatar
   brand-avatar" data-avatar="brand" … data-size="24">` with today's
   `assets/brand/mark.svg` inside (shown without script; the kit replaces it)
   and `<span class="brand-name">Dezzi</span>` (hidden under 480px). The kit
   blinks the avatar when the link is pointed at.

Tokens: colours (`--bg`, `--raised`, `--line`, `--line-strong`, `--text`,
`--text-2`, `--text-3`, `--accent`, `--accent-text`, `--accent-fill`,
`--accent-on`, `--accent-glow`, `--add`), type (`--font`, `--display`, `--mono`), layout
(`--wrap`, `--wrap-wide`, `--gutter`, `--section`, `--visual`, `--head-gap`,
`--tabs-gap`), shape (`--radius-control`, `--radius-shot`, `--frame-inset`,
`--radius-frame`), `--frost`, and the eases `--ease-out`, `--ease-in-out`,
`--ease-hover`. `DESIGN.md` is the rule book for their values; its tests read
every sheet `index.html` links, in order.

Cascade: section sheets load after `styles.css`, in page order. A section rule
that ties with a shared rule on specificity wins, so give a shared override
inside your section a selector that starts with `#<id>`, and keep a
reduced-motion or no-script override of your own rules in your own sheet,
after the rule it overrides.

## 5. Breakpoints

| Query | Used for |
| --- | --- |
| `max-width: 1000px` | the footer's band stacks on one left edge |
| `max-width: 699.98px` (700px) | phones: the avatars' `data-size-sm` and each section's smaller `--av-room`; `#mac`'s smaller gap. Write a section's own phone rules at this width too |
| `max-width: 900px` | the facts go to two columns |
| `max-width: 860px` | Get started, the ways and the end card go to one column |
| `max-width: 760px` | the hero's caption room shrinks |
| `max-width: 640px` | phone: the tab row spans the frame; the hero's headline breaks differently |
| `max-width: 480px`, `360px` | the nav drops the brand's name, then the GitHub label |
| `max-width: 420px` | tighter card padding |
| `max-height: 520px and min-width: 560px` | a phone on its side: smaller heading and tabs in pinned sections |
| `hover: hover and pointer: fine` | hover effects; `ctx.finePointer` in script |
| `prefers-reduced-motion: reduce` | nothing pins or loops; every scene rests in its final frame |
| script: a stack under 700px wide | the hero's narrower pose |

The browser checks run at 375, 768, 1440 and 1920 wide.

## 6. How stages load

A stage is `stages/<name>.js` (+ `.css`), with the contract in
`stages/README.md`: `meta`, and `mount(root)` returning `set`, `play`, `pause`,
`destroy`. In the section's markup:

```html
<div class="frame-view" id="agent-view" role="tabpanel" …>
  <img class="stage-poster" src="assets/shots/stages/agent-poster.webp" … loading="lazy">
  <div class="stage" data-stage="agent" role="img" aria-label="…"></div>
</div>
```

Your `setup` calls `ctx.stage(stageRoot)` (and `ctx.tabs(track)` if it is a
pinned tab track, which then sets the beats for you). The stage module, the
kit's `stagekit.css` and `look-dezzi.css`, and the stage's own sheet load then;
the poster stays until all of them have applied. Without script the poster is
all there is. Check a stage alone in `stages/preview.html?stage=<name>`.
`check.mjs` fails if a `data-stage` names a file that does not exist or does
not export `mount`.

## 7. How the hero hands over to Design like Figma

The shared part lives in `js/top.js`, the hero's script. `#edit` starts under
the hero's last 160vh (`css/edit.css`: `margin-top: -160vh`, and its track is
`160vh` taller), so its stage pins while the hero's mock lands. The hero:

- measures where `#edit-view` sits once `#edit [data-tabs]` pins, and flies
  its mock straight into that rect (`measure()`);
- over the track's lead-in (`data-lead="60"`, in vh), fades `#edit`'s
  `.section-head` and `.switcher-tabs` in, brings the picture inside
  `#edit-view`'s `.frame` up under the landed mock (the frame's children
  other than the avatar host fade, not the `.frame`), then fades the mock
  away (`handOff()`);
- walks its avatar to the edit host's `data-at` and swaps the two hosts by
  `#edit[data-await-avatar]`, which it sets from its first scene frame (a
  page loaded below the hero never sets it);
- toggles `.is-waiting` on the track until then, which hides the stage
  (`css/edit.css`).

`js/edit.js` calls `ctx.measure()` once its stage has swapped in, because the
frame's height is the stage's from then on. So `#edit` must keep: the
ids `edit` and `edit-view`, `data-tabs` and `data-lead` on the track, the
`.section-head` and `.switcher-tabs` in it, `#edit-view` inside a `.frame`, and
an edit stage drawn on the same 1600x1000 capture at 16:10, so the picture
continues. A change to any of these is a change to `js/top.js` too.

The nav slides in when `#edit` reaches the top and leaves once the footer's
top is within its 64px (`main.js`).

## 8. Look at the page

```sh
node serve.mjs --port <port>      # from site/
```

- The whole page: `http://127.0.0.1:<port>/`.
- A stage alone: `http://127.0.0.1:<port>/stages/preview.html?stage=<name>`.
- The avatar kit's lab: `http://127.0.0.1:<port>/avatar/lab.html`.
- The page asks GitHub for its star count wherever it is served. A headless
  script answers in GitHub's place (`answerForGitHub` in `check.mjs`), so its
  loads do not spend the 60-an-hour limit.

## 9. How the budget is counted

`node check.mjs --only static` counts as the first view every file
`index.html` references and every file those import with a literal address,
`import("./x.js")` included: `index.html`, `styles.css`, every `css/<id>.css`,
`main.js`, `js/core.js`, `js/top.js`, `avatar/index.js`, the kit's three
modules (`index.html` modulepreloads them: the hero's avatar needs them at
load), `backgrounds.js`. html + css + js must stay under 240 KB (it was
180 KB until the kit joined the first view; it was 238.7 KB then). Keep
markup and sheets lean, and put behavior in the lazy `js/<id>.js`.

Each change pays for its own growth: a change that adds bytes to the first view
removes as many from the same section's counted files (comments, dead rules, a
rule that can move into the lazy script), and never raises the limit. Keep the
total at 238 KB or less, so the next fix has 2 KB of room. In review round 2
the frame trimmed `styles.css`, `js/core.js`, `main.js` and `backgrounds.js`
by 8.4 KB, from 240.9 KB to about 233.5 KB.

A module imported with a computed address is not counted: every
`js/<id>.js` but the hero's, `js/stages.js` (named in `LAZY_RUNTIME` in
`main.js`), and every stage. Your section's script is therefore free of the
budget, and so is anything it imports. Your section's CSS and markup are
counted (they are in `index.html`'s head and body). Because a computed address
is not followed, `check.mjs` checks instead that every section has
`js/<id>.js` exporting `setup`, that each `LAZY_RUNTIME` file exports the
function it names, and that every stage file exists and exports `mount`.

## 10. What a section must not touch

- A section changes its own element in `index.html`, its `css/<id>.css`, its
  `js/<id>.js` and its stage's files.
- A shared need (a new token, a new `ctx` field) goes into `styles.css`,
  `main.js`, `js/core.js` or `js/stages.js` as a change of its own, never as a
  copy inside one section.
- Not `avatar/**` from a section: use the markup contract and
  `ctx.avatar(name)`.
- Keep the section's id and its place in the page; the nav's anchors and the
  hero's hand-off depend on them.
- The get-started commands are the app's install commands
  (`test/get-started-cases.mjs`), and no caption text goes under a feature
  visual (`check.mjs`).

Before you say a change works, from `site/`:

```sh
node check.mjs --only static && npm test
```
