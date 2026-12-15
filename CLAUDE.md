# Platinum Benefits Tracker

Before changing anything a user sees (components, styles, colors, layout or UI copy), read
`DESIGN.md`. It says which design-system component, token and wording to use.

- Run the app: `npm run dev:all` (web on 5273, Plaid bridge on 5274).
- Browse the design system: `npm run storybook` (port 6006).
- Rebuild tokens after editing `src/design-system/tokens/*.tokens.json`: `npm run tokens`.
- Tests: `npm test`. Type-check and build: `npm run build`.
- Host the Plaid bridge so a phone can sync: `DEPLOY.md`. A published bridge needs
  `BRIDGE_TOKEN` and refuses to start without one; the app keeps the address and that code
  on the device, under Amex connection, never in the build.
- Check the credits' fine print against Amex: `npm run check:terms` (`--dry` to skip writing).
  A credit's rule lives in `src/terms.ts`, not in the `note` on `src/benefits.ts`, whenever
  it has a start date or a source worth watching.
