/**
 * Demo mode, for a static build with no Plaid bridge (`npm run build:demo`).
 *
 * It answers the app's /api calls with a linked card and a year of sample statement
 * credits, and resets enrollment and a card-opened date on every load. Everything is
 * invented; no real account is touched. The dates follow today, so the demo never
 * goes stale.
 *
 * By December the sample has earned back $795 of the $895 fee (89%): close, not there.
 * It never passes 90%.
 */
import type { Txn } from './matching'

const now = new Date()
const year = now.getFullYear()
const month = now.getMonth() // 0-based

function iso(m: number, d: number): string {
  return `${year}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
}

let n = 0
function txn(name: string, amount: number, m: number, d: number, merchant: string | null = null): Txn | null {
  const date = new Date(year, m, d)
  if (date.getTime() > now.getTime()) return null
  n += 1
  return { id: `demo-${n}`, date: iso(m, d), name, merchant, amount, pending: false, category: null }
}

function buildTxns(): Txn[] {
  const out: (Txn | null)[] = []
  // Monthly digital entertainment: used most months, skipped twice.
  for (let m = 0; m <= month; m++) {
    if (m === 4 || m === 8) continue
    out.push(txn('DISNEY PLUS', 25, m, 3, 'Disney+'))
    out.push(txn('PLATINUM DIGITAL ENTERTAINMENT CREDIT', -25, m, 5))
  }
  // Resy: Q3 and Q4 used in full, Q2 partly.
  out.push(txn('RESY*LILIA BROOKLYN', 50, 4, 9, 'Resy'))
  out.push(txn('PLATINUM RESY CREDIT', -50, 4, 11))
  out.push(txn('RESY*DON ANGIE', 118, 7, 22, 'Resy'))
  out.push(txn('PLATINUM RESY CREDIT', -100, 7, 24))
  out.push(txn('RESY*CARBONE NEW YORK', 142, 10, 14, 'Resy'))
  out.push(txn('PLATINUM RESY CREDIT', -100, 10, 16))
  // Lululemon: Q1, Q2 and Q4.
  out.push(txn('LULULEMON ATHLETICA', 98, 2, 2, 'lululemon'))
  out.push(txn('PLATINUM LULULEMON CREDIT', -75, 2, 4))
  out.push(txn('LULULEMON ATHLETICA', 75, 5, 18, 'lululemon'))
  out.push(txn('PLATINUM LULULEMON CREDIT', -75, 5, 20))
  out.push(txn('LULULEMON ATHLETICA', 112, 10, 7, 'lululemon'))
  out.push(txn('PLATINUM LULULEMON CREDIT', -75, 10, 9))
  // Airline.
  out.push(txn('DELTA AIR LINES BAGGAGE FEE', 70, 5, 30, 'Delta'))
  out.push(txn('PLATINUM AIRLINE FEE CREDIT', -70, 6, 2))
  // A money-in line with no rule, so the sort queue has one item to show.
  out.push(txn('PLATINUM TRAVEL CREDIT ADJ', -50, Math.max(0, month - 1), 12))
  // An ordinary refund, which the app keeps out of the queue.
  out.push(txn('TARGET RETURN', -34.18, Math.max(0, month - 1), 20, 'Target'))
  return out.filter((t): t is Txn => t !== null)
}

const TXNS = buildTxns()
let linked = true

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

const realFetch = window.fetch.bind(window)
window.fetch = async (input, init) => {
  const url = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url
  const path = new URL(url, location.href).pathname
  if (!path.startsWith('/api/')) return realFetch(input, init)
  switch (path) {
    case '/api/status':
      return json({
        linked,
        institutionName: linked ? 'American Express (demo)' : null,
        lastSyncedAt: linked ? new Date(Date.now() - 3 * 3600_000).toISOString() : null,
        transactionCount: linked ? TXNS.length : 0,
        env: 'demo',
      })
    case '/api/transactions':
      return json({ transactions: linked ? TXNS : [] })
    case '/api/sync':
      return json({ ok: true })
    case '/api/unlink':
      linked = false
      return json({ ok: true })
    default:
      return json({ error: 'Connecting a real card is turned off in this demo.' }, 400)
  }
}

// Every load: mark every credit enrolled and set a card-opened date, so the demo shows a
// lived-in year instead of a row of "Not enrolled" warnings. It resets each time so that
// credits a visitor logged earlier can't push the total past 90%.
const STORE = 'amex-platinum-tracker.v1'
// The demo opens in light mode whatever the system setting; Settings can still switch it.
if (!localStorage.getItem('amex-platinum-tracker.theme')) localStorage.setItem('amex-platinum-tracker.theme', 'light')
{
  const enrolled: Record<string, boolean> = {}
  for (const id of ['hotel', 'airline', 'resy', 'lululemon', 'digital-entertainment', 'uber-one', 'clear', 'equinox', 'oura', 'walmart-plus', 'saks']) {
    enrolled[id] = true
  }
  localStorage.setItem(STORE, JSON.stringify({
    version: 1,
    annualFee: 895,
    cardOpened: `${year - 1}-03-15`,
    claims: {},
    overrides: {},
    oneOffs: {},
    enrolled,
    skipped: {},
  }))
}
