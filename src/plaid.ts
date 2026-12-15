import { useCallback, useEffect, useState } from 'react'
import type { Txn } from './matching'
import type { LearnedRule } from './matching'

export interface BridgeStatus {
  linked: boolean
  institutionName: string | null
  lastSyncedAt: string | null
  transactionCount: number
  env: string
}

const LEARNED_KEY = 'amex-platinum-tracker.learned'
const DISMISSED_KEY = 'amex-platinum-tracker.dismissed'

/**
 * Where the Plaid bridge lives.
 *
 * On the web this is empty, so `/api/status` stays a same-origin path and Vite's dev proxy
 * (or whatever serves the built site) forwards it. A packaged app has no proxy and no server
 * of its own: it loads from `capacitor://localhost`, where a relative `/api` resolves to the
 * app bundle and finds nothing. There it needs the bridge's full address, which is also the
 * thing that has to change when the bridge stops being a process on one laptop.
 *
 * Set `VITE_API_BASE` at build time, with no trailing slash.
 */
const API_BASE = (import.meta.env.VITE_API_BASE ?? '').replace(/\/$/, '')

async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
  })
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new Error(body.error || `${path} failed (${res.status})`)
  }
  return res.json() as Promise<T>
}

export function useBridge() {
  const [status, setStatus] = useState<BridgeStatus | null>(null)
  const [txns, setTxns] = useState<Txn[]>([])
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  /** null until we know; false means the Plaid server is not running. */
  const [online, setOnline] = useState<boolean | null>(null)

  const [learned, setLearned] = useState<LearnedRule[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(LEARNED_KEY) ?? '[]') as LearnedRule[]
    } catch {
      return []
    }
  })

  /** Transaction ids the user has said are not benefit credits. */
  const [dismissed, setDismissed] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(DISMISSED_KEY) ?? '[]') as string[]
    } catch {
      return []
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem(DISMISSED_KEY, JSON.stringify(dismissed))
    } catch { /* storage blocked */ }
  }, [dismissed])

  const dismiss = useCallback((id: string) => {
    setDismissed((prev) => (prev.includes(id) ? prev : [...prev, id]))
  }, [])

  const undismiss = useCallback((id: string) => {
    setDismissed((prev) => prev.filter((x) => x !== id))
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem(LEARNED_KEY, JSON.stringify(learned))
    } catch { /* storage blocked */ }
  }, [learned])

  const refresh = useCallback(async () => {
    try {
      const s = await api<BridgeStatus>('/api/status')
      setStatus(s)
      setOnline(true)
      if (s.linked) {
        const { transactions } = await api<{ transactions: Txn[] }>('/api/transactions')
        setTxns(transactions)
      } else {
        setTxns([])
      }
      setError(null)
    } catch (e) {
      setOnline(false)
      setStatus(null)
      setError(e instanceof Error ? e.message : String(e))
    }
  }, [])

  useEffect(() => { void refresh() }, [refresh])

  const sync = useCallback(async () => {
    setBusy(true)
    setError(null)
    try {
      await api('/api/sync', { method: 'POST' })
      await refresh()
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }, [refresh])

  const unlink = useCallback(async () => {
    setBusy(true)
    try {
      await api('/api/unlink', { method: 'POST' })
      await refresh()
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }, [refresh])

  const teach = useCallback((pattern: string, benefitId: string) => {
    setLearned((prev) => [...prev.filter((l) => l.pattern !== pattern), { pattern, benefitId }])
  }, [])

  const forget = useCallback((pattern: string) => {
    setLearned((prev) => prev.filter((l) => l.pattern !== pattern))
  }, [])

  return {
    status, txns, error, busy, online, learned, dismissed,
    refresh, sync, unlink, teach, forget, dismiss, undismiss, setError,
  }
}

export async function createLinkToken(): Promise<string> {
  const { linkToken } = await api<{ linkToken: string }>('/api/link-token', { method: 'POST' })
  return linkToken
}

export async function exchangePublicToken(publicToken: string, institutionName?: string): Promise<void> {
  await api('/api/exchange', {
    method: 'POST',
    body: JSON.stringify({ publicToken, institutionName }),
  })
}
