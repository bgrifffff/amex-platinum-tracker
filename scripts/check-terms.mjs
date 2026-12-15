/**
 * Watches the fine print on each credit and reports when a source page stops saying what
 * `src/terms.ts` records.
 *
 * It deliberately does not diff the pages. Amex rewrites its markup and its marketing
 * constantly, so a text diff is almost entirely noise, and a watcher that cries wolf every
 * week is one nobody reads. Instead each record names a few short phrases that carry the
 * rule itself, and the only thing reported is one of those going missing. That is a signal
 * worth a person's attention: either the rule changed, or the page moved and the record now
 * has no source behind it. Both need a human.
 *
 *   node scripts/check-terms.mjs          report, and write src/terms-alerts.json
 *   node scripts/check-terms.mjs --dry    report only
 *
 * Exits 1 when something changed, so CI can act on it.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const dry = process.argv.includes('--dry')

/**
 * Reads the TERMS literal out of the TypeScript source rather than importing it, so the
 * checker needs no build step and can run from a bare checkout in CI.
 */
function loadTerms() {
  const src = readFileSync(join(root, 'src/terms.ts'), 'utf8')
  // Records may name a shared URL by a const rather than repeating it, so resolve those
  // first. Without this a record's sources parse as empty and the credit goes unwatched.
  const consts = Object.fromEntries(
    [...src.matchAll(/^const ([A-Z][A-Z0-9_]*) = '([^']+)'/gm)].map((m) => [m[1], m[2]]),
  )
  const out = {}
  // Each record: an id, then the first sources/expect/checked arrays that follow it.
  const block = /^ {2}'?([a-z0-9-]+)'?: \{$/gm
  let m
  while ((m = block.exec(src))) {
    const rest = src.slice(m.index)
    const end = rest.indexOf('\n  },')
    const body = rest.slice(0, end === -1 ? undefined : end)
    const list = (name) => {
      const hit = new RegExp(`${name}: \\[([^\\]]*)\\]`, 's').exec(body)
      if (!hit) return []
      return hit[1]
        .split(',')
        .map((part) => part.trim())
        .filter(Boolean)
        .map((part) => {
          const quoted = /^'(.*)'$/s.exec(part)
          if (quoted) return quoted[1]
          return consts[part] ?? null
        })
        .filter((v) => v !== null)
    }
    const checked = /checked: '([^']+)'/.exec(body)
    out[m[1]] = { sources: list('sources'), expect: list('expect'), checked: checked?.[1] ?? null }
  }
  return out
}

/** Page text, roughly: tags out, entities for the ones that matter, whitespace collapsed. */
function readable(html) {
  return html
    .replace(/<(script|style|noscript)[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;|&#160;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#8217;|&rsquo;/g, '’')
    .replace(/[‐-―]/g, '-')
    .replace(/\s+/g, ' ')
}

async function fetchText(url) {
  const res = await fetch(url, {
    redirect: 'follow',
    headers: {
      // A generic client name: nothing here identifies whose tracker is asking.
      'User-Agent': 'platinum-benefits-tracker/1.0 (terms watcher)',
      Accept: 'text/html,application/xhtml+xml',
    },
  })
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  return readable(await res.text())
}

const terms = loadTerms()
const ids = Object.keys(terms)
if (ids.length === 0) {
  console.error('No records in src/terms.ts. Nothing to check.')
  process.exit(1)
}

const today = new Date().toISOString().slice(0, 10)
const alerts = {}
const unreachable = []
const broken = []

for (const id of ids) {
  const { sources, expect } = terms[id]
  // A record that parses to nothing is a bug in the record or in this loader, not a credit
  // with no rule. Skipping it quietly would leave the credit unwatched and say everything
  // was fine, which is the one answer this script must never give wrongly.
  if (expect.length === 0 || sources.length === 0) {
    console.error(`BROKEN   ${id}: ${sources.length} sources, ${expect.length} phrases parsed`)
    broken.push(id)
    continue
  }

  /** A phrase counts as present if ANY source still carries it. */
  const seen = new Set()
  let read = 0
  for (const url of sources) {
    let text
    try {
      text = await fetchText(url)
    } catch (err) {
      unreachable.push(`${id}  ${url}  ${err.message}`)
      continue
    }
    read += 1
    const hay = text.toLowerCase()
    for (const phrase of expect) if (hay.includes(phrase.toLowerCase())) seen.add(phrase)
  }

  // Every source failing is a fetch problem, not a terms change. Saying otherwise would
  // raise an alert every time Amex blocks the request, which is the cry-wolf failure again.
  if (read === 0) continue

  const missing = expect.filter((p) => !seen.has(p))
  if (missing.length > 0) {
    alerts[id] = { missing, source: sources[0], on: today }
    console.log(`CHANGED  ${id}: no longer says ${missing.map((p) => `"${p}"`).join(', ')}`)
  } else {
    console.log(`ok       ${id}: all ${expect.length} phrases still present`)
  }
}

for (const line of unreachable) console.log(`unread   ${line}`)

if (!dry) {
  writeFileSync(
    join(root, 'src/terms-alerts.json'),
    JSON.stringify({ generated: today, alerts }, null, 2) + '\n',
  )
}

const changed = Object.keys(alerts).length
if (broken.length > 0) {
  console.error(`\n${broken.length} record(s) could not be read: ${broken.join(', ')}`)
  process.exit(2)
}
console.log(changed === 0 ? '\nNo terms changes found.' : `\n${changed} credit(s) need checking by hand.`)
process.exit(changed === 0 ? 0 : 1)
