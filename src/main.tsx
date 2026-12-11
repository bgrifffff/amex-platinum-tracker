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
if (import.meta.env.VITE_DEMO === '1') void import('./demo').then(() => render(el))
else render(el)
