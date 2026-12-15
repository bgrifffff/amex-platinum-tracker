import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
/**
 * Where the linked item and its transactions live. A hosted box keeps this on a mounted
 * volume, which is the difference between surviving a redeploy and asking her to link her
 * Amex again every time the bridge ships. Locally it stays in the repo's gitignored data/.
 */
const DATA_DIR = process.env.DATA_DIR || join(here, '..', 'data')
const FILE = join(DATA_DIR, 'store.json')

const EMPTY = {
  /** Plaid access token for the linked Amex item. Never sent to the browser. */
  accessToken: null,
  itemId: null,
  institutionName: null,
  /** Plaid /transactions/sync cursor. */
  cursor: null,
  lastSyncedAt: null,
  /** Raw transactions we have seen, keyed by transaction_id. */
  transactions: {},
}

export function load() {
  if (!existsSync(FILE)) return structuredClone(EMPTY)
  try {
    return { ...structuredClone(EMPTY), ...JSON.parse(readFileSync(FILE, 'utf8')) }
  } catch {
    return structuredClone(EMPTY)
  }
}

export function save(state) {
  if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true })
  writeFileSync(FILE, JSON.stringify(state, null, 2), { mode: 0o600 })
}

export function update(fn) {
  const state = load()
  const next = fn(state) ?? state
  save(next)
  return next
}
