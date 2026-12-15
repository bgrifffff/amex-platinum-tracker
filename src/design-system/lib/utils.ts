import { clsx, type ClassValue } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

// tailwind-merge only knows Tailwind's built-in sizes (text-sm, text-lg). Without this list it
// reads our type scale (text-body) as a color, and drops the real color class (text-on-primary)
// as a duplicate. Keep it in step with the --text-* sizes in globals.css.
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      'font-size': [{ text: ['display', 'title-lg', 'title-md', 'body', 'body-sm', 'label', 'label-sm'] }],
      // Our motion scale is named, not numeric, so tailwind-merge can't spot two durations or
      // two easings fighting without this. Keep in step with the --ds-motion-* tokens.
      duration: [{ duration: ['short', 'medium', 'long', 'emphasis', 'reveal'] }],
      ease: [{ ease: ['standard', 'spring'] }],
    },
  },
})

/** Join class names, letting later Tailwind classes override earlier ones. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Reads a motion duration token in milliseconds, so animation driven from JavaScript runs on
 * the same scale as animation driven from CSS. `name` is a token, like
 * `--ds-motion-duration-reveal`; `fallback` covers server rendering and tests, where there is
 * no stylesheet to read.
 */
export function motionDuration(name: string, fallback: number): number {
  if (typeof window === 'undefined') return fallback
  const raw = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  if (raw.endsWith('ms')) return parseFloat(raw) || fallback
  if (raw.endsWith('s')) return (parseFloat(raw) || fallback / 1000) * 1000
  return fallback
}
