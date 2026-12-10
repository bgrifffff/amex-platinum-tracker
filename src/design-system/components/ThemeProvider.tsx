import { Theme } from '@radix-ui/themes'
import type { ReactNode } from 'react'

export interface ThemeProviderProps {
  /** Light or dark. The tokens switch with it; nothing else needs to. */
  appearance: 'light' | 'dark'
  children: ReactNode
}

/**
 * Wraps the app (or a story) in Radix Themes with the settings the tokens expect.
 * Use this instead of Radix `<Theme>` so accent, gray, radius and panel stay fixed.
 */
export function ThemeProvider({ appearance, children }: ThemeProviderProps) {
  return (
    <Theme appearance={appearance} accentColor="blue" grayColor="slate" radius="full" panelBackground="solid">
      {children}
    </Theme>
  )
}
