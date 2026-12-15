import { afterEach, beforeAll, describe, expect, it } from 'vitest'
import { load } from './store'

const KEY = 'amex-platinum-tracker.v1'

/**
 * The unit project runs in Node, which has no localStorage, and the only thing under test
 * here is what `load` makes of what it finds there. A Map is enough of a Storage for that
 * and keeps the suite free of a DOM dependency it otherwise does not need.
 */
beforeAll(() => {
  const store = new Map<string, string>()
  globalThis.localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, String(v)),
    removeItem: (k: string) => void store.delete(k),
    clear: () => store.clear(),
    key: (i: number) => [...store.keys()][i] ?? null,
    get length() { return store.size },
  } as Storage
})

afterEach(() => localStorage.clear())

describe('who gets sent through setup', () => {
  it('sends someone with nothing stored', () => {
    expect(load().onboarded).toBe(false)
  })

  /** The migration that matters: an install predating the flag has already been set up. */
  it('spares an install from before the flag existed', () => {
    localStorage.setItem(KEY, JSON.stringify({
      version: 1, annualFee: 895, cardOpened: '2025-01-15',
      claims: { hotel: { '2025-H1': { used: 300, at: '2025-02-01T00:00:00.000Z' } } },
      overrides: {}, oneOffs: {}, enrolled: {}, skipped: {},
    }))
    expect(load().onboarded).toBe(true)
  })

  it('remembers someone who finished it', () => {
    localStorage.setItem(KEY, JSON.stringify({ version: 1, claims: {}, onboarded: true }))
    expect(load().onboarded).toBe(true)
  })

  it('sends back someone who asked to start over', () => {
    localStorage.setItem(KEY, JSON.stringify({ version: 1, claims: {}, onboarded: false }))
    expect(load().onboarded).toBe(false)
  })

  it('sends someone whose stored state is unreadable', () => {
    localStorage.setItem(KEY, 'not json')
    expect(load().onboarded).toBe(false)
  })
})
