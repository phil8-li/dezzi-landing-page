/**
 * system: "Bring your design system. Stay consistent."
 *
 * Today's editor (the dezzi captures, app commit c44f91a), bare: the stage is
 * the capture itself. Its inspector, rebuilt at 1:1 from those captures and the
 * app's own values, grows in place over its column at the right edge and stays
 * up for all three beats; only its body swaps between the Design system tab
 * and the Design tab, as in the product.
 *
 *   0 Libraries  type a library's address, press Add: the library joins the list
 *   1 Tokens     type 16 in the headline's bottom padding: it matches the
 *                spacing token md, so it reads amber with a dotted underline;
 *                press the cell (the token list opens on md), press Enter: the
 *                cell shows the bound token's chip, md
 *   2 Audit      press Audit: the off-system values, grouped
 *
 * The demo project has no libraries and no checker, so Libraries and Audit
 * have no capture of their own: their tab is built here in DOM over today's
 * capture, in the product's look (src/libraries, src/lint and their CSS).
 * Glyphs are copied verbatim from the editor's icon set (src/core/icons.ts).
 * Open: preview.html?stage=system
 */

import {
  createStage, director, typeInto, shots, wash, lift, keycaps,
  coverRect, place, reduced,
} from "./stagekit.js"

export const meta = {
  name: "system",
  width: 1000,
  height: 625,
  compact: { below: 560, width: 358, height: 224 },
  beats: ["Libraries", "Tokens", "Audit"],
  poster: 2,
  theme: "dark",
  className: "look-dezzi",
}

const CSS_ID = "stage-system-css"
const CAP = { width: 1600, height: 1000 }
const SHOT = name => new URL(`../assets/shots/dezzi/${name}-2400.webp`, import.meta.url).href
// base: the headline selected, bottom padding 0. match: 16 typed and
// committed (amber, its band on the page). bound: md picked.
const LIST = { base: SHOT("edit-base"), match: SHOT("tokens-match-a"), bound: SHOT("tokens-match-b") }
const BACK = { [-1]: "base", 0: "base", 1: "bound", 2: "bound" }

const GUTTER = { wide: 16, compact: 12 }
// The inspector column (x 1340–1600 of the capture), the full height. The unit
// is the panel itself, as tall as the scene at its scale, so no foot of the
// capture's own panel shows under it as a second copy.
const COL = { x: 1340, y: 0, w: 260 }
const PANEL_H = { wide: 625, compact: 540 }
// The token list under the bottom padding cell, as spacing-2400 has it
// (capture x 1223, so 117px left of the panel; 264 wide; rows 28px).
const POP = { x: -117, w: 264, head: 31, search: 32, group: 26, row: 28 }
const SCALE = [["xs", 4], ["sm", 8], ["md", 16], ["lg", 24], ["xl", 32], ["2xl", 48]]
const GLYPHS = {"AlignStartHorizontal":[2,"<rect x=\"3\" y=\"3\" width=\"18\" height=\"1.5\" class=\"f\"/><rect x=\"7.5\" y=\"7.5\" width=\"3\" height=\"13.5\" class=\"f\"/><rect x=\"13.5\" y=\"7.5\" width=\"3\" height=\"7.5\" class=\"f\"/>"],"AlignCenterHorizontal":[2,"<rect x=\"3\" y=\"10.5\" width=\"18\" height=\"1.5\" class=\"f\"/><rect x=\"7.5\" y=\"3\" width=\"3\" height=\"16.5\" class=\"f\"/><rect x=\"13.5\" y=\"6\" width=\"3\" height=\"10.5\" class=\"f\"/>"],"AlignEndHorizontal":[2,"<rect x=\"3\" y=\"19.5\" width=\"18\" height=\"1.5\" class=\"f\"/><rect x=\"7.5\" y=\"3\" width=\"3\" height=\"13.5\" class=\"f\"/><rect x=\"13.5\" y=\"9\" width=\"3\" height=\"7.5\" class=\"f\"/>"],"AlignStartVertical":[2,"<rect x=\"3\" y=\"3\" width=\"1.5\" height=\"18\" class=\"f\"/><rect x=\"7.5\" y=\"7.5\" width=\"13.5\" height=\"3\" class=\"f\"/><rect x=\"7.5\" y=\"13.5\" width=\"7.5\" height=\"3\" class=\"f\"/>"],"AlignCenterVertical":[2,"<rect x=\"10.5\" y=\"3\" width=\"1.5\" height=\"18\" class=\"f\"/><rect x=\"3\" y=\"7.5\" width=\"16.5\" height=\"3\" class=\"f\"/><rect x=\"6\" y=\"13.5\" width=\"10.5\" height=\"3\" class=\"f\"/>"],"AlignEndVertical":[2,"<rect x=\"19.5\" y=\"3\" width=\"1.5\" height=\"18\" class=\"f\"/><rect x=\"3\" y=\"7.5\" width=\"13.5\" height=\"3\" class=\"f\"/><rect x=\"9\" y=\"13.5\" width=\"7.5\" height=\"3\" class=\"f\"/>"],"FlowNone":[0.15,"<path d=\"M6.712 5.763A0.75 0.75 0 0 0 5.288 5.763L1.538 17.013A0.75 0.75 0 0 0 2.25 18L9.75 18A0.75 0.75 0 0 0 10.462 17.013zM3.291 16.5L6 8.372L8.709 16.5zM19.5 7.125A4.875 4.875 0 1 0 14.625 12A4.881 4.881 0 0 0 19.5 7.125zM11.25 7.125A3.375 3.375 0 1 1 14.625 10.5A3.375 3.375 0 0 1 11.25 7.125zM21 13.5L12.75 13.5A0.75 0.75 0 0 0 12 14.25L12 19.5A0.75 0.75 0 0 0 12.75 20.25L21 20.25A0.75 0.75 0 0 0 21.75 19.5L21.75 14.25A0.75 0.75 0 0 0 21 13.5zM20.25 18.75L13.5 18.75L13.5 15L20.25 15z\" fill=\"currentColor\"/>"],"FlowVertical":[0.15,"<path d=\"M19.5 12.75L4.5 12.75A1.5 1.5 0 0 0 3 14.25L3 18A1.5 1.5 0 0 0 4.5 19.5L19.5 19.5A1.5 1.5 0 0 0 21 18L21 14.25A1.5 1.5 0 0 0 19.5 12.75zM19.5 18L4.5 18L4.5 14.25L19.5 14.25L19.5 18zM19.5 4.5L4.5 4.5A1.5 1.5 0 0 0 3 6L3 9.75A1.5 1.5 0 0 0 4.5 11.25L19.5 11.25A1.5 1.5 0 0 0 21 9.75L21 6A1.5 1.5 0 0 0 19.5 4.5zM19.5 9.75L4.5 9.75L4.5 6L19.5 6L19.5 9.75z\" fill=\"currentColor\"/>"],"FlowHorizontal":[0.15,"<path d=\"M9.75 3L6 3A1.5 1.5 0 0 0 4.5 4.5L4.5 19.5A1.5 1.5 0 0 0 6 21L9.75 21A1.5 1.5 0 0 0 11.25 19.5L11.25 4.5A1.5 1.5 0 0 0 9.75 3zM9.75 19.5L6 19.5L6 4.5L9.75 4.5zM18 3L14.25 3A1.5 1.5 0 0 0 12.75 4.5L12.75 19.5A1.5 1.5 0 0 0 14.25 21L18 21A1.5 1.5 0 0 0 19.5 19.5L19.5 4.5A1.5 1.5 0 0 0 18 3zM18 19.5L14.25 19.5L14.25 4.5L18 4.5z\" fill=\"currentColor\"/>"],"FlowGrid":[0.15,"<path d=\"M18.75 3.75L5.25 3.75A1.5 1.5 0 0 0 3.75 5.25L3.75 18.75A1.5 1.5 0 0 0 5.25 20.25L18.75 20.25A1.5 1.5 0 0 0 20.25 18.75L20.25 5.25A1.5 1.5 0 0 0 18.75 3.75zM18.75 11.25L12.75 11.25L12.75 5.25L18.75 5.25zM11.25 5.25L11.25 11.25L5.25 11.25L5.25 5.25zM5.25 12.75L11.25 12.75L11.25 18.75L5.25 18.75zM18.75 18.75L12.75 18.75L12.75 12.75L18.75 12.75L18.75 18.75z\" fill=\"currentColor\"/>"],"Constrain":[0.15,"<path d=\"M15.531 8.469A0.75 0.75 0 0 1 15.531 9.531L9.531 15.531A0.75 0.75 0 0 1 8.469 14.469L14.469 8.469A0.75 0.75 0 0 1 15.531 8.469zM20.212 3.788A5.25 5.25 0 0 0 12.788 3.788L9.969 6.605A0.75 0.75 0 0 0 11.031 7.666L13.849 4.853A3.75 3.75 0 0 1 19.152 10.156L16.333 12.974A0.75 0.75 0 0 0 17.393 14.035L20.212 11.212A5.25 5.25 0 0 0 20.212 3.788zM12.969 16.333L10.151 19.151A3.75 3.75 0 1 1 4.849 13.848L7.666 11.031A0.75 0.75 0 0 0 6.605 9.969L3.788 12.788A5.25 5.25 0 0 0 11.212 20.212L14.031 17.393A0.75 0.75 0 0 0 12.969 16.333z\" fill=\"currentColor\"/>"],"DotsThree":[0.15,"<path d=\"M13.125 12A1.125 1.125 0 1 1 12 10.875A1.125 1.125 0 0 1 13.125 12zM18.375 10.875A1.125 1.125 0 1 0 19.5 12A1.125 1.125 0 0 0 18.375 10.875zM5.625 10.875A1.125 1.125 0 1 0 6.75 12A1.125 1.125 0 0 0 5.625 10.875z\" fill=\"currentColor\"/>"],"ChevronDown":[0.15,"<path d=\"M18.826 9.901L12.451 16.276A0.637 0.637 0 0 1 11.549 16.276L5.174 9.901A0.637 0.637 0 0 1 6.076 8.999L12 14.924L17.924 8.999A0.637 0.637 0 0 1 18.826 9.901z\" fill=\"currentColor\"/>"],"ChevronRight":[0.15,"<path d=\"M16.276 12.451L9.901 18.826A0.637 0.637 0 0 1 8.999 17.924L14.924 12L8.999 6.076A0.637 0.637 0 0 1 9.901 5.174L16.276 11.549A0.637 0.637 0 0 1 16.276 12.451z\" fill=\"currentColor\"/>"],"X":[0.15,"<path d=\"M19.281 18.219A0.75 0.75 0 0 1 18.219 19.281L12 13.06L5.781 19.281A0.75 0.75 0 0 1 4.719 18.219L10.94 12L4.719 5.781A0.75 0.75 0 0 1 5.781 4.719L12 10.94L18.219 4.719A0.75 0.75 0 0 1 19.281 5.781L13.06 12z\" fill=\"currentColor\"/>"],"XSmall":[0.15,"<path d=\"M18.189 17.286A0.637 0.637 0 0 1 17.286 18.189L12 12.901L6.714 18.189A0.637 0.637 0 0 1 5.811 17.286L11.099 12L5.811 6.714A0.637 0.637 0 0 1 6.714 5.811L12 11.099L17.286 5.811A0.637 0.637 0 0 1 18.189 6.714L12.901 12z\" fill=\"currentColor\"/>"],"Code":[0.15,"<path d=\"M7.032 9.144L3.605 12L7.032 14.856A0.675 0.675 0 1 1 6.168 15.893L2.118 12.518A0.675 0.675 0 0 1 2.118 11.481L6.168 8.106A0.675 0.675 0 0 1 7.032 9.144zM21.882 11.481L17.832 8.106A0.675 0.675 0 1 0 16.968 9.144L20.395 12L16.968 14.856A0.675 0.675 0 1 0 17.832 15.893L21.882 12.518A0.675 0.675 0 0 0 21.882 11.481zM14.93 3.94A0.675 0.675 0 0 0 14.065 4.345L8.665 19.195A0.675 0.675 0 0 0 9.07 20.06A0.687 0.687 0 0 0 9.3 20.1A0.675 0.675 0 0 0 9.934 19.655L15.335 4.805A0.675 0.675 0 0 0 14.93 3.94z\" fill=\"currentColor\"/>"],"Component":[0.15,"<path d=\"M11.469 10.281A0.75 0.75 0 0 0 12.531 10.281L16.281 6.531A0.75 0.75 0 0 0 16.281 5.469L12.531 1.719A0.75 0.75 0 0 0 11.469 1.719L7.719 5.469A0.75 0.75 0 0 0 7.719 6.531zM12 3.31L14.69 6L12 8.69L9.31 6zM12.531 13.717A0.75 0.75 0 0 0 11.469 13.717L7.719 17.467A0.75 0.75 0 0 0 7.719 18.528L11.469 22.278A0.75 0.75 0 0 0 12.531 22.278L16.281 18.528A0.75 0.75 0 0 0 16.281 17.467zM12 20.69L9.31 18L12 15.31L14.69 18zM22.281 11.469L18.531 7.719A0.75 0.75 0 0 0 17.469 7.719L13.719 11.469A0.75 0.75 0 0 0 13.719 12.531L17.469 16.281A0.75 0.75 0 0 0 18.531 16.281L22.281 12.531A0.75 0.75 0 0 0 22.281 11.469zM18 14.69L15.31 12L18 9.31L20.69 12zM10.281 11.469L6.531 7.719A0.75 0.75 0 0 0 5.469 7.719L1.719 11.469A0.75 0.75 0 0 0 1.719 12.531L5.469 16.281A0.75 0.75 0 0 0 6.531 16.281L10.281 12.531A0.75 0.75 0 0 0 10.281 11.469zM6 14.69L3.31 12L6 9.31L8.69 12z\" fill=\"currentColor\"/>"],"ChatCircleText":[0.15,"<path d=\"M15.75 10.5A0.75 0.75 0 0 1 15 11.25L9 11.25A0.75 0.75 0 0 1 9 9.75L15 9.75A0.75 0.75 0 0 1 15.75 10.5zM15 12.75L9 12.75A0.75 0.75 0 0 0 9 14.25L15 14.25A0.75 0.75 0 0 0 15 12.75zM21.75 12A9.75 9.75 0 0 1 7.418 20.608L4.225 21.672A1.5 1.5 0 0 1 2.328 19.775L3.392 16.582A9.75 9.75 0 1 1 21.75 12zM20.25 12A8.25 8.25 0 1 0 4.857 16.131A0.75 0.75 0 0 1 4.919 16.744L3.75 20.25L7.256 19.081A0.736 0.736 0 0 1 7.493 19.042A0.75 0.75 0 0 1 7.868 19.143A8.25 8.25 0 0 0 20.25 12z\" fill=\"currentColor\"/>"],"Grid2x2":[2,"<path d=\"M12 3.9L12 20.1\"/><path d=\"M3.9 12L20.1 12\"/><rect x=\"3.9000000000000004\" y=\"3.9000000000000004\" width=\"16.200000000000003\" height=\"16.200000000000003\" rx=\"1.8\"/>"],"AutoLayout":[0.15,"<path d=\"M20.25 3.75L3.75 3.75A1.5 1.5 0 0 0 2.25 5.25L2.25 18.75A1.5 1.5 0 0 0 3.75 20.25L20.25 20.25A1.5 1.5 0 0 0 21.75 18.75L21.75 5.25A1.5 1.5 0 0 0 20.25 3.75zM20.25 5.25L20.25 9L3.75 9L3.75 5.25zM3.75 10.5L9 10.5L9 18.75L3.75 18.75zM20.25 18.75L10.5 18.75L10.5 10.5L20.25 10.5L20.25 18.75z\" fill=\"currentColor\"/>"],"ListChecks":[0.15,"<path d=\"M21 12A0.75 0.75 0 0 1 20.25 12.75L12 12.75A0.75 0.75 0 0 1 12 11.25L20.25 11.25A0.75 0.75 0 0 1 21 12zM12 6.75L20.25 6.75A0.75 0.75 0 0 0 20.25 5.25L12 5.25A0.75 0.75 0 0 0 12 6.75zM20.25 17.25L12 17.25A0.75 0.75 0 0 0 12 18.75L20.25 18.75A0.75 0.75 0 0 0 20.25 17.25zM7.719 3.969L5.25 6.44L4.281 5.469A0.75 0.75 0 0 0 3.219 6.531L4.719 8.031A0.75 0.75 0 0 0 5.781 8.031L8.781 5.031A0.75 0.75 0 0 0 7.719 3.969zM7.719 9.969L5.25 12.44L4.281 11.469A0.75 0.75 0 0 0 3.219 12.531L4.719 14.031A0.75 0.75 0 0 0 5.781 14.031L8.781 11.031A0.75 0.75 0 0 0 7.719 9.969zM7.719 15.969L5.25 18.44L4.281 17.469A0.75 0.75 0 0 0 3.219 18.531L4.719 20.031A0.75 0.75 0 0 0 5.781 20.031L8.781 17.031A0.75 0.75 0 0 0 7.719 15.969z\" fill=\"currentColor\"/>"],"EyeOff":[0.15,"<path d=\"M5.055 3.246A0.75 0.75 0 1 0 3.945 4.254L5.749 6.239C2.344 8.329 0.879 11.55 0.815 11.696A0.75 0.75 0 0 0 0.815 12.306C0.847 12.38 1.642 14.14 3.407 15.906C5.759 18.257 8.73 19.5 12 19.5A11.917 11.917 0 0 0 16.882 18.485L18.944 20.754A0.75 0.75 0 1 0 20.054 19.746zM9.492 10.356L13.399 14.654A3 3 0 0 1 9.492 10.356zM12 18C9.114 18 6.593 16.951 4.507 14.883A12.484 12.484 0 0 1 2.344 12C2.783 11.176 4.187 8.87 6.783 7.371L8.47 9.222A4.5 4.5 0 0 0 14.438 15.785L15.819 17.303A10.5 10.5 0 0 1 12 18zM12.563 9.053A0.75 0.75 0 0 1 12.844 7.58A4.515 4.515 0 0 1 16.478 11.577A0.75 0.75 0 0 1 15.802 12.394A0.599 0.599 0 0 1 15.731 12.394A0.75 0.75 0 0 1 14.981 11.713A3.008 3.008 0 0 0 12.563 9.053zM23.183 12.306C23.143 12.394 22.193 14.497 20.055 16.412A0.75 0.75 0 1 1 19.055 15.294A12.447 12.447 0 0 0 21.661 12A12.483 12.483 0 0 0 19.493 9.115C17.407 7.049 14.886 6 12 6A11.097 11.097 0 0 0 10.185 6.147A0.75 0.75 0 1 1 9.938 4.668A12.563 12.563 0 0 1 12 4.5C15.27 4.5 18.241 5.743 20.593 8.095C22.358 9.861 23.152 11.622 23.185 11.696A0.75 0.75 0 0 1 23.185 12.306z\" fill=\"currentColor\"/>"],"Search":[0.15,"<path d=\"M21.531 20.469L16.837 15.776A8.26 8.26 0 1 0 15.776 16.837L20.469 21.531A0.75 0.75 0 0 0 21.531 20.469zM3.75 10.5A6.75 6.75 0 1 1 10.5 17.25A6.758 6.758 0 0 1 3.75 10.5z\" fill=\"currentColor\"/>"],"Eye":[0.15,"<path d=\"M23.185 11.696C23.152 11.622 22.358 9.861 20.593 8.095C18.241 5.743 15.27 4.5 12 4.5S5.759 5.743 3.407 8.095C1.642 9.861 0.844 11.625 0.815 11.696A0.75 0.75 0 0 0 0.815 12.306C0.847 12.38 1.642 14.14 3.407 15.906C5.759 18.257 8.73 19.5 12 19.5S18.241 18.257 20.593 15.906C22.358 14.14 23.152 12.38 23.185 12.306A0.75 0.75 0 0 0 23.185 11.696zM12 18C9.114 18 6.593 16.951 4.507 14.883A12.513 12.513 0 0 1 2.344 12A12.5 12.5 0 0 1 4.507 9.117C6.593 7.049 9.114 6 12 6S17.407 7.049 19.493 9.117A12.512 12.512 0 0 1 21.661 12C20.985 13.262 18.04 18 12 18zM12 7.5A4.5 4.5 0 1 0 16.5 12A4.505 4.505 0 0 0 12 7.5zM12 15A3 3 0 1 1 15 12A3 3 0 0 1 12 15z\" fill=\"currentColor\"/>"],"BlendMode":[0.15,"<path d=\"M16.313 4.477A23.83 23.83 0 0 0 12.427 0.886A0.75 0.75 0 0 0 11.566 0.886A23.83 23.83 0 0 0 7.688 4.477C5.11 7.436 3.75 10.556 3.75 13.5A8.25 8.25 0 0 0 20.25 13.5C20.25 10.556 18.89 7.436 16.313 4.477zM12 20.25A6.758 6.758 0 0 1 5.25 13.5C5.25 8.135 10.45 3.656 12 2.438C13.55 3.656 18.75 8.133 18.75 13.5A6.758 6.758 0 0 1 12 20.25zM17.24 14.376A5.4 5.4 0 0 1 12.875 18.74A0.82 0.82 0 0 1 12.75 18.75A0.75 0.75 0 0 1 12.626 17.26C14.18 16.999 15.498 15.681 15.761 14.124A0.75 0.75 0 0 1 17.241 14.376z\" fill=\"currentColor\"/>"],"Opacity":[0.15,"<path d=\"M15.709 5.53A20.494 20.494 0 0 0 12.367 2.442A0.645 0.645 0 0 0 11.627 2.442A20.494 20.494 0 0 0 8.291 5.53C6.075 8.075 4.905 10.758 4.905 13.29A7.095 7.095 0 0 0 19.095 13.29C19.095 10.758 17.925 8.075 15.709 5.53zM17.805 13.29A5.69 5.69 0 0 1 17.768 13.935L12.645 13.935L12.645 12.645L17.776 12.645Q17.805 12.967 17.805 13.29zM16.466 8.775L12.645 8.775L12.645 7.485L15.619 7.485A14.178 14.178 0 0 1 16.466 8.775zM12.645 17.805L15.643 17.805A5.778 5.778 0 0 1 12.645 19.058zM12.645 16.515L12.645 15.225L17.472 15.225A5.805 5.805 0 0 1 16.827 16.515zM12.645 11.355L12.645 10.065L17.111 10.065A9.42 9.42 0 0 1 17.55 11.355zM14.571 6.195L12.645 6.195L12.645 4.308A20.738 20.738 0 0 1 14.571 6.195zM6.195 13.29C6.195 9.259 9.602 5.815 11.355 4.308L11.355 19.058A5.811 5.811 0 0 1 6.195 13.29z\" fill=\"currentColor\"/>"],"CornerRadius":[0.15,"<path d=\"M5.25 21L5.25 12A6.75 6.75 0 0 1 12 5.25L21 5.25A0.75 0.75 0 0 1 21 6.75L12 6.75A5.25 5.25 0 0 0 6.75 12L6.75 21A0.75 0.75 0 0 1 5.25 21z\" fill=\"currentColor\"/>"],"IndividualCorners":[0.15,"<path d=\"M18.75 7.5L18.75 10.5A0.75 0.75 0 0 1 17.25 10.5L17.25 8.25L15 8.25A0.75 0.75 0 0 1 15 6.75L18 6.75A0.75 0.75 0 0 1 18.75 7.5zM9 15.75L6.75 15.75L6.75 13.5A0.75 0.75 0 0 0 5.25 13.5L5.25 16.5A0.75 0.75 0 0 0 6 17.25L9 17.25A0.75 0.75 0 0 0 9 15.75zM21.75 5.25L21.75 18.75A1.5 1.5 0 0 1 20.25 20.25L3.75 20.25A1.5 1.5 0 0 1 2.25 18.75L2.25 5.25A1.5 1.5 0 0 1 3.75 3.75L20.25 3.75A1.5 1.5 0 0 1 21.75 5.25zM20.25 18.75L20.25 5.25L3.75 5.25L3.75 18.75L20.25 18.75z\" fill=\"currentColor\"/>"]}

function h(tag, cls, ...kids) {
  const node = document.createElement(tag)
  if (cls) node.className = cls
  for (const k of kids) if (k != null) node.append(k)
  return node
}

const px = n => `${n}px`

// A glyph from the editor's set at 16px (14 in the token list's search).
function glyph(name, cls = "") {
  const [stroke, d] = GLYPHS[name]
  const wrap = document.createElement("span")
  wrap.innerHTML = `<svg class="gl ${cls}" viewBox="0 0 24 24" stroke-width="${stroke}" aria-hidden="true">${d}</svg>`
  return wrap.firstChild
}

function loadCss() {
  let link = document.getElementById(CSS_ID)
  if (!link) {
    link = document.createElement("link")
    link.id = CSS_ID
    link.rel = "stylesheet"
    link.href = new URL("./system.css", import.meta.url).href
    link.addEventListener("load", () => { link.dataset.ready = "1" }, { once: true })
    document.head.append(link)
  }
  return link.dataset.ready === "1" || link.sheet
    ? Promise.resolve()
    : new Promise(r => link.addEventListener("load", r, { once: true }))
}

// A height that opens and closes in place (grid rows 0fr ↔ 1fr).
function fold(...kids) {
  const f = h("div", "fold")
  f.append(h("div", "", ...kids))
  return f
}

function head(title, ...tail) {
  return h("div", "sec-head", h("span", "", title), h("span", "tail", ...tail))
}

function iconBtn(name) { return h("span", "ib", glyph(name)) }

function seg(names, on, cls = "") {
  const s = h("div", `seg ${cls}`.trim())
  names.forEach((n, i) => {
    const b = h("span", "", glyph(n))
    if (i === on) b.dataset.on = ""
    s.append(b)
  })
  return s
}

function field(k, v, end) {
  return h("div", "fld", h("span", "k", k), h("span", "v", v), end ? h("span", "end", end) : null)
}

function btn(cls, ...kids) { return h("span", `btn ${cls}`.trim(), ...kids) }

// A cell of the Spacing box: centered on (x, y) of the well.
function cell(x, y, text = "0") {
  const c = h("span", "cell", h("span", "val", text))
  c.style.left = px(x - 16)
  c.style.top = px(y - 12)
  return c
}

function libCard() {
  const tog = h("span", "sk-toggle")
  tog.dataset.on = ""
  return h("div", "lib",
    h("div", "lib-line", h("span", "lib-name", "Design system"), h("span", "lib-acts", tog, glyph("XSmall", "x"))),
    h("code", "lib-path", "https://acme.com/design-system"))
}

function finding(code, file, line, i) {
  const row = h("div", "find",
    h("span", "box"),
    h("div", "sel",
      h("span", "dot"),
      h("span", "lit", code),
      h("span", "hint", "No automatic fix"),
      h("span", "where", h("span", "wf", file), h("span", "wl", `:${line}`), h("span", "off", "off page"))))
  row.style.setProperty("--i", i)
  return row
}

export function mount(root) {
  const ready = loadCss()
  const stage = createStage(root, meta, { className: `${meta.className} st-sys` })
  let ui = {}
  let resting = null // the beat whose rest is on screen; null while an act runs
  let gutter = GUTTER.wide
  let panelH = PANEL_H.wide
  let tab = "system"
  const tell = k => root.dispatchEvent(new CustomEvent("stage:beat", { detail: k, bubbles: true }))

  function render(layout) {
    gutter = GUTTER[layout]
    panelH = PANEL_H[layout]
    stage.scene.querySelectorAll(":scope > :not(.sk-cursor)").forEach(n => n.remove())
    const screen = h("div", "sk-screen")
    const layers = shots(screen, { ...CAP, list: LIST })

    const unit = h("div", "unit")
    // Inline, so place() scales it right even before the sheet has applied.
    unit.style.width = px(COL.w)
    unit.style.height = px(panelH)
    const clip = h("div", "clip")

    // Tabs: Design, Actions (its count once an edit exists), Design system.
    const ind = h("span", "tab-ind")
    const count = h("span", "badge", "1")
    const tabEls = {
      design: h("span", "tab", "Design"),
      actions: h("span", "tab", "Actions", count),
      system: h("span", "tab", "Design system"),
    }
    const tabsRow = h("div", "tabs-row", h("div", "tabs", ind, tabEls.design, tabEls.actions, tabEls.system))

    // ---- Design tab: the headline selected, as edit-base-2400 has it.
    const hFld = field("H", "120", "Hug")
    const bottom = cell(117, 85)
    const well = h("div", "well",
      h("span", "lab-in m", "Margin"),
      h("div", "inner", h("span", "lab-in p", "Padding"), h("span", "cbox", "768 × 120")),
      cell(117, 12), cell(16, 61), cell(219, 61), cell(117, 110),
      cell(117, 37), cell(49, 61), cell(186, 61), bottom)
    const clipRow = h("div", "check-row", h("span", "box"), h("span", "", "Clip content"))
    const desBody = h("div", "tbody",
      h("div", "frame-row", h("span", "", "Frame"), h("span", "tail", iconBtn("Code"), iconBtn("Component"), iconBtn("ChatCircleText"), iconBtn("DotsThree"))),
      h("div", "sec pos", head("Position"), h("div", "lab", "Alignment"),
        h("div", "segs", seg(["AlignStartVertical", "AlignCenterVertical", "AlignEndVertical"], 1), seg(["AlignStartHorizontal", "AlignCenterHorizontal", "AlignEndHorizontal"], 0))),
      h("div", "sec lay", head("Layout", iconBtn("Grid2x2"), iconBtn("AutoLayout")),
        h("div", "lab", "Flow"), seg(["FlowNone", "FlowVertical", "FlowHorizontal", "FlowGrid"], 0, "flow"),
        h("div", "lab", "Resizing"), h("div", "fields", field("W", "768", "Hug"), hFld, iconBtn("Constrain")),
        well, clipRow),
      h("div", "sec app", head("Appearance", iconBtn("Grid2x2"), iconBtn("Eye"), iconBtn("BlendMode")),
        h("div", "fields labs", h("span", "lab", "Opacity"), h("span", "lab", "Corner radius")),
        h("div", "fields", h("div", "fld", glyph("Opacity", "k"), h("span", "v", "100"), h("span", "end", "%")), h("div", "fld", glyph("CornerRadius", "k"), h("span", "v", "0")), iconBtn("IndividualCorners"))),
      h("div", "sec typ", head("Typography", iconBtn("Grid2x2")), h("div", "fields", h("div", "fld wide", h("span", "v", "Hedvig Letters Serif")))))

    // ---- Design system tab: Libraries and DS lint.
    const libCount = h("span", "count", "1")
    const newLib = fold(libCard())
    newLib.classList.add("new-lib")
    const urlText = h("span", "typed")
    const url = h("div", "url", h("span", "ph", "https://"), urlText)
    const add = btn("primary", "Add")
    const disc = h("div", "disc", glyph("ChevronRight"), "Add a file from this project")
    const libs = h("div", "sec libs", head("Libraries", libCount, glyph("ChevronDown", "chev")),
      fold(h("div", "sec-body", newLib, h("div", "add-row", url, add), disc)))

    const audit = btn("run", glyph("ListChecks"), h("span", "run-label", "Audit"))
    const fixAll = btn("primary fix", "Fix all (0)")
    fixAll.dataset.disabled = ""
    const hide = btn("hide", glyph("EyeOff"), "Hide markers")
    const controls = h("div", "controls", audit, fixAll, hide)
    const summary = h("div", "summary", "144 issues · 142 errors · 2 warnings · 0 on this page")
    const group = h("div", "group-head", h("span", "", "Off-scale values"), h("span", "n", "89"))
    summary.style.setProperty("--i", 0)
    group.style.setProperty("--i", 1)
    const results = h("div", "results", summary, group,
      finding("\"max-w-[1400px] mx-auto\"", "features-grid-section.tsx", 9, 2),
      finding("\"flex flex-col it…ll sm:w-[150px]\"", "features-grid-section.tsx", 24, 3))
    const lint = h("div", "sec lint", head("DS lint", glyph("ChevronDown", "chev")),
      h("div", "sec-body", controls, results))
    const sysBody = h("div", "tbody", libs, lint)

    // ---- The token list, outside the panel's clip: it reaches past the
    // panel's left edge, as in the product.
    const rows = {}
    const list = h("div", "pop-rows")
    for (const [name, v] of SCALE) {
      rows[name] = h("div", "pop-row", h("span", "", name), h("span", "pxv", `${v}px`))
      list.append(rows[name])
    }
    const pop = h("div", "pop",
      h("div", "pop-head", h("span", "", "Bottom padding"), glyph("X")),
      h("div", "pop-search", glyph("Search"), h("span", "", "Search")),
      h("div", "pop-group", "Spacing"), list)

    clip.append(tabsRow, desBody, sysBody, h("div", "foot"))
    unit.append(clip, pop)
    const keys = h("div", "sk-keys sys-keys")
    keys.append(keycaps(["Enter"]))
    stage.scene.append(screen, unit, keys)
    ui = { screen, layers, unit, ind, tabEls, count, desBody, sysBody, hFld, bottom, clipRow, libs, libCount, newLib, url, urlText, add, disc, audit, fixAll, hide, results, pop, rows, keys }
  }

  // ---- geometry

  const bounds = () => ({ x: 0, y: 0, w: stage.design.width, h: stage.design.height })
  const from = hgt => ui.layers.rect({ ...COL, h: hgt })
  // The column touches the scene's top, right and bottom edges, so coverRect
  // keeps the unit flush with them: it grows leftward over its own column.
  const lifted = () => coverRect({ w: COL.w, h: panelH }, from(CAP.height), bounds(), { gutter, max: 1 })

  // An element's box in the unit's own px, read with every fold at its end
  // state (a fold mid-open would give a passing height).
  function box(el) {
    const folds = ui.unit.querySelectorAll(".fold")
    folds.forEach(f => { f.style.transition = "none" })
    const u = ui.unit.getBoundingClientRect()
    const e = el.getBoundingClientRect()
    folds.forEach(f => { f.style.transition = "" })
    const s = u.width / ui.unit.offsetWidth || 1
    return { x: (e.left - u.left) / s, y: (e.top - u.top) / s, w: el.offsetWidth, h: el.offsetHeight }
  }

  // A point inside the lifted unit, in scene px.
  function inUnit(el, fx, fy, dx = 0, dy = 0) {
    const r = lifted()
    const k = r.w / COL.w
    const b = box(el)
    return { x: r.x + (b.x + b.w * fx + dx) * k, y: r.y + (b.y + b.h * fy + dy) * k }
  }

  // Rests on the panel's own empty surface, beside the next move.
  function spot(k) {
    if (k < 0) { const r = lifted(); return { x: r.x - 40, y: r.y + r.h * 0.42 } }
    if (k === 0) return inUnit(ui.disc, 0, 0.5, 198)
    if (k === 1) return inUnit(ui.clipRow, 0, 0.5, 190, -6)
    return inUnit(ui.hide, 1, 0, 56)
  }

  // ---- state

  function placeInd(key, instant) {
    const t = ui.tabEls[key]
    if (instant) ui.ind.style.transition = "none"
    ui.ind.style.left = px(t.offsetLeft)
    ui.ind.style.width = px(t.offsetWidth)
    if (instant) { void ui.ind.offsetWidth; ui.ind.style.transition = "" }
  }

  function showTab(key, instant) {
    tab = key
    for (const [k, el] of Object.entries(ui.tabEls)) el.toggleAttribute("data-selected", k === key)
    ui.sysBody.toggleAttribute("data-active", key === "system")
    ui.desBody.toggleAttribute("data-active", key === "design")
    placeInd(key, instant)
    ui.unit.toggleAttribute("data-cut", key === "design")
  }

  // The bottom padding cell: plain 0, a typed draft, a token match, or bound.
  function setCell(state, text) {
    const c = ui.bottom
    c.dataset.state = state
    const v = c.querySelector(".val")
    v.querySelector(".sk-caret")?.remove()
    v.textContent = text ?? (state === "bound" ? "md" : state === "plain" ? "0" : "16")
    ui.hFld.querySelector(".v").textContent = state === "plain" ? "120" : "136"
  }

  // The token list under the cell (or above it when the panel has no room),
  // open on `active`. Its rows are cut where the panel ends, as a list that
  // scrolls.
  function openList(active) {
    const c = box(ui.bottom)
    const full = POP.head + POP.search + POP.group + SCALE.length * POP.row + 8
    const below = c.y + c.h + 4
    const room = panelH - below - 10
    const fits = room >= POP.head + POP.search + POP.group + 3.5 * POP.row
    const hgt = fits ? Math.min(full, room) : full
    ui.pop.style.left = px(POP.x)
    ui.pop.style.top = px(fits ? below : c.y - hgt - 4)
    ui.pop.style.height = px(hgt)
    ui.pop.style.transformOrigin = fits ? "70% 0" : "70% 100%"
    for (const [name, r] of Object.entries(ui.rows)) r.toggleAttribute("data-active", name === active)
    ui.pop.setAttribute("data-open", "")
  }

  const closeList = () => ui.pop.removeAttribute("data-open")

  // The Actions count. With it the strip is too narrow for 8px pill insets,
  // so every pill takes 4px, as the product does below 264px of strip.
  function setCount(on) {
    ui.count.toggleAttribute("data-on", on)
    ui.unit.toggleAttribute("data-count", on)
    placeInd(tab, true)
  }

  function setState(k, { instant }) {
    ui.urlText.querySelector(".sk-caret")?.remove()
    ui.urlText.textContent = ""
    ui.url.removeAttribute("data-focus")
    ui.url.removeAttribute("data-filled")
    ui.newLib.toggleAttribute("data-closed", k < 0)
    ui.libCount.toggleAttribute("data-on", k >= 0)
    ui.libs.toggleAttribute("data-closed", k === 2)
    setCount(k >= 1)
    setCell(k >= 1 ? "bound" : "plain")
    ui.bottom.removeAttribute("data-focus")
    closeList()
    ui.keys.removeAttribute("data-show")
    ui.audit.removeAttribute("data-busy")
    // Audit is the primary while it is alone; once a report exists Fix all
    // and Hide markers join it and it steps down (src/lint/panel.ts).
    ui.audit.toggleAttribute("data-primary", k < 2)
    ui.fixAll.toggleAttribute("data-shown", k === 2)
    ui.hide.toggleAttribute("data-shown", k === 2)
    ui.results.toggleAttribute("data-off", k < 2)
    showTab(k === 1 ? "design" : "system", instant)
  }

  function rest(k, { instant, via }) {
    const snap = instant || via === "mount" || via === "layout" || reduced.matches
    resting = k
    setState(k, { instant: snap })
    ui.layers.show(BACK[k], { instant: snap })
    if (k >= 0) {
      place(ui.unit, lifted())
      ui.unit.setAttribute("data-lifted", "")
      ui.unit.style.boxShadow = "var(--sk-shadow-float)"
      ui.unit.style.opacity = "1"
    } else {
      ui.unit.removeAttribute("data-lifted")
      ui.unit.style.opacity = "0"
    }
    // The panel covers its whole column, so the page steps back by 0.3.
    wash(ui.screen, k >= 0 ? 0.3 : 0, { instant: snap })
    if (via !== "act") stage.cursor.at(spot(k))
    if (via === "jump" && k >= 0) stage.cursor.kind("point").show().rest()
    tell(k)
  }

  // Enter, shown on its keycap while the key goes down.
  async function enter(a) {
    const cap = ui.keys.querySelector(".sk-keycap")
    a.step(() => ui.keys.setAttribute("data-show", ""))
    await a.wait(260)
    a.step(() => cap.setAttribute("data-press", ""))
    await a.wait(120)
    a.step(() => cap.removeAttribute("data-press"))
  }

  async function act(k, a) {
    resting = null
    await ready
    const c = stage.cursor
    const sig = { signal: a.signal }
    a.step(() => tell(k))
    // A rest placed before the sheet applied may have measured an unstyled
    // unit; the beats after the first keep it where the rest put it.
    if (k > 0) a.step(() => place(ui.unit, lifted()))

    if (k === 0) {
      c.kind("point")
      wash(ui.screen, 0.3)
      // It grows out of the inspector column at the capture's scale.
      await lift(ui.unit, { from: from(panelH), to: lifted(), ...sig })
      c.show()
      await c.moveTo(ui.url, { at: { x: 0.36, y: 0.5 }, dur: 640, ...sig })
      await c.press(null, sig)
      a.step(() => { ui.url.setAttribute("data-focus", ""); ui.url.setAttribute("data-filled", "") })
      // The avatar cursor is wider than the line it would sit on, so while the
      // address types it clears the way to just under Add, its next press.
      const clear = c.moveTo(ui.add, { at: { x: 0.5, y: 1.55 }, dur: 520, ...sig })
      await typeInto(ui.urlText, "acme.com/design-system", { cps: 22, keepCaret: true, ...sig })
      await clear
      await c.moveTo(ui.add, { at: { x: 0.66, y: 0.66 }, dur: 320, ...sig })
      await c.press(ui.add, sig)
      a.step(() => {
        ui.urlText.textContent = ""
        ui.url.removeAttribute("data-filled")
        ui.url.removeAttribute("data-focus")
        ui.newLib.removeAttribute("data-closed")
        ui.libCount.setAttribute("data-on", "")
      })
      await a.wait(200)
      await c.moveTo(spot(0), { dur: 600, ...sig })
    }

    if (k === 1) {
      c.kind("point").show()
      // Same spot: the unit stays up and its body swaps to the Design tab.
      a.step(() => { ui.layers.show("base"); setCell("plain"); setCount(false); showTab("design") })
      await a.wait(500)
      await c.moveTo(ui.bottom, { at: { x: 0.94, y: 0.72 }, dur: 760, ...sig })
      // A press selects the cell's text and opens the token list on the
      // nearest token; typing closes it.
      await c.press(ui.bottom, sig)
      a.step(() => { ui.bottom.setAttribute("data-focus", ""); openList("xs") })
      await a.wait(380)
      a.step(() => { closeList(); setCell("draft", "") })
      await typeInto(ui.bottom.querySelector(".val"), "16", { cps: 9, keepCaret: true, ...sig })
      await a.wait(200)
      await enter(a)
      // Committed: 16 equals the token md, so it reads amber with the dotted
      // underline, and the band shows on the page.
      a.step(() => { setCell("match"); setCount(true); ui.layers.show("match", { ms: 200 }) })
      await a.wait(260)
      a.step(() => ui.keys.removeAttribute("data-show"))
      await a.wait(700)
      // First press: the cell. The list opens on the equal token, active.
      await c.press(ui.bottom, sig)
      a.step(() => openList("md"))
      await a.wait(650)
      // Second press: Enter binds it.
      await enter(a)
      a.step(() => { closeList(); setCell("bound"); ui.layers.show("bound", { ms: 200 }) })
      await a.wait(260)
      a.step(() => ui.keys.removeAttribute("data-show"))
      await a.wait(260)
      await c.moveTo(spot(1), { dur: 600, ...sig })
      a.step(() => ui.bottom.removeAttribute("data-focus"))
    }

    if (k === 2) {
      c.kind("point").show()
      // Back to the Design system tab, Libraries folded.
      a.step(() => {
        ui.libs.setAttribute("data-closed", "")
        showTab("system")
      })
      await a.wait(450)
      await c.moveTo(ui.audit, { at: { x: 0.68, y: 0.62 }, dur: 700, ...sig })
      await c.press(ui.audit, sig)
      a.step(() => { ui.audit.setAttribute("data-busy", ""); ui.audit.querySelector(".run-label").textContent = "Auditing…" })
      await a.wait(900)
      // The report lands: Audit steps down, Fix all and Hide markers join it.
      a.step(() => {
        ui.audit.removeAttribute("data-busy")
        ui.audit.querySelector(".run-label").textContent = "Audit"
        ui.audit.removeAttribute("data-primary")
        ui.fixAll.setAttribute("data-shown", "")
        ui.hide.setAttribute("data-shown", "")
        ui.results.removeAttribute("data-off")
      })
      await a.wait(500)
      await c.moveTo(spot(2), { dur: 600, ...sig })
    }
  }

  const dir = director(stage, { render, rest, act, beats: meta.beats })
  // The tab pill is measured, so measure again once the sheet and the fonts
  // are in (a rest can run before either).
  Promise.all([ready, document.fonts.ready]).then(() => {
    if (!ui.unit) return
    stage.root.setAttribute("data-sk-instant", "")
    placeInd(tab, true)
    if (resting !== null && ui.unit.hasAttribute("data-lifted")) place(ui.unit, lifted())
    if (resting !== null) stage.cursor.at(spot(resting))
    void stage.root.offsetWidth
    requestAnimationFrame(() => stage.root.removeAttribute("data-sk-instant"))
  })
  return dir
}
