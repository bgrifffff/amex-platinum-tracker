import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './design-system/globals.css'
import App from './App'

const el = document.getElementById('root')
if (!el) throw new Error('#root not found')

function render(root: HTMLElement) {
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}

// The demo build swaps the Plaid bridge for sample data before the app first asks for it.
// On a desktop it opens in a device preview, which loads the app itself in an iframe
// (`?frame=1`). On a real phone or tablet, or inside that iframe, the app fills the screen.
if (import.meta.env.VITE_DEMO === '1') {
  void import('./demo').then(async () => {
    const inFrame = window.self !== window.top || new URLSearchParams(location.search).has('frame')
    const desktop = window.matchMedia('(min-width: 1024px) and (hover: hover)').matches
    // Inside a device frame, hide the desktop scrollbar: phones and tablets overlay theirs.
    if (window.self !== window.top) {
      document.documentElement.classList.add('in-device')
      void import('./dragScroll').then((m) => m.enableDragScroll())
    }
    const { DevicePreview, FullScreenBar, DesignSystemView } = desktop ? await import('./DevicePreview') : {}
    // Full screen on a desktop is the app alone in the tab, with a way back to the devices.
    if (inFrame && window.self === window.top && FullScreenBar) {
      return createRoot(el).render(<StrictMode><FullScreenBar /><App /></StrictMode>)
    }
    if (inFrame || !DevicePreview) return render(el)
    if (DesignSystemView && new URLSearchParams(location.search).has('design-system')) {
      return createRoot(el).render(<StrictMode><DesignSystemView /></StrictMode>)
    }
    createRoot(el).render(<StrictMode><DevicePreview /></StrictMode>)
  })
} else render(el)
