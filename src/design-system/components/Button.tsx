/**
 * Pill button. Pick the variant by emphasis, not by looks:
 * - `filled`: the one main action in a card, sheet or dialog.
 * - `tonal`: a secondary action that still deserves weight, like "Log a partial amount".
 * - `outlined`: a secondary action on a tonal or colored surface, where tonal would vanish.
 * - `text`: Cancel and other low-emphasis actions.
 *
 * `tone="danger"` only for the confirm button of a destructive dialog, or the text button
 * that opens one. `tone="neutral"` for quiet utility actions like a theme toggle.
 * Sizes: `small` and `medium` in cards, `large` in sheets and dialogs, `icon` for icon-only
 * buttons, which need an aria-label.
 */
export { Button, buttonVariants, type ButtonProps } from '../ui/button'
