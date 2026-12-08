# Dezzi landing page

The marketing site for [Dezzi](https://github.com/phil8-li/dezzi),
and every launch film cut made for it. Nothing in the editor imports it, and it
imports nothing from the editor at runtime. Its history up to 2026-10-22 is
`landing/` in phil8-li/dezzi (formerly phil8-li/design-layer).

A single static page: `index.html` is the only markup, with `styles.css` and
one stylesheet and one script per section. No build step and no dependencies.
Served at [phil8-li.github.io/dezzi-landing-page](https://phil8-li.github.io/dezzi-landing-page/)
(see Publishing). The old addresses, `phil8-li.github.io/design-layer-landing-page/`
and `phil8-li.github.io/dezzi/`, redirect here.

| Path | What |
| --- | --- |
| `index.html` | The whole page's markup: the head, the nav, eleven sections in order, the toolbar template and the sprite |
| `styles.css`, `css/<id>.css` | Shared rules and tokens, then one sheet per section, linked in page order |
| `main.js`, `js/core.js`, `js/top.js` | The entry, the shared runtime (`ctx`: the frame loop, accent, reduced motion, copy buttons) and the hero; these load with the first view |
| `js/<id>.js`, `js/stages.js` | One script per section, loaded when its section comes within one screen; `js/stages.js` loads the stages and runs the pinned tabs. `js/README.md` is the manual |
| `avatar/` | The avatar kit (see Avatar); `avatar/README.md` is its manual, `avatar/lab.html` its test page |
| `stages/` | The feature demos: the stage kit, one module per demo, a preview and a filming harness (`stages/README.md`) |
| `backgrounds.js` | The hero's WebGL blinds |
| `assets/` | Captures, stage posters, the Mac window, fonts, brand, the share image, and the old launch film |
| `film/` | Film sources: `story/`, `promo/`, `beat/` and the sound tools |
| `film/iterations/` | Every rendered cut, rounds 1 to 8, with comparison pages (Git LFS) |
| `check.mjs`, `serve.mjs`, `tools/` | Checker, local server, generators and asset tools |
| `test/` | DESIGN.md token check and the get-started commands |
| `DESIGN.md` | Design rules for the page |

```sh
node serve.mjs                 # http://127.0.0.1:4321
node check.mjs                 # markup, links, budget, then a browser pass
node check.mjs --only static   # what CI runs; needs no browser
npm test                       # also in CI
```

The browser pass needs Playwright. It is found on its own when installed
globally or through `npx`; otherwise point `SITE_PLAYWRIGHT_DIR` at a
`node_modules` that has it. The page asks `api.github.com` for the star count;
the checker answers in GitHub's place, so a run does not use GitHub's limit of
60 calls an hour.

## Publishing

`.github/workflows/pages.yml` runs on every push to `main` and every pull
request: `node check.mjs --only static`, `npm test`, then an `rsync` that copies
only what the page loads (its exclude list leaves out the tools, manuals, film
sources, capture records, unused captures and the old launch film) and uploads
that folder for GitHub Pages.

The live page is not published by that workflow today. The repository's Pages
setting serves the branch `gh-pages` (the "legacy" source): on Dec 7 2026 the
workflow's `deploy` job failed with 404 ("Ensure GitHub Pages has been
enabled"), and the page went live through a commit on `gh-pages` that holds the
published files and `.nojekyll`. Until the Pages source is set to GitHub
Actions, publish by committing the workflow's `rsync` output, plus an empty
`.nojekyll`, to `gh-pages`.

## Sections

`index.html` holds them in this order; each `<section id>` (the footer's
`<footer id>`) has `css/<id>.css` and `js/<id>.js`:

1. `top`: "Bring Dezzi to your vibe-coded apps." Today's editor in three tilted
   planes that land flat, the avatar holding the app's top edge.
2. `edit`: "Design like Figma. On the real thing." Direct edit, Spacing, Color,
   Rulers.
3. `system`: "Bring your design system. Stay consistent." Libraries, Tokens,
   Audit.
4. `canvas`: "Every page on one board. One click back to live." The board, then
   Live.
5. `notes`: "Point at it. Leave a note." Pin, Draw, Ask agent.
6. `agent`: "Send it to your agent. Every change lands in your code." Connect,
   Send, Review, Pick.
7. `mac`: "Dezzi in your Dock. A tab for every app." The Mac app's window.
8. `private`: "Your machine. No account, no key." Four facts.
9. `start`: "Get it running. Browser or Mac." Two cards with the install
   commands.
10. `contribute`: "It’s early. Help us break it." Three ways to help.
11. `footer`: the brand, the promise and the links over the giant avatar, which
    the visitor selects and restyles (Color, Size, Mood).

To add a section: write its `<section id="<id>">` into `index.html` where it
belongs, add `<link rel="stylesheet" href="css/<id>.css">` to the head in the
same order, and write `js/<id>.js` exporting `setup(root, ctx)`. `main.js` loads
it by its id when the section comes near; nothing else registers it.
`js/README.md` says what `ctx` gives a section and what a section must not
touch. Keep the first view under the budget (`AGENTS.md`).

## Motion

One `requestAnimationFrame` loop (`js/core.js`) runs every scene:

- **Hero:** three planes (the app, the editor's panels, its toolbar) start
  apart at a gentle angle; scroll sets them down in turn until they line up
  into the real screenshot, then the mock lands straight in Design like Figma's
  frame, whose stage is pinned underneath. On the way the hero avatar shrinks
  to the edit avatar's size, walks along the edge to its place and hands over
  in the same pixel. The toolbar that lands is redrawn in HTML; a patch hides
  the capture's own toolbar while it floats.
- **Feature sections** (edit, system, canvas, notes, agent): each is a stage
  (`stages/<name>.js` and `.css`): the real capture of the editor, whole and
  bare on the page, and the one unit the beat is about built in DOM at its real
  size with the capture's real content, lifted in place out of the screenshot
  so it covers its own source; the gesture (the avatar cursor, typing, keys)
  happens on the lifted unit and the capture behind it swaps to the state that
  results. One beat per tab. Each section pins; scroll walks the tabs, each tab
  plays its beat and holds its result, and choosing a tab scrolls to it. The
  board has no tabs: its scroll walks its two beats. Nothing is explained in
  text under a frame.
- **Avatars** answer the pointer (eyes, a lean, the mood's move, a squash and
  hop on press) and enter once; only think (while a run works) and sleep (two
  breaths) loop, and nothing loops at rest.
- **The nav** stays out of the hero, slides in once Design like Figma pins and
  leaves again over the footer.

With `prefers-reduced-motion: reduce`, nothing is pinned: each stage rests on
its first tab's result (the board on its poster beat), a tab jumps to its
beat's result with no gesture, and every avatar holds its pose. Without script,
each frame shows its poster and no avatar draws.

WebGL runs outside that loop, only while on screen (`backgrounds.js`, ported
from React Bits' GradientBlinds, under the license in `backgrounds.LICENSE.txt`):
gradient blinds in the current accent behind the hero's mockup at 20% strength
(`HERO_BLINDS`). Everywhere else the page is plain black. Reduced motion gets
one still frame; without WebGL the hero keeps a CSS glow.

## Stages and posters

A stage loads (`import()`, with the kit's `stagekit.css` and `look-dezzi.css`)
when its section comes within one screen. Until then, and without script, the
frame shows the stage's poster: `assets/shots/stages/<name>-poster.webp`, the
rest frame of the stage's `meta.poster` beat.

To add or change a stage, follow the contract in
[stages/README.md](stages/README.md) (`meta`, `mount(root)` returning `set`,
`play`, `pause`, `destroy`), check it in `stages/preview.html?stage=<name>`,
then add a `.stage[data-stage="<name>"]` root and its poster to a section's
`.frame-view`.

### Posters

Film the poster again whenever its stage changes, at the page's width, and
convert it as the other images are (2240×1400):

```sh
node stages/film.mjs "http://127.0.0.1:4321/stages/preview.html?stage=<name>&width=1120&beat=<meta.poster>&instant=1" \
  --select .host --wait 800 --out /tmp/poster-<name>.png
cwebp -q 74 -m 6 -crop 0 0 2240 1400 /tmp/poster-<name>.png -o assets/shots/stages/<name>-poster.webp
```

Give the poster's `<img>` an `alt` that describes its own frame. All five
posters show the stages as they were on 2026-12-08.

## Avatar

Every avatar is grown in the browser from the app's own generator: no bitmap of
the creature ships. A section writes one empty host,
`<span class="avatar" data-avatar="<name>" data-mood="…" data-size="…" data-hug="…" aria-hidden="true">`,
inside its target (`data-hug-target`), and the kit does the rest: the mood (one
of eleven), the hug (hold, peek, perch, tag, inside, behind, rise), the
pointer, the accent. `avatar/README.md` lists every attribute and the handle a
section script gets from `ctx.avatar(name)`; `avatar/lab.html` shows every
mood, hug and size (`node serve.mjs`, then `/avatar/lab.html`; the lab is not
published).

`avatar/generator.js` is generated from the app's `src/core/avatar.ts` and
`src/core/accent-colors.ts`. After the app redraws its avatar, run:

```sh
node tools/build-avatar.mjs                              # finds a clone at ../app or ../dezzi
DEZZI_REPO=<path to dezzi> node tools/build-avatar.mjs
```

It gives the same bytes on every run from the same sources. The kit loads with
the first view (the hero's avatar needs it at once): `avatar/index.js` imports
`runtime.js`, `draw.js` and `generator.js` by computed address, and
`index.html` modulepreloads all three, so the checker counts them.

## Screenshots

The captures are real screenshots of today's editor (the app at commit
c44f91a), editing a demo app: an open-source website (AGPL-3.0) renamed "Demo
app", with its project shown as "acme-dashboard" and the agents as "Your agent"
and "Another agent". They live in `assets/shots/dezzi/` as `<name>-1280.webp`
and `<name>-2400.webp` (captured at 1600×1000 CSS px, scale 2, encoded with
`cwebp -q 78 -m 6 -resize <w> 0`), and `manifest.json` there gives each shot's
alt text and the geometry (CSS px of the capture) that the stages place their
lifted units by. The Mac window is in `assets/mac/` (the desk page at 1024×816,
scale 2, and its More menu cropped from a second capture of the same window).
They were made by scripted runs of the app under a private home folder; those
scripts and the record of each DOM change lived in the redesign's scratch
workspace and are not in this repository.

Not published and not used by the page: `assets/shots/midday/` and
`demos.json` (the old editor's captures, kept as the film's sources),
`assets/shots/dezzi/color-*` (the reference for the edit stage's drawn color
popover) and `mac-start-*` (replaced by `assets/mac/`), and `assets/brand/icon-512.png`. For a
folder of full-size captures, `tools/optimize-shots.mjs` writes the two served
widths (with Pillow) and refreshes `demos.json`:

```sh
node tools/optimize-shots.mjs            # every demo folder
node tools/optimize-shots.mjs --only a,b  # some, while another is still being shot
```

The share image `assets/og.jpg` (1200×630) is the page's own first view: the
hero at 1680×882 CSS px with reduced motion, shot at scale 2 and scaled down.
Make it again whenever the hero or its capture changes.

## Get started section

Both cards run the same two lines, `git clone https://github.com/phil8-li/dezzi`
and `cd dezzi && npm install`, then one command each: `npx dezzi` (the start
screen, in the browser) or `node desktop/mac/install.mjs` (the Dock app). The
page offers no `curl | bash` one-liner and no download link on purpose:

- A `.command` double-clicked from a browser download is quarantined, and
  macOS 15+ refuses it ("Apple could not verify … is free of malware") until
  the user clicks Open Anyway in System Settings › Privacy & Security.
- Managed Macs warn on `curl … | bash` and ask for a signed package instead.

A git clone has neither problem, as long as phil8-li/dezzi holds no Git LFS
files: on a Mac whose `~/.gitconfig` requires LFS but whose Terminal has no
git-lfs, a clone stops at the first one. That is why the page, its films and
the film archive live here. `test/get-started-cases.mjs` checks the page keeps
to all of this. phil8-li/dezzi builds `Dezzi-for-Mac.zip` from
`desktop/mac/package.mjs` for people without git.

## Icons and fonts

`assets/icons.svg` is generated from the editor's own glyphs in
`src/core/icons.ts` of phil8-li/dezzi. Add a name to the list in
`tools/build-sprite.mjs` and run it with a clone of that repository beside this
one, or point `DEZZI_REPO` at one:

```sh
node tools/build-sprite.mjs
DEZZI_REPO=<path to dezzi> node tools/build-sprite.mjs
```

The page is set in [Inter](https://rsms.me/inter/) (SIL Open Font License,
`assets/fonts/LICENSE-Inter.txt`), with headlines in Instrument Sans and the
demo app's headline in the stages set in Hedvig Letters Serif (SIL Open Font
License, `assets/fonts/LICENSE-OFL.txt`, loaded by the stage sheets), all
subset to Latin.

## Launch film

`assets/film/` holds the launch film made for the old page: the One move cut
(`film/promo`, cut `t`) with its Trailer score, 36 s with sound. The page has
no Watch the film control, and the deploy leaves the folder out, because the
film shows the old product name. To rebuild it:

```sh
node film/promo/render.mjs t --ss 2      # the picture
python3 film/promo/sound/mix.py t trailer --take 3 --video /tmp/designlayer-film/promo/cut-t.mp4
node film/promo/publish.mjs t trailer    # launch.mp4, launch-720.mp4 (each < 4 MB), launch-poster.jpg
```

`film/render.mjs` is the first film, 50 s and silent. It still writes to
`assets/film/` when run.

## Film iterations

`film/iterations/` keeps every cut that was rendered while choosing the launch
film: the first three options, then rounds 2 to 8, each with an `index.html`
that plays the options side by side. Open `film/iterations/index.html` through
`node serve.mjs` to browse them.

The MP4s and sound spectrograms are stored in Git LFS (`.gitattributes` at the
root). Install it once with `brew install git-lfs && git lfs install`, or clone
with `GIT_LFS_SKIP_SMUDGE=1` to skip them. They are excluded from `check.mjs`'s
budget and from the deploy.
