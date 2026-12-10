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
- Settings moved to a gear in the header and opens as its own page with a back arrow.
- First try at the two views: a segmented button labeled "Current credits" and "Calendar." I rejected it as still confusing. The labels weren't parallel: one named a set of credits, the other a format, and both views show the same credits.
- I checked how comparable apps handle it. Rocket Money puts a calendar and an upcoming list on one Recurring page. The Amex app and AwardWallet show each credit's progress for the month or the year. None splits them behind a two-way switch.
- So I dropped the switch. The credits list is the only main page, and the year grid is a "See the full year" link in the hero, next to the fee progress it explains. No tab label needed.
- Its "to review" badge became a dot on the gear plus a "credits need sorting" prompt in Current credits, so the queue doesn't get buried.
- Standardized terms: credit, log (action) and used (state), missed, skipped, available.
- Bug worth telling: I asked for white text on the filled button, and the token change didn't show up. The cause was tailwind-merge, which shadcn's `cn()` uses. It didn't know the custom type scale, read `text-body` as a color and silently dropped `text-on-primary`. The fix taught it the scale, and a test now guards it. The token was right all along; the class never reached the page.

## Stage 6: Reviews that check consistency, not just screens

- What I caught: the "Log $X spent" button was filled on the first card and outlined on every other card. The same action looked like two different actions.
- Where it came from: an earlier UX review recommended it, to keep a list of eight cards from showing eight loud buttons. It fixed too much emphasis by breaking consistency, and nobody checked the fix against the rest of the app.
- Why reviews missed it: each one looked at a single screen. None compared repeated parts side by side, and the content audit was scoped to copy only.
- What changed in the brief: the next review had explicit passes for consistency (every repeated element compared across instances), the rulebook (each use checked against DESIGN.md), hierarchy and interaction. It ran on the live app in light, dark and phone sizes, and every finding had to name the rule it broke.
- What it found (15 issues), for example:
  - One credit showed three statuses at once: green "Credit posted" on its card, "Partly used" in the year grid and amber "Amount differs" in Settings.
  - The enrollment banner told me to enroll in credits Amex had already paid.
  - Today's square in the year grid used the same ring as keyboard focus, and skipped squares looked exactly like available ones.
  - Dates appeared in five formats.
- Then a second review for action hierarchy, from my rule: primary actions get primary buttons, secondary get secondary. It found destructive actions styled four different ways, filters styled louder than the actions that matter, and a Disconnect that deleted synced data with no confirmation.
- Process lesson: two Claude sessions editing one checkout collided. One committed with `git add -A` and swept the other's unfinished work into its commits. The fix was to say up front who owns which files and to commit only named files.
