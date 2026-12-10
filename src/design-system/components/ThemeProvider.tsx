import { useEffect, type ReactNode } from 'react'

export interface ThemeProviderProps {
  /** Light or dark. The tokens switch with it; nothing else needs to. */
  appearance: 'light' | 'dark'
  /**
   * The app's root provider also sets the mode on <html>, so menus and dialogs, which
   * render outside the app's tree, match. Pass false for a nested preview, like a
   * docs page that shows both modes side by side.
   */
  root?: boolean
  children: ReactNode
}

/** Sets light or dark mode for everything inside it. Wrap the app in exactly one. */
export function ThemeProvider({ appearance, root = true, children }: ThemeProviderProps) {
  useEffect(() => {
    if (!root) return
    const html = document.documentElement
    html.classList.toggle('dark', appearance === 'dark')
    return () => html.classList.remove('dark')
  }, [appearance, root])

  return (
    <div className={appearance === 'dark' ? 'dark contents' : 'light contents'} data-appearance={appearance}>
      {children}
    </div>
  )
}
