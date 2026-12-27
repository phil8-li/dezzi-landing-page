# AGENTS.md — landing page

Instructions for AI agents editing the Dezzi landing page, served at
https://phil8-li.github.io/dezzi-landing-page/. The tool lives in
[phil8-li/dezzi](https://github.com/phil8-li/dezzi); this
repository shares no code with it at runtime.

Design rules live in DESIGN.md. Read it before any UI edit, and add new rules there.

## Commands

```sh
node serve.mjs                 # http://127.0.0.1:4321
node check.mjs --only static   # markup, links, names, avatars, budget (what CI runs)
node check.mjs                 # plus a Playwright browser pass
npm test                       # DESIGN.md tokens, get-started commands
node tools/build-avatar.mjs    # regenerate avatar/generator.js from the app
node tools/build-sprite.mjs    # regenerate assets/icons.svg from the app
node tools/aeo-gen.mjs         # regenerate JSON-LD, /compare/, Markdown mirrors, llms.txt, robots.txt, sitemap.xml
node tools/aeo-audit.mjs       # audit SEO/AEO/metadata gates across HTML and generated artifacts
```

Run `node check.mjs --only static && npm test` before saying a change works.
The page has a hard budget: html+css+js of the first view under 276 KB (it was
180 KB until the avatar kit joined on 2026-12-08, 240 KB until the v3
ultra-fine fur and Pixar eye generator landed on 2026-12-12, and 270 KB until
AEO JSON-LD, alternate links, and crawler links joined `index.html` on
2026-12-15), each image under
700 KB, each video under 4 MB, first view under 2.5 MB. A section's script, the
stages and `js/stages.js` load with `import()` when their section comes near and
are not counted.

`index.html` is the page's only markup. Each section has `css/<id>.css`
(linked in the head, in page order) and `js/<id>.js` (loaded by its id).
`js/README.md` is the manual: the layout, what a section's `setup(root, ctx)`
gets, the shared CSS, and what a section must not touch. `avatar/README.md` is
the avatar kit's manual; `stages/README.md` is the stage kit's.

## Rules

- No build step and no dependencies. Plain HTML, CSS and ES modules. A
  generator whose output is committed (`tools/build-avatar.mjs`,
  `tools/build-sprite.mjs`) is allowed.
- Screenshots are real captures of today's editor under `assets/shots/dezzi/`
  and of the Mac app under `assets/mac/`; never hand-edit or mock one.
- Every avatar is grown by `avatar/` from the app's generator; never paste a
  picture of the creature. Its host is `aria-hidden="true"` with no Tab stop,
  or a named `<button>` (`check.mjs` checks it).
- Published files never name an old product or another agent's brand
  (CloudCode, JetSki, Design Layer, DesignLayer, Midday); leave such a file
  out of the deploy in `.github/workflows/pages.yml` (`check.mjs` checks it).
- A file that is a tool or a manual, not page, goes in that workflow's
  `rsync` exclude list; a file the page loads at runtime never does.
- After a stage changes, film its poster again (README.md, "Posters").
- `film/iterations/` is an archive of rendered cuts in Git LFS. Add new rounds
  there; never delete or re-encode old ones.
- The get-started commands are how people install phil8-li/dezzi.
  Change them only together with that repository's README.
- With `prefers-reduced-motion: reduce`, or without script or WebGL, every
  scene must rest in its final frame and every avatar hold its pose.

See [README.md](README.md) for the sections, the motion system, the avatar
kit, the screenshots, publishing and the film pipeline.

## Git identity

- Never commit with an `@google.com` email. Use `phil8-li <phil8-li@users.noreply.github.com>` as the author and committer of every commit.
- Before you commit, check `git config user.email`. If it ends in `@google.com`, run `git config user.email phil8-li@users.noreply.github.com` in this repository.
