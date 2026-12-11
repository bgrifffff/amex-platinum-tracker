# Platinum Benefits Tracker

I got a new Amex Platinum, and its $895 annual fee only pays off if I use ten credits that reset monthly, quarterly, every six months or yearly. The apps that track them charge a subscription, and I wasn't going to pay a fee to keep track of a fee. So I built my own in my free time over three weeks, because I love building products with Claude Code.

## Real transactions, not manual logging

A tracker only works if I don't have to log everything by hand, so I connected it to my card through Plaid. Plaid's secret can't live in a browser, so a small Node server on my laptop holds the access token and the app talks to it. I sign in on americanexpress.com through Plaid, so no password passes through the app, and everything else stays in the browser.

Matching credits to benefits was the hard part. Amex doesn't publish the wording it uses on statement credits, and my real statement said "Platinum Lodging Credit," not the "Fine Hotels + Resorts" name every write-up uses. Credits the rules can't place go to a short sort queue, and one click teaches the app that wording for next time. Uber Cash never appears on the statement, so the app says so and leaves it manual.

## Visual design

I started with a plain blue design, then built a design system: tokens in W3C JSON, 13 components in Storybook, and a DESIGN.md rulebook that Claude reads before changing anything a user sees. Rebuilding on shadcn/ui replaced a 949-line stylesheet with 126 lines. A test fails if a raw hex color appears outside the token files, so the look can't drift.

The final theme is pink glass, matched to a reference template: frosted panels over an animated WebGL gradient drawn from the same tokens. I picked every color by comparing candidates side by side, magnified, in the running app.

## Accessibility

- Every color is checked against WCAG: 4.5:1 for text and 3:1 for icons. The warning color, for example, is 6.2:1 on its chip.
- The animated background and the count-up stop when reduced motion is turned on.
- A screen reader hears each credit as one sentence, like "Airline incidental fee credit. Amex posted $70 of $200," and every change is announced along with how to undo it.

## Working with Claude Code

I had Claude run UX, visual and content design audits. Each one reviewed a single screen, so none noticed that the same button was filled on one card and outlined on every other. I rewrote the brief to compare every repeated element across the app, and that review found 15 more issues, including one credit showing three different statuses at once.
