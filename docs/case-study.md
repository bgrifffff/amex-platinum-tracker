# A smarter way to track credit card benefits

When I opened a new credit card recently, I realized that getting its full value meant keeping track of ten credits that reset on four different schedules. I love building products with Claude Code in my spare time, so I turned this into a personal side project. Over three weeks, I designed and built an application that shows me which credits I've used, how much remains, and when each expires.

## Automating benefit tracking

The value of a tracker diminishes if maintaining it requires manual effort, so I integrated Plaid with a local Node.js server to securely retrieve transaction data and statement credits directly from my credit card account. Because statement descriptions don't always correspond to advertised benefit names, I developed a matching system that learns from user input, reserving manual tracking for benefits that cannot be reconciled against transaction data.

## Embedding design standards in the codebase

Beyond automating the experience, I wanted to establish a design foundation that would preserve its quality as the product evolved. I drew on Material 3 and customized shadcn/ui components, reducing custom CSS by 87%.

To establish a single source of truth for design and implementation, I defined a set of design tokens in W3C JSON format, built a dedicated Storybook to showcase and document 13 components, and authored a DESIGN.md rulebook that guides Claude's implementation decisions. Every variant and state appears there in both light and dark, alongside the color, type, and spacing foundations. The Storybook also runs as part of the test suite, so a component that drifts from the system fails.

The design tokens govern everything from the frosted glass surfaces to the animated WebGL gradient. By documenting WCAG 2.2 AA contrast ratios and color usage constraints directly within the tokens and enforcing their usage through automated tests, I established mechanisms for preserving visual consistency and accessibility as the product evolves. The experience also supports reduced motion preferences and screen reader interactions.

## Designing for device fidelity

To demonstrate how the experience adapts to different form factors, I built an interactive portfolio demo using viewport dimensions and corner geometry derived directly from Xcode's CoreSimulator specifications. Rather than scaling the interface to fit each device frame, I render the live application within device-specific iframes, preserving its responsive layouts, breakpoints, and interaction patterns across mobile, tablet, and foldable devices.

## Evaluating the product as a system

My approach to quality extended beyond the implementation of individual components to how consistently they functioned throughout the experience. I ran three Claude Code subagents in parallel to audit the product from UX, visual design, and content design perspectives. While these reviews surfaced 58 findings, none identified inconsistencies between instances of the same component.

By restructuring the audit methodology to evaluate recurring components, interaction patterns, and states across the application, I uncovered 15 additional issues.

This is where I see tremendous value in bringing design expertise into AI-assisted development. Our ability to think in systems informs not only the experiences we create, but also the standards that govern their implementation and the mechanisms through which we maintain their quality.
