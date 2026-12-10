import { clsx, type ClassValue } from 'clsx'
import { extendTailwindMerge } from 'tailwind-merge'

// tailwind-merge only knows Tailwind's built-in sizes (text-sm, text-lg). Without this list it
// reads our type scale (text-body) as a color, and drops the real color class (text-on-primary)
// as a duplicate. Keep it in step with the --text-* sizes in globals.css.
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      'font-size': [{ text: ['display', 'title-lg', 'title-md', 'body', 'body-sm', 'label', 'label-sm'] }],
    },
  },
})

/** Join class names, letting later Tailwind classes override earlier ones. */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
