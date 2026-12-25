---
version: alpha
name: Dezzi landing page
description: "A pure-black marketing page where the headline, the real product captures and the furry Dezzi avatar carry the color. One accent at a time (the product's own eight, Indigo on every load), Instrument Sans headlines over an Inter body, solid accent pills that turn headline words into objects, frosted shadowless chrome, and an avatar in every section that hugs its capture or card. Every value below is copied from the page's stylesheets, which stay the source of truth."
colors:
  primary: "#798cff"
  primary-text: "#90a3ff"
  primary-fill: "#4a5df9"
  primary-on: "#fff"
  primary-glow: "rgb(121 140 255 / 0.18)"
  canvas: "#000"
  line: "rgb(255 255 255 / 0.08)"
  line-strong: "rgb(255 255 255 / 0.14)"
  ink: "#fafafa"
  ink-2: "#a1a1aa"
  ink-3: "#8a8a93"
  add: "#7ee2a8"
  white: "#fff"
  on-white: "#0b0b0b"
  pill: "#141c3d"
  pill-hover: "#1b2555"
  pill-active: "#222d6d"
  nav-frost: "rgb(0 0 0 / 0.74)"
typography:
  display:
    fontFamily: '"Instrument Sans", "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif'
    fontSize: 68px
    fontWeight: 500
    lineHeight: 1.24
    letterSpacing: -0.035em
  headline:
    fontFamily: '"Instrument Sans", "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif'
    fontSize: 50px
    fontWeight: 500
    lineHeight: 1.1
    letterSpacing: -0.03em
  stat:
    fontFamily: '"Instrument Sans", "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif'
    fontSize: 44px
    fontWeight: 500
    lineHeight: 1.1
    letterSpacing: -0.03em
  card-title:
    fontFamily: '"Instrument Sans", "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif'
    fontSize: 19px
    fontWeight: 600
    letterSpacing: -0.015em
  body:
    fontFamily: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif'
    fontSize: 16px
    lineHeight: 1.625
    fontFeature: "\"cv11\", \"ss01\""
  body-sm:
    fontFamily: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif'
    fontSize: 14px
    lineHeight: 1.5
  button:
    fontFamily: '"Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif'
    fontSize: 15px
    fontWeight: 500
    lineHeight: 1
    letterSpacing: -0.01em
rounded:
  control: 10px
  shot: 14px
  frame: 20px
  tweak: 8px
  wheel-frame: 6px
  thumb: 4px
  pill: 0.22em
spacing:
  wrap: 1120px
  wrap-wide: 1240px
  gutter: "clamp(20px, 4vw, 40px)"
  section: "clamp(96px, 12vw, 152px)"
  frame-inset: 6px
  tweak-inset: 4px
components:
  page:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink}"
    typography: "{typography.body}"
  page-secondary-text:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink-2}"
    typography: "{typography.body-sm}"
  page-dim-text:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.ink-3}"
  accent-word:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.primary-text}"
  success-mark:
    backgroundColor: "{colors.canvas}"
    textColor: "{colors.add}"
  hero-headline:
    textColor: "{colors.ink}"
    typography: "{typography.display}"
  section-headline:
    textColor: "{colors.ink}"
    typography: "{typography.headline}"
  fact:
    typography: "{typography.stat}"
  hero-pill:
    backgroundColor: "{colors.pill}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
  hero-pill-hover:
    backgroundColor: "{colors.pill-hover}"
    textColor: "{colors.ink}"
  hero-pill-active:
    backgroundColor: "{colors.pill-active}"
    textColor: "{colors.ink}"
  nav:
    backgroundColor: "{colors.nav-frost}"
    textColor: "{colors.ink}"
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.on-white}"
    typography: "{typography.button}"
    rounded: "{rounded.control}"
    height: 44px
  button-primary-hover:
    backgroundColor: "{colors.white}"
    textColor: "{colors.on-white}"
  button-secondary:
    textColor: "{colors.ink}"
    typography: "{typography.button}"
    rounded: "{rounded.control}"
    height: 44px
  get-started-card:
    typography: "{typography.card-title}"
    rounded: "{rounded.frame}"
    padding: 28px
  product-shot:
    rounded: "{rounded.shot}"
  color-wheel:
    height: 40px
    rounded: "{rounded.tweak}"
  color-wheel-frame:
    backgroundColor: "{colors.primary}"
    width: 24px
    rounded: "{rounded.wheel-frame}"
  slider-track:
    height: 40px
    rounded: "{rounded.tweak}"
  slider-fill:
    backgroundColor: "{colors.primary-fill}"
  slider-thumb:
    backgroundColor: "{colors.white}"
    width: 24px
    height: 32px
    rounded: "{rounded.thumb}"
---

# Dezzi landing page

Rules for the marketing page in this repository. The editor's rules live in
`DESIGN.md` in phil8-li/dezzi; this page copies only the editor's eight accents
(Indigo first), its avatar generator and its captures, and is otherwise
independent of it.

`styles.css` and the section sheets it is followed by (`css/<id>.css`, linked
from `index.html` in page order) are the source of truth. The frontmatter copies
them; if the two disagree, the stylesheet wins and this file is stale. A newer
rule replaces the older line in place, so the file never holds two answers for
one property.

Sources: "Phil, <date>" is the owner's decision. "Phil, 2026-12-08 (redesign
request)" quotes his redesign request. "the direction, 2026-12-08; not reviewed
by Phil" is a decision the redesign's build made (its direction, lanes and
review rounds), which waits for his review. "changed by the redesign on
2026-12-08; waits for Phil's word" marks a rule of his that the redesign edited
without his say.

## Overview

The page sells a visual editor by showing it. The canvas is pure black, so the
headline, the real captures of today's editor and the avatar carry the page. The
avatar is the product's own pointer come alive: each section shows it in the
mood it has at that moment in the product, holding that section's capture or
card. Each section teaches one capability on top of the hero's promise, and the
explanation lives inside the picture. The last screen lets the visitor select
the giant avatar like a layer and restyle it, which is the product's promise on
the page itself. The tone is calm and technical: one accent at a time,
sans-serif headlines, frosted chrome with no shadows, and motion that moves as
one continuous camera.

Sections, in order: the hero (`top`), Design like Figma (`edit`), the design
system (`system`), the board (`canvas`), Notes (`notes`), the agent (`agent`),
privacy (`private`), get started (`start`), contribute (`contribute`) and the
footer (`footer`).

## Colors

Source: `styles.css` `:root`, `.btn-primary`, `.nav`; the hero's pill in
`css/top.css`.

- **Canvas (`canvas` #000):** pure black, no tint, no ambient light.
- **Accent (`primary`, `primary-fill`, `primary-text`, `primary-on`):** the only
  hue the page adds, as `--accent`, `--accent-fill`, `--accent-text` and
  `--accent-on`. The tokens hold Indigo, the accent every load starts in; the
  footer's Color can switch all four to another of the product's eight accents.
  `primary-glow` is the no-WebGL fallback glow behind the hero; with WebGL the
  blinds replace it.
- **Ink (`ink` #fafafa, `ink-2` #a1a1aa, `ink-3` #8a8a93):** text, secondary
  text, dim text.
- **Lines (`line`, `line-strong`):** white at 8% and 14% for card and control
  edges.
- **Pill (`pill` #141c3d):** the hero's interactive cycling pill, opaque:
  `color-mix(in oklab, var(--accent-fill) 28%, #050505)` with a 1px accent
  hairline ring. Hover takes 38% (`pill-hover`), press 48% (`pill-active`).
- **`add` #7ee2a8:** success marks only (a copied command, an "ok" line).
- **Avatar tones:** eleven `--de-av-*` properties that `applyAccent`
  (`avatar/index.js`) sets from the current accent; no sheet sets an avatar
  color by hand.

## Typography

Source: `styles.css` (faces, stacks, body, h1, h2), `css/private.css` (facts),
`css/start.css` (card titles).

Headlines are Instrument Sans; the body is Inter with `cv11` and `ss01`. Display
sizes are fluid in the stylesheet; the tokens hold the maximum:

| Token | CSS size |
| --- | --- |
| display (h1) | `clamp(34px, 5.4vw, 68px)` |
| headline (h2) | `clamp(30px, 3.6vw, 50px)` |
| stat | `clamp(30px, 3.6vw, 44px)` |

Hedvig Letters Serif is loaded only by the feature stages, for the demo app's
headline (the app's own font), never for the page's voice. Stage units use
Inter 12px, as the captured editor does.

## Layout

Source: `styles.css` `:root`, `.section-pinned`, `.js .tabs-stage`.

Content sits in a 1120px wrap (1240px wide), with a fluid gutter
(`clamp(20px, 4vw, 40px)`) and fluid section padding
(`clamp(96px, 12vw, 152px)`). The five feature sections (edit, system, canvas,
notes, agent) are pinned: each scrolls one `--stretch` (130vh) per tab weight.
The section order and what each section holds are rules; see Do's and Don'ts,
Story and Layout.

## Elevation & Depth

The page is flat. Depth comes from the product captures, frosted glass
(`--frost: blur(18px) saturate(1.6)`) on the nav and the footer's inspector, and
the avatars' fur, never from shadows on chrome. The primary button glows on
hover outside the nav (`0 8px 28px -10px rgb(255 255 255 / 0.5)`); inside the
nav it does not. The footer's inspector floats over the giant avatar and is the
one panel with a soft drop shadow.

## Shapes

Source: `styles.css` `:root`; the footer inspector in `css/footer.css`.

- `control` 10px: buttons. `shot` 14px: product shots. `frame` 20px: a framed
  shot or card, equal to `shot` plus the 6px `frame-inset`, so the two corners
  are concentric.
- `tweak` 8px, `wheel-frame` 6px, and `thumb` 4px: the footer inspector's wheel
  and sliders. The thumb is inset 4px, so its corner runs parallel to the
  track's.
- `pill` 0.22em: the hero cycling pill's corner radius.

## Components

- **Hero brand and pill:** see Do's and Don'ts, Expression, for the geometry
  and behavior; tokens give the colors and corner radius.
- **Buttons:** 44px tall, 18px side padding, `control` corners, 15px Inter 500.
  Primary is white on near-black ink; secondary is a `line-strong` outline on a
  3% white fill. Pressed, a button sinks to 96%.
- **Nav:** frosted `nav-frost` fill with no shadow or rule below it.
- **Cards:** the get-started and contribute cards share one card (see Layout
  rules); the facts card keeps its own seams.
- **Footer inspector:** a 40px color wheel of 24px swatches under a fixed frame,
  and 40px sliders with a 24 × 32 thumb. The slider fill is a gradient from
  `primary-fill` to `primary`; the token holds its first stop.
- **Avatar:** one empty host per avatar, grown by `avatar/` (see Do's and
  Don'ts, Avatar).
- **Motion** (`styles.css` `:root`): `--ease-out` cubic-bezier(0.23, 1, 0.32, 1),
  `--ease-in-out` cubic-bezier(0.77, 0, 0.175, 1), `--ease-hover`
  cubic-bezier(0.4, 0, 0.2, 1). Under reduced motion, or without script or
  WebGL, every scene rests in its final frame (`AGENTS.md`).

## Do's and Don'ts

Each rule: the property, its value or constraint, where it applies, who set it,
and the check that enforces it when one exists. A check named here runs in this
repository; measurements the redesign took with scripts outside it are not
listed.

### Color

- Accent: the page's accent is one of the product's eight accents (Indigo, Red, Orange, Yellow, Green, Teal, Violet, Pink, in that order), each with its dark-theme roles copied from the app (`--accent` ring, `--accent-fill` fill, `--accent-on` the ink on the fill, `--accent-text` text; `ACCENTS` in js/core.js, from the app's `src/core/accent-colors.ts` and `ACCENT_SETS` in `src/core/tokens.ts`). Every load starts in Indigo (#798cff, #4a5df9, #fff, #90a3ff) and nothing is stored. Tinted light, glows and WebGL backgrounds use these tokens, never an effect's stock palette; white light is fine. Only the footer's Color changes the accent: through `ctx.accent.set` it repaints the page and every avatar (the `accent` event and the avatars' tone properties), and it offers only the eight accents. Scope: styles.css `:root`, js/core.js, js/footer.js. Source: Phil, 2026-10-04 (indigo is Dezzi's color); Phil, 2026-10-06 (the inspector may retint the page); the eight accents and the avatars: Phil, 2026-12-08 (redesign request: "I want you to design that for our avatar as well"). Check: `npm test` (Indigo tokens); `node check.mjs --only static` ("backgrounds use the accent colours").
- Text or a glyph on `--accent-fill` uses `--accent-on`, never a fixed #fff: white fails on the orange, yellow, green and teal fills (they take #0c1014). Scope: every sheet. Source: the direction, 2026-12-08; not reviewed by Phil (the app's `ACCENT_SETS` `on`). Check: `grep -c "#fff" css/contribute.css` is 0.
- Canvas: the page is pure black (`--bg` #000) with no tinted ambient light or section glows; neutral surfaces carry no blue cast. Color comes from the product shots, the hero's accent word and pill, the WebGL blinds in the hero and footer, and the avatars, one accent at a time. No light rays: the hero has `HERO_BLINDS` at strength 0.2, and the footer has `BLINDS_FRAGMENT` gradient blinds with a pointer-following spotlight behind `.footer-stage`. Scope: styles.css, css/footer.css, backgrounds.js. Source: Phil, 2026-10-06; avatars: Phil, 2026-12-08; footer blinds restored: Phil, 2026-12-09.

### Type

- Headlines are sans serif throughout, both phrases (Instrument Sans); no serif or italic voice in section headers. Scope: index.html h1, h2. Source: Phil, 2026-10-06.
- Section heads: every section header uses one consistent ink style (`--text` #fafafa across both phrases, no `.dim` dimming). A two-phrase heading keeps to one line on a desktop screen (`.section-head` may run past the column to `--wrap-wide` inside the gutters); where it wraps, it breaks between its phrases (`.head-sub` is `inline-block` and moves down whole), with `text-wrap: pretty`, so the first phrase keeps its last word; under 371px the whole h2 balances. Scope: index.html, styles.css `.section-head`. Source: Phil, 2026-12-09 ("use a consistent text style for the section header. apply it consistently across sections").
- Card and fact paragraphs (`.facts dd`, `.path-lead`, `.way p`) use `text-wrap: pretty`; a command line (`.t-cmd`) uses `text-wrap: balance`, so a long command breaks at its space and the clone URL never breaks inside "phil8-li"; at 420px and under the command block is 12px with 16px right padding and the copy button's room is a 26px × 1lh float on line one only. Scope: css/private.css, css/start.css, css/contribute.css. Source: the direction, 2026-12-08; not reviewed by Phil.

### Layout

- Pinned feature sections: one lockup at every width: the head, then its tablist (`--tabs-gap` under the head, matching DOM order), then the frame below the avatar room (`--lockup-room` 104px, or the section's `--av-room`). Every pinned section shares `--lockup-room` and `--lockup-tabs` in `--chrome`, so every frame has the same size at a given screen (930 by 581 at x 255 at 1440 by 900; tabbed sections also share one vertical position, while `#canvas` has no tablist and centers its head and frame cleanly); a section's own `--av-room` may differ only where its avatar needs it (edit 107px, system 76px, canvas 88px, notes 84px, agent 104px under 700px; canvas `--tabs-gap` + 94px wide; agent 136px on a phone on its side), and an avatar that needs more room shrinks, not the frame. Scope: styles.css `.section-pinned`, css/<id>.css. Source: Phil, 2026-12-09 ("the tabs should be placed under the section title, make this change consistently across all sections").
- Pinned frame width: `--film-w` is what one screen leaves after the nav, the heading (`--head-h`), the avatar room, the tablist (`--tabs-h`) and 24px, capped by `--wrap` and the viewport, so every pinned column fits 1280×720 through 1920×1080. Scope: styles.css `.js .tabs-stage`. Source: the direction, 2026-12-08; not reviewed by Phil.
- Avatar room over a frame: a section whose avatar rises above its frame's top edge keeps its tablist (or heading when there are no tabs) at least 8px clear of the fur at 1440, 768, 390 and 844×390, by its own room, scoped to `.js` (no avatar draws without script, where the gap is `--tabs-gap` under tabs and `--head-gap` without tabs). Scope: css/<id>.css. Source: the direction, 2026-12-08; updated for tabs under title: Phil, 2026-12-09.
- A hug target (`[data-hug-target]`) is `position: relative` and never clips its avatar (`overflow: visible`). On a feature frame the target is `.frame` (the capture's own box), never the clipping `.frame-view`; the avatar host goes in `.frame` after `.frame-view`. The footer alone is `overflow: clip` (`body > footer[data-hug-target][data-hug-target]` in styles.css), the only place the giant's fur may pass the viewport's edges. Scope: styles.css, every section with an avatar. Source: the direction, 2026-12-08; not reviewed by Phil. Check: `node check.mjs` ("no horizontal overflow" at 375, 768, 1440 and 1920).
- One card: the get-started and contribute cards share one card: 1px `--line` ring, `--radius-frame` corners, `rgb(255 255 255 / 0.02)` fill, 28px padding (20px at 420px and under). The facts card keeps its 1px seams and 24px cells. Scope: css/start.css `.path`, css/contribute.css `.way`. Source: the direction, 2026-12-08; not reviewed by Phil.

### Expression

- Hero headline and cycling pill: "Dezzi" sits inline as plain display type in `--accent-text` (`.hero-brand`, no pill and no duplicate mini avatar above the mockup's hero avatar). One interactive typographic pill (`button.token`, no icon sticker tile) cycles real alternatives (vibe-coded, React, Angular, HTML) on its own every 2.6 s and on click, pauses on hover or focus, and stays still under reduced motion. The pill is opaque (`--pill`: `color-mix(in oklab, var(--accent-fill) 28%, #050505)`) with a subtle 1px accent hairline ring (`color-mix(in srgb, var(--accent) 34%, transparent)`), `0.22em` corners, `0.34em` horizontal padding, and `h1` line height `1.24`. Hard line breaks keep a new word from rewrapping earlier lines: only the line holding the token moves. Scope: index.html h1, css/top.css, js/top.js `KINDS`. Source: Phil, 2026-12-09 (redesign feedback: remove redundant Dezzi avatar in pill; keep pill and hero text simple and elegant).
- The hero is the headline, its action pair (primary Download for Mac button and secondary Browser & CLI button directly below `<h1>`, lifting and fading with `.hero-copy` on scroll) and the mockup, with the avatar holding the mockup's top edge: no nav over it, no controls on the mockup (the avatar is decoration: aria-hidden, no Tab stop). The nav slides in when Design like Figma pins, leaves again once the footer's top is within its 64px (so the last screen is the footer alone), and holds, in order, the brand (the 24px live idle avatar, `data-avatar="brand"`, with `assets/brand/mark.svg` for no script, and "Dezzi", hidden under 480px; it blinks once when pointed at), Get started as a text link, GitHub as a secondary button (`.nav-gh`), and Download for Mac as the primary button at the far right (`.nav-dl`, shortened to "Download" at 640px and under). Every Mac download button uses the direct GitHub Release `.dmg` URL (`https://github.com/phil8-li/dezzi/releases/latest/download/Dezzi-for-Mac.dmg`) with a generic download glyph (`#dl`, never the Apple trademark logo) as its zero-JS fallback and enriches live from GitHub's latest release API (`.dmg`, else `.zip`, showing the release tag only when an asset exists; cached in `sessionStorage` under `"dezzi:release"`). Scope: index.html, main.js `showNav` and `loadRelease`, styles.css `.brand-avatar`, `.nav-gh`, `.nav-dl`, css/top.css `.hero-actions`. Source: Phil, 2026-10-06; updated 2026-12-07 for the Dezzi rename; the avatar on the mockup: Phil, 2026-12-08; Download for Mac hero and nav CTAs: Phil, 2026-12-14 ("include a download mac app button on the landing page", superseding the 2026-10-06 "no buttons under the headline" rule).
- The nav has no shadow: no box-shadow, drop shadow, or dark fade below the bar (its frosted fill stops at the bar's edge), and its buttons do not glow on hover. Scope: styles.css `.nav`. Source: Phil, 2026-10-06.
- Try it on this page: the footer's giant avatar is selected like a layer (a 1.25px `--accent` outline around its drawn strands plus 8px, four 7px white handles with an accent ring, the tag "Avatar" in `--accent-fill` with `--accent-on` text 8px above the top-left corner) and a 264px inspector restyles it: Color (the product's eight accents, Indigo first, on graphicalui.com's wheel: touching 24px swatches dragged under a fixed frame, 40px tall with 8px corners, wrapping around; a range input for keys), Size (480–960px, 240–480 under 700px: a transform while it moves, the coat regrown 150ms after) and Mood (six 32px faces, idle, happy, think, wink, oops, sleep, as radios; arrow keys move the pick). Sliders match the wheel: a 40px track with 8px corners and a 24 by 32 thumb inset 4px (6px corners), the value under the pointer. Nothing is kept: a reload is Indigo, the default size, idle. Scope: index.html footer, css/footer.css, js/footer.js. Source: Phil, 2026-10-06 (the wheel and the sliders); the avatar, the eight accents and Mood: Phil, 2026-12-08 (redesign request: "people can change the colors and sizes, and also use that as a way to showcase the capability of our app"). Check: `npm test` (tweak track, thumb, wheel frame).
- Mood picker faces: each 32px face is centered in its 37×40 cell by its drawn ink, marks included (a per-face `translate`), never by its box; every mark stays at least 3px inside the row; redo the offsets when the kit's drawing or marks change. Scope: css/footer.css `.mood [data-avatar="pick-*"]`. Source: the direction, 2026-12-08; not reviewed by Phil.
- The footer is the last screen: the interactive giant-avatar stage (`.footer-stage`, `z-index: 4`, `min-height: 672px`, `pointer-events: none` with `visiblePainted` hit-testing on the giant's coat path: the 880px avatar selected like a layer with a faded vertical selection frame and crisp top-left `Avatar` tag, plus its inspector beside the selection) layers on top of the footer menu (`.footer-band`, `z-index: 2`, transparent with a vertical readability scrim, no `border-top`, no `.footer-brand` link, holding the promise "Edit your running app like a Figma file.", the `.footer-actions` pair of primary Download for Mac and secondary GitHub (stacked in a column above 1120px so they stay well left of the giant avatar's selection frame, side-by-side at 1120px and under), and three link columns Use it, Project, Help; no `.footer-small` legal line), both over the seamless WebGL gradient blinds (`.footer-blinds`, fading from black over `--rise` with a pointer-following spotlight that retints live with the accent). Wide (`> 1120px`), the footer is `max(100vh, 932px)` tall and `.footer-band` uses an asymmetric 3-column layout around the giant's sweeping tail and arched right wing so the avatar overlaps the band cleanly with zero blocked links or text; at 1120px and under the inspector sits centered above the giant's tag (440px under 700px) and `.footer-stage` fades softly into the stacked menu below. Scope: index.html footer, css/footer.css, js/footer.js, backgrounds.js. Source: Phil, 2026-10-06; bottom menu with parallax: Phil, 2026-12-08; gradient blinds restored, `.footer-small` removed, integrated scrim, `.footer-brand` removed, and foreground offset giant avatar: Phil, 2026-12-09; Download for Mac + GitHub footer CTA pair: Phil, 2026-12-14. Check: `node check.mjs` ("footer avatar frame clears .footer-actions").
- The footer uses linear three-layer scroll parallax as `#footer` enters the viewport (`p` from 0 to 1, settling to 0px at the bottom of the page): the giant avatar and its selection frame glide diagonally in front (`z-index: 4`, vertical and horizontal offset), the inspector floats at mid-depth, and `.footer-band` tracks on the calmer plane behind (`z-index: 2`). With reduced motion all three layers rest at 0px parallax from the first frame. Scope: js/footer.js. Source: Phil, 2026-12-08; updated for foreground diagonal offset and `.footer-brand` removal: Phil, 2026-12-09.

### Story

- Section order: after the hero comes Design like Figma, then the design system, then the board, then working with an agent (Notes, then the agent), then privacy, get started, and contribute. Each section teaches one more capability on top of the hero's promise; there is no section between the hero and Design like Figma, and no standalone `#mac` section (Mac app install lives in Get started). Scope: index.html. Source: Phil, 2026-10-05; `#mac` removed: Phil, 2026-12-09.
- A tabbed section only holds tabs that prove its headline. A feature that serves another section's promise moves there (the agent's options live in the agent section as Pick; pinning notes moved to Notes); one that serves none is cut (Shortcuts, Responsive, Light theme, Live preview and, on 2026-11-03, Hide Design Layer left Design like Figma). Design like Figma holds Direct edit, Spacing, Color and Rulers: Align is not shown, and Measure is the end of the Rulers beat (⌥ held over the subtitle), not a beat of its own; design options as switches (the old Compare) are not shown. Scope: index.html. Source: Phil, 2026-10-05; changed by the redesign on 2026-12-08; waits for Phil's word.
- Headlines name the value plainly; no contrast phrases that need decoding ("Not ours" was cut). Scope: index.html. Source: Phil, 2026-10-05.
- Explanations live inside the visual, never as text beneath it: the stage draws the key, gesture or outcome itself (a keycap where it is pressed, a cursor on what it clicks, a note pinned where it applies, a satellite for what the agent receives). No caption line under a frame. Each beat holds one stretch of pinned scroll (`--stretch`, 130vh; it was 55vh, then 90vh, on 2026-11-03, when Phil could still scroll past the gestures) and a beat whose gesture needs reading time takes more (`data-weights` on the tablist: edit 1.5 1.5 1 1, system 1.5 1.5 1, notes 1.5 1 1, agent 1 1.5 1 1; the canvas stage has no tabs: Board 1.5, Live 1, `data-stage-stretches="2.5"`), so a fast scroll does not skip the moment. A pinned track with no tabs starts its first beat the moment its stage pins. Scope: every feature section in index.html. Source: Phil, 2026-10-05 (said twice); the weights changed by the redesign on 2026-12-08 (Align 2 left with Align); waits for Phil's word. Check: `node check.mjs --only static` ("no caption text under a feature visual").
- Direct edit types for real: the double-click plus `⌘A` selects the entire headline line ("BIG-PICTURE MIND,"), then each letter of the replacement ("STRATEGIC VISION,", matching the original meaning and width) lands one at a time with a caret in the demo app's own uppercase sans. No crossfade between before and after pictures stands in for typing. Scope: index.html `#edit`, stages/edit.js. Source: Phil, 2026-10-05; full-line designer copy example: Phil, 2026-12-09.
- Transitions are one continuous move: the hero's mock lands straight on Design like Figma's stage (no hold, no bigger-then-shrink step), which is the same capture at the same rect, so the picture never changes; only the mock's rim fades away. In the design-system stage the inspector's lifted panel stays in place and only its content swaps per tab; there is no camera. Scope: index.html, js/top.js (`measure`, `handOff`), stages/edit.js, stages/system.js. Source: Phil, 2026-10-05 (said three times); the stage medium, 2026-11-02.
- Hero to edit: over the landing's q 0.02–0.34 (synchronized with `TURN`), the hero avatar glides smoothly along the top edge from 50% to the edit host's `data-at` and scales live to match the edit host's exact painted fur width on one `--ease-in-out` curve, keeping its paws planted on the edge (`show = 1`) throughout; over f 0.56–0.78 of `#edit`'s lead-in, the edit host dissolves smoothly in on top of the landed hero host (no hard cut, no alpha dip, no size pop), then the hero host hides. The hand-off fades `.frame`'s picture, never the `.frame`. Reduced motion: no walk and no swap; each picture keeps its own avatar. Scope: js/top.js (`hold`, `swap`, `handOff`, `GLIDE`, `XFADE`). Source: Phil, 2026-12-08 ("the avatar scroll transition between the hero section and 'Design like Figma. On the real thing.' section is not very smooth").
- Get started: the two cards are twins. Each opens on a picture of one width (250px) and similar height (about 90px and 66px): for In your browser, a browser window kept simple (window buttons and a `localhost:3000` tab; inside, an empty page with a dashed "Your app" placeholder that turns into Dezzi's solid accent outline as the section arrives, no other content); for As a Mac app, only the Dock: Figma, Sketch, Dezzi (third) and Terminal. Then a title, one line and the commands; As a Mac app places a full-width primary Download for Mac button (`.path-dl`) and a one-line meta note (`macOS · Auto-updates built in · All releases` plus live release tag) above the copyable terminal install commands so both one-click download and clone install sit in the card. Stacked (860px and under), the cards keep the 20px grid gap. Scope: index.html `#start`, css/start.css `.mini-window`, `.mini-dock`, `.path-dl`, `.path-meta`. Source: Phil, 2026-10-07; section-title avatar removed: Phil, 2026-12-09; Mac download button and meta note above CLI fallback: Phil, 2026-12-14. Check: `node test/get-started-cases.mjs`.
- Copy buttons fire `copy:done` (when the check shows) and `copy:reset` (when it goes), bubbling from the button. Scope: js/core.js. Source: the direction, 2026-12-08; not reviewed by Phil.

### Feature demos

- Feature demos show the real product and direct the eye: each stage (`stages/`) is the real editor capture itself, bare on the black page with the shot's own corners (no frame, no rim, no browser chrome, no field), and the one unit the beat is about built in DOM at its real size with the capture's real content, lifted in place — it grows out of its own position and covers its source, never moves to another part of the screen and never shows a second copy — while the rest of the screen steps back under a 30% wash; the gesture happens on the lifted unit; one unit lifted at a time; one beat per tab; a poster image of the payoff for no script. An avatar may hold, peek over, perch on or tag a stage's capture or lifted unit from outside its content: it is decoration, not a second copy of UI, and never covers the lifted unit or text. Scope: index.html feature sections, js/stages.js, styles.css (`.frame:has(> .frame-view > .stage)`), stages/, stages/README.md ("Real-UI stage"). Source: Phil, 2026-11-02 ("show the real UI"; then "remove the Chrome browser, make the background cleaner, remove the background container; don't move UI from the right panel to the middle and duplicate it"), replacing the same day's cropped stages and glass windows; the avatar: Phil, 2026-12-08 (redesign request: "using the avatar to hug the different UI card and the screenshot").
- Demo cursor: every stage's cursor is the product's 32px avatar cursor in every beat, typing included (no I-beam sprite): `point` in Inspect (hot spot at the tip) and `talk` in Notes (hot spot at the tail's end), drawn by the kit's `cursorMarkup` so it follows the accent; its click point is its painted hot spot; a text field shows only its own caret, and the cursor moves off a line it would cover while text types. Scope: stages/stagekit.js, every stage. Source: the direction, 2026-12-08; not reviewed by Phil. Check: `span.sk-cursor-glyph.<kind>[data-drawn]` (stages/README.md).
- Stage acts: an act waits for its stage's CSS and `document.fonts.ready` and re-places its unit before it moves; when a fast scroll starts act k while act k−1 still plays, the director settles beat k−1 at once before act k, and `lift()` and `setDown()` do nothing once their signal is aborted, so a cut act leaves no unit behind. Scope: stages/stagekit.js `director`, `lift`, `setDown`; stages/*.js. Source: the direction, 2026-12-08; not reviewed by Phil.
- A capture's ground says only what is true at that moment: where a capture shows something the beat has not done yet (a composer, a pin, a listed note, a menu, a chip the options bar would half cover), a patch cut from another capture of the same page, or of the page's own color (#faf8f4), covers it, and fades with its ground; a patch covers the baked thing's whole soft shadow. A ground swap never shows an empty frame: every ground loads eager and is decoded on mount, and the outgoing ground stays until the incoming image's `decode()` resolves. Scope: stages/*.js (notes `DRESS`, `showGround`; agent Pick; hero `.tb-patch`). Source: the direction, 2026-12-08; not reviewed by Phil.
- Stage posters are filmed again whenever a stage changes: the rest of `meta.poster` at width 1120, 2240×1400, `cwebp -q 74 -m 6`; a poster never shows an older editor than the live stage, and its `alt` describes its own frame (the stage's `aria-label` speaks for all beats). Scope: assets/shots/stages/. Source: the direction, 2026-12-08; not reviewed by Phil. Check: README.md, "Posters".
- Design like Figma (`#edit`): four beats on today's captures, Direct edit, Spacing, Color, Rulers. Stage strings come from the captures: Direct edit rewrites the full headline line "BIG-PICTURE MIND," to "STRATEGIC VISION,", Spacing uses the site's spacing tokens (`2, 4, 8, 12, 16, 20, 24, 32`), Color selects the black subtext and softens only its text ink to `muted-foreground` (#737373) in the "Text color" popover (never painting a background box over the headline), and Rulers ends with ⌥ held over the second headline (a 1px red line across the 40px gap and its badge "40"). Every edit beat ends with the note it became (pin 1 beside the edited element and "Actions 1"), as the product turns edits into notes. The visitor's padding control is `role="slider"`, at least 28×28 px, values 0–48 snapped to 8/16/24/32, `aria-valuetext` "N pixels, spacing token T", and exists only while the Spacing beat rests. The edit avatar is 140px (132 under 700px) at `data-at = min(0.74, 1298/1600 − (0.4375 × size + 8) / frame width)` (0.6 under 700px), so its right paw stays 8px left of the demo's ≡, and its fur keeps 6px from the h2. A section unseen until a hand-off hides with `opacity: 0`, never `visibility: hidden`, so its tabs stay in the Tab order. Scope: index.html `#edit`, css/edit.css, js/edit.js, stages/edit.js. Source: the direction, 2026-12-08; Rulers and the editing changes: Phil, 2026-12-08; realistic full-line Direct edit and subtext gray Color edit: Phil, 2026-12-09.
- Design system and board demos copy the product: a Spacing box cell has no hexagon; a press on it opens the token list on the equal token and Enter binds; a match shows the value in lint-warning amber #e1af4a with a dotted underline, a bound cell the token's last name segment on a raised chip. The lint panel copies `src/lint/panel.ts` (Audit, then "Fix all (n)" and "Hide markers"; "N issues · N errors · N warnings · N on this page"; "Auditing…" with a sweep that reduced motion stops). The board's Live badge copies `src/core/css/board.ts` (24px tall, padding 0 9px 0 7px, radius 12, rgba(18,22,26,0.6) with blur(8px)), on the "/" frame's 1px accent ring. Scope: stages/system.js, stages/system.css, stages/board.js, stages/board.css. Source: the direction, 2026-12-08; not reviewed by Phil.
- Notes (`#notes`, "Point at it. Leave a note."): three beats, weights 1.5 1 1: Pin (C, a click on the headline lands pin 1, the composer types "Make the headline bigger", Save note folds the composer into pin 1), Draw (Space held, the app's own menu opens, a pen circle around "Docs", "Put Docs first in the menu", Save note), Ask agent (V, a right-click on the headline, Ask agent's requests, "Tidy spacing"). Every Save note adds its row at once (after Draw: rows 1 and 2, badge 2, "Send to chat (2)"); every rest is after its save. After each Save note the demo cursor fades where it pressed, so it never points at empty canvas beside the tag. Each act's save lands by 4.5s (35ms a letter, typing on elapsed time). The composer is 282 × 125 capture px, Inter 12px, with "⌘↵ send to chat", Cancel and Save note. Scope: index.html `#notes`, stages/notes.js, stages/notes.css. Source: Phil, 2026-12-08 (redesign request: "the annotation"); the beats: the direction, 2026-12-08; not reviewed by Phil.
- The agent (`#agent`, "Send it to your agent. Every change lands in your code."): four beats, Connect, Send, Review, Pick. The send button reads "Send to chat (N)" ("Send to agent" is only its tooltip). The run card uses only Queued, Starting, Working, Asking, Done, Stopped, Undone. The question is a command: under Agent may: Edit files the product answers edits itself, so the card asks "Run npm run lint" (live line "Running npm run lint"), and the rows say Asking meanwhile; the Review log lists every tool call of the run, the two edits and "Run npm run lint". The Connect to menu is Your agent, Another agent, a rule, MCP, with no "This chat" row (the product shows it only inside an agent's panel). "What your agent gets" quotes the brief's row 1 line for line in system mono 11px. The options bar reads "Your agent’s options" and closes on a pick. The Review cursor rests in the last changed line, never on Undo. Below 560px the capture fills the 358×420 scene from its canvas's left edge. Scope: index.html `#agent`, stages/agent.js, stages/agent.css. Source: Phil, 2026-12-08 (redesign request: "the agent, local air harness"); the beats and strings: the direction, 2026-12-08; not reviewed by Phil (from the app's `src/panels`, `run-card.ts`, `runtime/agent-runs.mjs`, `runtime/agent-service.mjs`). Check: `grep -c "This chat" stages/agent.js` is 0.

### Avatar

- Avatars on the page: one avatar on the hero, each feature stage, the footer, the nav's brand, and the `#start` browser tab / Dock illustrations (none on `#private`, `#start-title`, or `#contribute`), each in the mood its section's product moment has (hero idle, edit idle with the hero's hold, system calm, canvas glance, notes note, agent idle, think, happy and aim by beat, footer the visitor's pick), holding its capture or stage with one of seven hugs (hold, peek, perch, tag, inside, behind, rise). Every avatar follows a near pointer with its eyes, plays its mood's move when pointed at or tapped, and squashes and hops when pressed. Scope: index.html, js/<id>.js. Source: Phil, 2026-12-08 (redesign request: "Look at how the user different avatars to indicate the different treatment. I especially like the different emotions they have in their avatar" and "when the user hovers on our avatar, there should be some animations"); `#private`, `#mac`, `.footer-brand`, `#start-title`, and `#contribute` avatars removed: Phil, 2026-12-09.
- Avatar markup: one empty `<span class="avatar" data-avatar="<unique name>" … aria-hidden="true">` per avatar, inside its target (`data-hug-target`, no positioned element between); an avatar that does something on click is a real `<button>` with a name. Scope: index.html. Source: the direction, 2026-12-08; not reviewed by Phil. Check: `node check.mjs --only static` ("every avatar host is aria-hidden or a named button").
- Avatar drawing: every avatar is grown in the browser by `avatar/` from the app's own generator (`avatar/generator.js`, written by `tools/build-avatar.mjs` from the app's `src/core/avatar.ts` and `src/core/accent-colors.ts`); no baked PNG or pasted SVG of the creature (the brand's `mark.svg` is the no-script stand-in). Scope: every avatar. Source: the direction, 2026-12-08; not reviewed by Phil. Check: `node tools/build-avatar.mjs` twice gives the same bytes.
- Avatar moods: eleven: idle, greet, aim, calm, glance, note, think, happy, wink, sleep, oops, each rig values plus one still body pose and at most one mark (sparks, shock, zz); no other mood names. On the giant footer avatar (`rise`), switching moods keeps the body grounded with damped micro-poses, mounts marks in place without regrowing the coat, and drives the switch through eye expressions and 4-zone hair reactions (`.de-av-fx`). Scope: `MOODS` and `css()` in avatar/draw.js, `applyPose()` and `set()` in avatar/runtime.js, js/footer.js. Source: the direction, 2026-12-08; giant footer mood restraint: Phil, 2026-12-12 ("Switching to this state, the avatar jumps a little bit too much, so I don't want that big movement for the body. It should be mostly focused on the emotions and some of that hair.").
- Avatar eyes: the shut-eye stroke is 3% of the size, never under 2.4px, coat ink, round caps (the app keeps its own 1.6px line), with the narrower arc below 64px; both lids are filled in the coat's tone, with coat strands from 80px; lids follow the look (no top lid on a side-eye, none of 0.4 or more on eye contact); moods that grow the eyes past 1.1 hide the rim tufts; with no socket ring (224px and up) the white sits one device pixel inside the eye's clip. Scope: `drawing()`, `lidFur()`, `css()` in avatar/draw.js. Source: the direction, 2026-12-08; not reviewed by Phil.
- Avatar blink and wink: the top lid closes onto a bottom lid raised to at least 0.35; the shut frame (flat stroke on the meeting line, lid plate and fur kept) starts when the lids are nine tenths shut and its stroke leaves one millisecond after it ends; never an oval, a ring or an empty socket in any frame. Lids move on `cubic-bezier(.32,.72,0,1)` over 110ms; the 180ms blink is close 70, shut 30, open 80; calm's slow blink is 250, 40, 250. The winking eye is drawn as happy's. Scope: `blink()`, `winkShut()`, `MOVES` in avatar/runtime.js. Source: the direction, 2026-12-08; not reviewed by Phil.
- Avatar hugs: hold, peek and behind cut the body at the target's top edge (a window 1.5 times the size wide, turning with the edge's slope), so they read as behind on any stacking; hold ledge 0.76s, peek 0.66s, behind 0.82s; a rise never cuts an eye; a peek or behind placed by `data-at` keeps its coat inside the target's corner radius; a tag whose overhang passes the screen's side slides along its unit until its coat is 8px inside. The kit does not know a card's text: a section keeps text out of the avatar's box (fur 6–8px from text and buttons). Scope: `anchorPoint()`, `clampAt()`, `tagInset()`, `build()` in avatar/runtime.js; every section. Source: the direction, 2026-12-08; not reviewed by Phil.
- Avatar pointer and moves: near (1.5 × its width; the giant anywhere over its target) the pupils follow in 120ms and the body leans up to 4°, only one avatar follows at a time, and a rest gaze comes back 250ms after the pointer leaves; one move at a time on the page, each 600ms or less, and a move cut short eases home in 120ms; the hop and the oops shake run `easing: "linear"` with a curve on each keyframe; a host with `data-pending` (before its entrance) takes no pointer. Scope: `track()`, `startMove()`, `HOP`, `SHAKE` in avatar/runtime.js. Source: the direction, 2026-12-08; not reviewed by Phil.
- Avatar loops: visible non-still avatars run v3's 4-zone silky hair sway (`.de-av-fur`) and floating hugs (`perch`, `tag`, inline) run gentle float (`.de-av-hover`), pausing off screen (`data-av-paused`) and stopping under reduced motion; think turns while Working; sleep breathes twice on arrival. Scope: avatar/draw.js, avatar/runtime.js, js/agent.js. Source: Phil, 2026-12-12 ("The hair should also have some motion as well, and it will hover around... Once you finish, also update our landing page").
- Avatar reduced motion: pose, still body pose, mark and place stay; entrances are skipped, moves swap frames with no travel, no gaze; a press shows flat eyes for 180ms, then the happy frame for 900ms. Scope: every avatar. Source: the direction, 2026-12-08; not reviewed by Phil. Check: `node check.mjs` (no running animations under reduced motion).
- Avatar color: tones come only from the eleven `--de-av-*` properties on an ancestor, set by `applyAccent`; one call retints every avatar with no regrown coat. Scope: avatar/index.js. Source: the direction, 2026-12-08; not reviewed by Phil.
- Avatar coats past 200px are grown in a task of their own and put into the page in the next, so no task passes 50ms; past 400px the coat's strand spacing widens with the size (the giant is never the hero coat scaled up). Scope: `coatFor()` in avatar/draw.js. Source: the direction, 2026-12-08; not reviewed by Phil.
- Section avatars: hero point idle 224px (132 under 700px), hold at 50% of the app plane's top edge, its paws following the edge's slope, its head 56px or more under the headline, entering once 300ms after the headline paints; system calm 132 (96) peek at 10% (14%); canvas glance 128 (96) perch at 75% (64%); notes talk note 120 (88), tag, its tail on the unit, gliding 480ms between units on `--ease-in-out`; agent 112 (104) hold at 68% (60%), sparks clear of the h2; `#private`, `#start-title`, and `#contribute` have no avatar (the `#start` cards keep their 14px tab and 36px Dock avatars); footer 880 (440) rise. Scope: index.html, css/<id>.css, js/<id>.js. Source: Phil, 2026-12-08; `#private`, `#start-title`, and `#contribute` removals: Phil, 2026-12-09.

### Product pictures

- Product screenshots are real captures of today's editor in `assets/shots/dezzi/` (`<name>-1280.webp` and `<name>-2400.webp`, described by `manifest.json`, which is not published) and of the Mac app in `assets/mac/`; no hand-edited or mocked product picture. Editor shots are 1600×1000 CSS px at scale 2, dark theme, Indigo, Layers 240px left, inspector 260px right, no pointer, toast, tooltip or error; stages place lifted units from the manifest's geometry, never from eyeballed numbers; each file is `cwebp -q 78 -m 6` and under 700 KB. Scope: assets/shots/dezzi/, assets/mac/, stages/. Source: Phil, 2026-12-08 (redesign request: "what they have included in our screenshot"); the capture rules: the direction, 2026-12-08; not reviewed by Phil. Check: `node check.mjs --only static` (budget, references).
- Names in captures and demos: the app reads "acme-dashboard", the demo's product "Demo app", the agents "Your agent" and "Another agent"; never another agent's brand, the owner's name or folders. An `alt` quotes the product's own words as captured. Scope: assets/shots/, stages/, index.html. Source: the direction, 2026-12-08; not reviewed by Phil.
- The share image (`assets/og.jpg`, 1200×630, under 700 KB) is the page's own first view (the hero at 1680×882 with reduced motion), made again whenever the hero or its capture changes; `og:image:alt` names only what it shows. Scope: assets/og.jpg, index.html head. Source: the direction, 2026-12-08; not reviewed by Phil.

### Accessibility

- Focus ring: every control keeps `:focus-visible` 2px `--accent`, 3px offset; a slider, radio, input, select or textarea takes 2px `--accent-text`, 2px offset. Focus moved by Tab scrolls at once (no smooth scroll), so the ring is never off screen; in-page links keep the glide for pointer users. Scope: styles.css, js/core.js. Source: the direction, 2026-12-08; not reviewed by Phil. Check: `node check.mjs` ("visible focus ring").
- The drawn buttons and fields of a stage are a picture, not controls: the scene is `inert` and the stage root's `aria-label` speaks for it. Scope: js/stages.js. Source: the direction, 2026-12-08; not reviewed by Phil.

### Copy

- Examples on the page are generic: no product names from other vendors (no "Storybook") and no employer- or company-internal terms; say "design system library" and use example domains such as acme.com. Scope: this folder. Source: Phil, 2026-10-05. One exception: the get-started Dock shows the Figma and Sketch app icons (no names in text) beside Dezzi and Terminal, to place it among a designer's tools. Scope: index.html `.scene-mac`, assets/dock/. Source: Phil, 2026-10-07.
- Published files name no old product, no other vendor's demo and no agent by its brand (CloudCode, JetSki, Design Layer, DesignLayer, Midday); what does is left out of the deploy in pages.yml. Scope: every published file. Source: the direction, 2026-12-08; not reviewed by Phil. Check: `node check.mjs --only static` ("published files name no old product or agent brand").
- Claims are true of the product today. Privacy: "Your machine. No account, no key." and the "0" fact "Accounts, API keys, analytics or model calls in Dezzi."; never claim that nothing leaves the machine (the update check calls GitHub and the agent calls its own model). Get started: "Get it running. Browser or Mac.", no install time; the Mac download notes that v0.1.1 is not signed or notarized and links the setup guide, compatibility page, live edit demo, and README setup prompt (`#with-an-ai-agent`). Contribute: "153 passed, 4 skipped, 0 failed across 157 suites run (`library-signin-live` excluded with `--skip`)." (verified locally on 2026-12-25 via `node test/run.mjs --skip library-signin-live`; 158 total suites in repo; count again before each release of the page; never "all pass", four host-pinned suites skip on a clean clone); card 3 reads "Missing a design tool you rely on? Say so." Scope: index.html `#private`, `#start`, `#contribute`. Source: the direction, 2026-12-08; updated count and Mac honesty 2026-12-25.

### Performance and publishing

- Budget: html + css + js of the first view stays under 276 KB (180 KB until the avatar kit joined on 2026-12-08, 240 KB until the v3 ultra-fine fur and Pixar eye generator landed on 2026-12-12: `avatar/runtime.js`, `draw.js` and `generator.js` total ~123 KB raw / ~43 KB gzipped, and 270 KB until AEO JSON-LD `@graph`, alternate links, crawler summary, and footer links joined `index.html` on 2026-12-15: +4.6 KB). Each change pays for its own first-view growth from the same section's files. Scope: check.mjs `BUDGET.core`, AGENTS.md. Source: Phil, 2026-12-12 (v3 ultra-fine avatar update); AEO head + footer links, 2026-12-15. Check: `node check.mjs --only static` (budget line).
- Every published image or video under assets/ is one the page uses; an unused one is left out of the deploy in pages.yml or deleted (a picture can show an old product that a text scan cannot read). Scope: assets/, .github/workflows/pages.yml. Source: the direction, 2026-12-08; not reviewed by Phil. Check: `node check.mjs --only static` ("published images and videos are used by the page").

## Iteration Guide

1. Load the `capture-design-rule` skill when Phil states a rule or repeats a
   correction.
2. A value change goes in `styles.css` first (`:root` for shared values, or the
   section's `css/<id>.css`), then into the frontmatter here with the same
   value.
3. A constraint goes under the matching Do's and Don'ts heading as one line:
   property, value, scope, source (who, date), and its check. Edit an older line
   in place instead of adding a second one.
4. Run `npx -y @google/design.md lint DESIGN.md`. Keep 0 errors and no
   broken-ref or contrast warnings.
5. Run `node check.mjs --only static`. Add a static check there when a
   rule can be tested cheaply.
6. Run `node test/design-md-cases.mjs`: it fails when a frontmatter value
   differs from the stylesheets or has no row in its mapping table. A new token
   gets a row there.

## Known Gaps

- `--raised` (#111) is declared in `:root` but no rule uses it, so it is not a
  token here.
- Fluid sizes do not fit the format's Dimension type: display type tokens hold
  the clamp's maximum (the full clamp is in Typography), and `gutter` and
  `section` keep the clamp as a string.
- `rounded.frame` is the computed value of `calc(var(--radius-shot) + var(--frame-inset))`.
- `rounded.thumb` is the computed value of `calc(8px - var(--inset))`, 4px,
  which keeps the thumb's corner parallel to the 8px track. The slider rule
  says "6px corners"; that number and the parallel corner cannot both hold, so
  the rule waits on Phil.
- The linter accepts `color-mix()` only in srgb, so `pill`, `pill-hover` and
  `pill-active` hold the sRGB result of the stylesheet's oklab mix. Recompute
  them when `--accent-fill` changes.
- The tokens hold Indigo only. The other seven accents live in `ACCENTS` in
  js/core.js, copied from the app; the frontmatter has no slot for a switchable
  accent.
- One-off colors stay in the stylesheets: the secondary button's 3% and 7%
  white fills and 24% hover border, the command syntax tints, slider ticks,
  the Mac window's traffic lights, the demo app's page color #faf8f4, and
  shadows.
- `line`, `line-strong` and `primary-glow` are borders and a background
  gradient; the format's component properties have no border or gradient slot.
  `primary-on` is the ink on every accent fill (pins, tags, the selected tab's
  badge), which no single component here owns. Lint lists these four as
  orphaned tokens; that is expected.
