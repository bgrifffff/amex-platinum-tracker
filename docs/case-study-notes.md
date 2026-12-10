# Case study notes

Running notes for the write-up. Screenshots are in `docs/case-study/screenshots/`, named
`<stage>-<tab>-<desktop|phone>-<light|dark>.png`. Recapture with
`node scripts/case-study-screenshots.mjs <url> docs/case-study/screenshots <stage> "<tabs>"`.

## Stage 1: the original (commit a8081f7)

- Five tabs: Now, By category, Grid, Sync, Settings.
- Five stat numbers above the fold, two of which were always the same ($1,089 twice).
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
- Decision: rebuild on shadcn/ui. At this point 52 of the 949 lines in styles.css
  targeted Radix Themes' internal classes, mostly to undo its defaults.

## Stage 4: shadcn rebuild

- Same look, new foundation. The `3-shadcn` screenshots match the `2-redesign` ones.
- `styles.css` (949 lines) is gone. In its place is `globals.css` (126 lines), which maps each
  token to a Tailwind class, plus the generated `tokens.css`. The 52 lines fighting Radix
  Themes' defaults went with it.
- Inline `style={{}}` objects in the screens went from 43 to 3, and the 3 left are computed
  values (a view transition name, a grid's column count).
- `@radix-ui/themes` is uninstalled. The primitives are 10 shadcn/ui files copied into the
  repo and restyled, so every class is visible and editable instead of hidden in a package.
- Token names became class names: `--ds-color-primary-container` is `bg-primary-container`.
  That's the main reason AI can work with it: the rules file, the tokens and the code all
  use the same words.
- A test now fails if a hex, `rgb()` or `hsl()` appears outside the token files. I checked it
  by planting `#ff0000` in a file and watching it fail.
- Snag worth mentioning: shadcn's current files assume React 19, and this app runs React 18,
  so buttons used as menu triggers broke until they forwarded refs. The browser console
  caught it on the first load.

## Stage 5: Content design audit and navigation

- Problem I flagged: the top nav gave Settings the same weight as the two views, and "Now" and "Year" named time spans, not what's in them.
- I had a content design agent audit the app. It found skipping named six ways, "open" used for both a state and a verb, "logged" applied to the fee, and Plaid jargon in errors.
- Settings moved to a gear in the header and opens as its own page with a back arrow. The views became a full-width segmented button: "Current credits" and "Calendar."
- Its "to review" badge became a dot on the gear plus a "credits need sorting" prompt in Current credits, so the queue doesn't get buried.
- Standardized terms: credit, log (action) and used (state), missed, skipped, available.
