# The avatar kit

Every avatar on the page is drawn and driven by this folder. You write one
empty host; the kit grows the creature in the visitor's accent, at the size,
in the mood, holding the target you put it in, answering the pointer.

| File | What it is |
| --- | --- |
| `index.js` | The entry: `initAvatars`, `applyAccent`, `avatar`, `cursorMarkup`, `ready`, and each avatar's handle |
| `draw.js` | The page's drawing on top of the app's: moods, lid fur, paws, marks, the giant's coat, the stylesheet |
| `generator.js` | Generated from the app's `src/core/avatar.ts` and `src/core/accent-colors.ts`. Do not edit: run `node tools/build-avatar.mjs` |
| `lab.html` | Every mood, hug, size and pointer behavior on one page: `node serve.mjs`, then `/avatar/lab.html` |

`main.js` already imports the kit, calls `initAvatars()` once and retints on
`ctx.accent`. A section script needs nothing but `ctx.avatar(name)` (or
`ready(name)` from `./avatar/index.js`) to drive its avatar.

## Markup

```html
<span class="avatar" data-avatar="agent" data-mood="idle" data-size="112" data-size-sm="104"
      data-hug="hold" data-at="0.68" data-at-sm="0.6" aria-hidden="true"></span>
```

- Put the host **inside its target**: the target is its nearest ancestor with
  `data-hug-target` (a capture's frame, a lifted unit, a card). Make the host a
  direct child of the target, or keep every element between them
  `position: static`: the host is placed in the target's padding box. The kit
  sets `position: relative` on a static target.
- **The target must not clip**: no `overflow: hidden` or `clip` on it, or the
  head above its edge is cut. A capture that needs rounded clipping clips an
  inner element; the wrapper is the target.
- A host without `data-hug` is an inline box of its size (the nav brand, the
  footer faces). Give it room before script runs: `width` and `height` of its
  `data-size`, or the brand's `mark.svg` as its content (the kit replaces the
  content).
- `aria-hidden="true"` on every host. No `tabindex`. An avatar is decoration.
- Run `initAvatars(root)` after you add hosts to the DOM later than page load
  (it is safe to call again).

## Attributes

| Attribute | Values | Default | What it does |
| --- | --- | --- | --- |
| `data-avatar` | a name unique on the page | required | `avatar(name)` finds the handle; the review tools find avatars by it |
| `data-mood` | a mood name (below) | `idle` | The mood. Change it any time: the eyes change first, the pose follows |
| `data-form` | `point`, `talk` | the mood's (`talk` for `note`) | The creature's form. `talk` only for Notes |
| `data-size` | px | 96 | The size at 700px wide and up |
| `data-size-sm` | px | `data-size` | The size under 700px wide (regrown when the width crosses 700) |
| `data-hug` | `hold`, `peek`, `perch`, `tag`, `inside`, `behind`, `rise` | none (inline) | How it shares the target's space (below) |
| `data-at` | 0 to 1 | 0.5 | Where its middle sits along the target's top edge (`hold`, `peek`, `behind`, `perch` on an edge, `rise`) |
| `data-at-sm` | 0 to 1 | `data-at` | The same, under 700px |
| `data-corner` | `tl`, `tr` (and `bl`, `br` for `tag`) | none | `perch` on a corner instead of an edge; `tag`'s corner |
| `data-out` | 0 to 1 | 0.32 | `tag`: its middle sits `out × size / 2` outside the corner on both axes |
| `data-show` | 0 to 1 | 1 (`rise`: 0.63) | How much of the body shows over the edge (`hold`, `peek`, `behind`) or above the bottom edge (`rise`) |
| `data-show-sm` | 0 to 1 | `data-show` | The same, under 700px |
| `data-look` | `x,y`, each -1 to 1 | the mood's | A rest gaze in the eye rig's units (the mood table's look columns). Canvas: `-0.98,0.42` |
| `data-enter` | `auto`, `manual`, `none`, `pop` | `auto` | `auto`: the kit plays the hug's entrance when half the avatar is first in view. `manual`: hidden until you call `enter()`. `none`: at rest from the start. `pop`: a peek that pops in (250ms spring, contribute) |
| `data-working` | present or absent | absent | `think` turns its eyes (one turn per 1.4s) only while this is set (or `work(true)`) |
| `data-press` | `greet`, `none` | the shared press | A press plays the greeting (Mac) or nothing, instead of the squash and the happy hop |
| `data-still` | present | absent | No entrance and no loop (the footer's mood faces); the pointer still gets its move |
| `data-motion` | `off` | absent | This avatar behaves as under reduced motion (a poster, a still specimen) |

The kit writes `data-face` (the face showing now), `data-pending` (waiting for
its entrance) and `data-woke` on the host, and the classes `av-hug`,
`av-inline`. Read them in CSS if you need to; do not set them.

## Moods

| Mood | Form | It is | Used in |
| --- | --- | --- | --- |
| `idle` | point | Ready: pupils toward the tip. The app icon | hero, nav, start at rest, footer |
| `greet` | point | Big eyes on you, standing tall: the Mac app's launch | mac |
| `aim` | point | Narrowed on its target, leaning in: Inspect selects | edit, agent's Pick |
| `calm` | point | Soft eyes on you: the lower lids pushed up, as a content face does. Every value is a token | system |
| `glance` | point | Open, interested eyes looking across (mirror it with `data-look`; the lean mirrors with it) | canvas |
| `note` | talk | The bubble reads what you write: eyes down and toward the words, leaning to them (on a right corner both mirror) | notes |
| `think` | point | Up and away; turns while `data-working` | agent's Send |
| `happy` | point | Eyes shut in an arc up, standing on its toes, sparks | agent's Review, after every press |
| `wink` | point | The right eye shut in an arc, the left on you | start, after a copy |
| `sleep` | point | Eyes shut in an arc down, slumped, two z's | private |
| `oops` | point | Wide eyes, small pupils, worried lids, puffed, shock lines | contribute |

Each mood is still: nothing moves at rest. Its frame reads with motion off.

The lids follow the look and never judge: no top lid on a sideways look (that
is side-eye), no heavy top lids on eye contact (that is bored). Lids are drawn
in the coat's tone around the eye, with fur on both, and the eye's dark ring
shows only around the white that is open. `aim`, `glance` and `note` lean
toward their look: when a rest gaze (`data-look`, `gaze()`, `look()`) puts the
look on the other side, the lean mirrors with it.

## Hugs

Fractions are of the avatar's size `s`. The body of a back hug is cut at the
target's edge, so it reads as behind the target whatever the page's stacking.

```
hold   (agent, hero, edit)        peek   (system, contribute)       behind  (mac)
        /\                              /\                                  /\
       /··\   0.67s shows              /··\  0.57s: tip and eyes           /··\   0.61s shows
  ____(▒▒)(▒▒)____  ← paws on      ___/____\___                        ___/____\___
  |    target    |    the edge     |  target  |                        |  window  |

perch  (canvas on an edge,         tag  (notes, talk form)             inside  (private)
        start on a corner)            ( ··)                           ┌──────────────┐
           /\                         (    )┐  middle 0.16s           │ 0       /\ zz│ 24px from right,
          /··\  feet sink 0.18s       └─\──┌┴───── outside the corner │        /··\  │ 34px from top
  ┌──────/____\┐                         └── target                   │ facts  \__/  │
  │  target    │                                                      └──────────────┘
                                                                      rise  (footer)
                                                                       from the bottom edge,
                                                                       data-show of the body above it
```

| Hug | Layer | Geometry |
| --- | --- | --- |
| `hold` | body behind, paws in front | the edge at 0.76s from the box's top; two paws (coat tufts, 0.29s × 0.19s) 0.03s under it, 0.25s each side of the eyes' midpoint |
| `peek` | behind | the edge at 0.66s, no paws; lower for a mood whose eyes would cross it (its eye scale and pose counted), so the lowest eye stays 0.03s above the edge (`oops` at 120: 0.69s). Set again on `set(mood)` |
| `behind` | behind | the edge at 0.82s, no paws |
| `perch` | in front | feet 0.18s below the edge; on a corner the body's outer edge 0.06s past the side. The feet sink 0.18s into the target: keep that band of the target, under the avatar, free of labels (fur keeps 6px from a label) |
| `tag` | in front | talk form; its middle `data-out × s / 2` outside the corner; the tail points down and left. Where the screen's side is nearer than its overhang, it slides along the unit's edge until its coat is 8px inside the screen (its height stays, so it covers no more of the unit's padding) |
| `inside` | in front | the box 24px in from the target's right edge, 34px down from its top |
| `rise` | behind | from the target's bottom edge (the footer, `overflow: clip`), `data-show` of the body above it, never less than `showFloor()` at rest (below) |

A `peek` or `behind` placed by `data-at` keeps its coat inside the target's top
edge by the target's corner radius: a `data-at` nearer a side than that moves
in, so the cut line never hangs beside a rounded corner (system's 0.1 sits at
about 0.14 on a 520px capture). A `hold` stays where `data-at` says (the hero
walks to the edit host's `data-at` and swaps there), and a host placed by
`place()` is where you put it.

Entrances (once, when half of it is first in view, unless `data-enter` says
otherwise): hold rises from behind its edge in 520ms and its paws land at 440ms
with a 4% squash; peek rises in 480ms; perch drops 12px with a squash (420ms);
tag scales from 0.6 at the corner (250ms); inside fades in (300ms); behind rises
from 60% lower (520ms) and blinks twice; rise is yours (scroll-linked).

## Calls

```js
import { initAvatars, applyAccent, avatar, cursorMarkup, ready } from "../avatar/index.js"
```

| Call | Does |
| --- | --- |
| `initAvatars(root = document)` | Grows each host under `root` when it comes within a screen (one per task). Safe to call again |
| `applyAccent(hex, target = document.documentElement)` | Sets the eleven tone properties on `target`: every avatar under it repaints at once, no coat is regrown. Takes a product accent's hex or id, or a page role's hex (`#798cff` is Indigo) |
| `avatar(name)` | The handle, or `null` until the host has been grown |
| `ready(name)` | A promise of the handle |
| `cursorMarkup(form = "point")` | The demo cursor (below) |

A handle (`a = avatar("agent")`):

| Call | Does |
| --- | --- |
| `a.el` | The host element |
| `a.mood`, `a.size`, `a.hug` | What it shows now |
| `a.set(mood)` | Shows the mood until the next call (same as setting `data-mood`) |
| `a.play(mood, ms?)` | Shows a mood for a moment with its move (happy hops, oops shakes, greet blinks twice), then back |
| `a.move()` | Plays the mood's pointer move now (note's smile, happy's hop, …) |
| `a.look(x, y)` / `a.look(element)` / `a.look(null)` | Rests the eyes on a viewport point or an element. The near pointer overrides it; it comes back when the pointer goes |
| `a.gaze(x, y)` / `a.gaze(null)` | The same in the rig's units (-1 to 1), as `data-look` |
| `a.work(on)` | `think` turns while on (same as `data-working`) |
| `a.show(f)` | How much of the body shows, 0 to 1 (`hold`, `peek`, `behind`, `rise`). One transform: call it every frame. `rise`: see `showFloor()` |
| `a.showFloor()` | `rise`: the least `show()` that keeps both eyes (in every mood) above the bottom edge. If `data-show` (the rest) is lower, the kit raises the rest to the floor and scales lower values with it, so a rise from 0.25 to the rest still rises and lands with both eyes in view (880px: the rest 0.63 shows 0.70 of the body). A control that sets how much shows starts at `showFloor()` |
| `a.place({ x, y, slope, show })` | Pins the hug's anchor to `(x, y)`, px in the host's containing block, with the edge's slope in degrees (the paws and the cut follow it). Transforms only, every frame is fine. `a.unplace()` goes back to `data-at` |
| `a.anchor()` | `{ x, y, slope }`: where the anchor is on screen now (viewport px) |
| `a.sync(other)` | Takes another handle's mood, gaze, lean and slope, so one host replaces the other unseen |
| `a.enter()` | Plays the hug's entrance (a promise that resolves when it has landed) |
| `a.greeting()` | A small arrival and two blinks, eyes on you |
| `a.glide(target, { corner, at, duration = 600 })` | Moves the host into another target and slides it there (`--ease-in-out`) |
| `a.resize(px, { live })` | `live: true`: a transform (a slider's drag). Without it: the coat is regrown for `px` |
| `a.bounds()` | The coat's drawn bounds (the strands' own box, never the eyes' lid rects) as a `DOMRect` in viewport px; `null` while the host is not rendered |
| `a.destroy()` | Removes the drawing and stops everything |

Events on the host (they bubble): `avatar:ready` (`detail` is the handle),
`avatar:move` (a pointer move), `avatar:release` (the hop after a press),
`avatar:play` and `avatar:greeting` when they start (`detail.name`,
`detail.mood`), `avatar:press` on a press.

## What the pointer does (you write nothing)

- **Near** (within 1.5 times its width of its middle; the `rise` giant: anywhere
  over its target): the pupils follow (120ms) and the body leans up to 4°
  toward the pointer; back to rest in 250ms after it leaves. Only the nearest
  avatar follows; a small avatar in range wins over the giant. A rest gaze
  (`data-look`, `look()`) gives way to the pointer and comes back after.
  `think` keeps its own gaze (its move flicks to you); `sleep` and `happy`
  have their eyes shut.
- **Pointed at** (50ms over its body): its mood's move, once, and again only
  after the pointer leaves and comes back. idle blinks; greet blinks twice;
  aim narrows and locks on; calm blinks slowly (the top lid closes onto the raised lower lid);
  glance swings its eyes to you and opens them wide (lower lids down, eyes to 1.12), then settles;
  note smiles with a small hop; think flicks its eyes to you; happy hops with
  sparks; wink winks again; sleep wakes while you stay (zz out) and dozes off
  600ms after you leave; oops shakes.
- **Press**: squashes on its feet (on its paws in a hold) with its eyes shut
  flat; on release it springs back, hops with sparks, holds the happy face,
  then returns to its mood (900ms in all).
- **Blinks** (idle, greet, calm, the greeting, `play("greet")`): the top lid
  closes onto a lower lid raised to 0.35. Once the lids are nine tenths shut,
  the eye is the press's shut frame (the flat stroke on the line where they
  meet), and it opens from there. 180ms: close 70, shut 30, open 80. calm's
  slow blink is 250ms each way on an even curve. A wink shuts the same way,
  then shows its arc.
- **Tap** on a touch screen: its mood's move. No gaze.
- One move at a time on the page: starting one ends the running one at its last
  frame. Off screen an avatar ends its move, stops following and pauses its loop.
- **Reduced motion**: every pose, mark and place stays; nothing travels.
  Entrances are skipped, moves swap frames, the gaze does not follow, a press
  shows the flat-eyed frame for 180ms and then the happy frame for 900ms.

## Recipes

**hero** (`data-enter="manual"`, no `data-at`): each frame, from where the app
plane's top edge is on screen, in the host's containing block:

```js
const a = ctx.avatar("hero")
ctx.addScene(top, () => a.place({ x: edgeX - box.left, y: edgeY - box.top, slope: edgeDeg }))
a.enter()                          // once: rises from behind the edge, the paws land
a.show(0.4)                        // or scrub the body's rise yourself (0 hidden, 1 holding)
```

**hero to edit** (two hosts that look the same): both hosts are 224 (132),
`idle`, `hold`, grown from the same coat. The edit host carries
`data-enter="none"`. At the hand-off frame:

```js
const hero = ctx.avatar("hero"), edit = ctx.avatar("edit")
edit.sync(hero)                    // mood, gaze, lean, slope
// then hide hero, remove #edit[data-await-avatar]; scrolling back: hero.sync(edit)
```

To check the two meet, compare `hero.anchor()` with `edit.anchor()`.

**edit, system, canvas** (a rest gaze per beat): `a.look(subjectElement)` when
the beat starts, or set `data-look`. `a.look(null)` puts the mood's own look
back. The pointer overrides it while near.

**notes** (`data-form="talk"`, `note`, `tag`, `data-corner="tl"`):

```js
a.glide(nextUnit, { corner: "tl" })   // between beats: slides to the next unit's corner
a.move()                              // the note is saved: it smiles once
```

**agent** (`hold`): `a.set("idle")`, `a.set("think"); a.work(true)` while the
run card says Working and `a.work(false)` when it stops, `a.set("happy"); a.move()`
as Done lands (one hop with sparks, the happy face holds), `a.set("aim")` with
`a.look(optionsBar)` for Pick.

**mac** (`greet`, `behind`, `data-enter="manual"`, `data-press="greet"`): on
`ctx.onArrive`, 120ms after the window lands, `a.enter()` (rises and blinks
twice). A press replays the greeting.

**private** (`sleep`, `inside`): nothing to write. It breathes twice after its
entrance and holds still; pointed at, it wakes while the pointer stays.

**start** (`idle`, `perch`, `data-corner="tr"`):

```js
button.addEventListener("copy:done", () => a.set("wink"))
button.addEventListener("copy:reset", () => a.set("idle"))
```

**footer** (`rise`, 880 (440), `data-show="0.63"`, `data-show-sm="0.7"`):

```js
a.show(0.25 + 0.38 * progress)                 // every frame of the rise (scaled to land on showFloor())
slider.oninput = () => a.resize(px, { live: true })
slider.onchange = () => a.resize(px)           // or 150ms after the last input
picker.onchange = () => a.set(mood)
frame.style = rectOf(a.bounds())               // the selection frame, plus 8px
```

The six faces: `data-avatar="pick-<mood>" data-size="32" data-mood="<mood>"
data-still`. The brand: `data-avatar="footer-brand" data-size="32"`; on the
link's `pointerenter`, `ctx.avatar("footer-brand").move()` (one blink).

**stages** (the demo cursor):

```js
cursor.innerHTML = cursorMarkup("point")   // or "talk" in Notes
cursor.style.transform = `translate(${x}px, ${y}px)`   // its tip (or tail) lands on (x, y)
cursor.firstElementChild.dataset.emotion = "press"     // while it clicks; "idle" after
```

The SVG is 32px with `translate` already set so that its hot spot (the tip, or
the bubble's tail end) sits on the element's top-left corner;
`data-hot-x`/`data-hot-y` give the spot. It paints with the tone properties, so
it follows the accent. It is part of the stage: it never answers the pointer.

## Sizes

| Avatar | 1440 | Under 700px | Coat |
| --- | --- | --- | --- |
| nav brand | 24 | 24 | the generator's level (big eyes, bold strands) |
| footer brand, mood faces | 32 | 32 | the generator's level |
| private | 96 | 72 | generator, lid fur from 80px |
| notes, start, contribute | 120 | 88 | generator, lid fur |
| canvas | 128 | 96 | generator, lid fur |
| system | 132 | 96 | generator, lid fur |
| agent | 148 | 104 | generator, lid fur |
| hero and edit | 224 | 132 | the app icon's coat, lid fur |
| mac | 360 | 200 | the app icon's coat, lid fur |
| footer giant | 880 (480–960) | 440 (240–480) | the giant's coat past 400px: finer strands, four times as many at 880 |

## Do not

- Do not draw, copy or bake an avatar (no PNG, no pasted SVG). Write a host.
- Do not animate the host or the drawing's paths. Use the calls: they move
  wrappers by transform and pose the eyes through the rig.
- Do not put a host in a target that clips, or put a positioned element
  between them.
- Do not give a host a Tab stop, a label or a caption. None of the page's
  avatars is a control.
- Do not set a mood on a timer of your own to loop it. `think` loops through
  `work(true)` only while a run is working; nothing else loops.
- Do not set the tone properties yourself: call `applyAccent` (main.js does it
  on `ctx.accent`).
- Do not edit `generator.js`. Change the app, then `node tools/build-avatar.mjs`
  (with `DEZZI_REPO=<checkout>` when the app is not this site's ancestor or a
  sibling `../app`).
