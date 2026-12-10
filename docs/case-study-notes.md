# Case study notes

Running notes for the write-up. Screenshots are in `docs/case-study/screenshots/`, named
`<stage>-<tab>-<desktop|phone>-<light|dark>.png`. Recapture with
`node scripts/case-study-screenshots.mjs <url> docs/case-study/screenshots <stage> "<tabs>"`.

## Stage 1: the original (commit a8081f7)

- Five tabs: Now, By category, Grid, Sync, Settings.
- Five stat numbers above the fold, two of which were always the same (,089 twice).
- Every card carried an amber "21 days left!" badge, and most also a red "Not enrolled", so
  the urgency signal was noise.
- Six or seven same-weight controls per card.

## Stage 2: the redesign (after a UX audit and a visual design audit)

- Two expert reviews (UX, visual) ran in parallel and agreed on most points.
- Tabs went from 5 to 3 (Now, Year, Settings); Sync moved into Settings.
- The brand blue (#008CFF) failed contrast with white text (3.4:1), so text-bearing blue
  became #0074D9 (4.7:1) and the bright blue was kept for fills.
- Status colors got fixed meanings: red is 7 days or fewer, amber is "Not enrolled" only,
  green is used.
- One main button per card, Undo on every change instead of confirm dialogs.

## Stage 3: the design system

- Tokens in W3C JSON with a usage note on each, built to CSS by Style Dictionary.
- 13 components, Storybook with light/dark, DESIGN.md as the rules file for people and AI.
- Decision: Material 3 as the look, not as a library (Google's web components are in
  maintenance mode).
- Decision: rebuild on shadcn/ui. At this point 52 of the      949 lines in styles.css
  targeted Radix Themes' internal classes, mostly to undo its defaults.

## Stage 4: shadcn rebuild

Not started yet.
