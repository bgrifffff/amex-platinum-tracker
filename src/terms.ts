/**
 * What the fine print on a credit says, as data rather than as a sentence buried in
 * `benefits.ts`.
 *
 * This exists because of a real miss. The app told anyone reading it that the Lodging
 * credit needed a two-night stay, months before that was true, and talked them out of
 * one-night bookings that would have earned the full $300. A rule with a start date is not
 * prose; it is a fact with a clock on it, and the app should turn it over by itself on the
 * day it changes instead of waiting for someone to notice.
 *
 * `scripts/check-terms.mjs` reads the `sources` and `expect` fields and reports when a page
 * stops saying what it said, which is how a change nobody announced gets found.
 */

import alertsFile from './terms-alerts.json'

/** What the checker found: a phrase the record promised would be on the page, and wasn't. */
export interface TermsAlert {
  /** The `expect` phrases that are no longer on the page. */
  missing: string[]
  /** The page they went missing from. */
  source: string
  /** The day the check ran. */
  on: string
}

export interface TermsRecord {
  /** The note as it reads today. Replaces the benefit's own `note` while it is current. */
  rule: string
  /** A change already announced. On `from`, it becomes `rule` with no release needed. */
  upcoming?: { from: string; rule: string }
  /** Pages the rule was read from, in the order a person should check them. */
  sources: string[]
  /**
   * Phrases that must still appear on those pages for the record to hold. Keep them short
   * and specific to the rule, not to the page's wording around it: one of these going
   * missing is the signal worth waking up for, and anything vaguer is just marketing churn.
   */
  expect: string[]
  /** The day the rule was last confirmed against those sources. */
  checked: string
}

/**
 * Only credits whose fine print has a verified source and a rule worth watching. Everything
 * else keeps the note written on the benefit itself: a record here claims the rule was read
 * off the pages listed, so an entry without that reading would be a lie the checker then
 * reports on.
 */
/** Amex's own card page, which carries the published wording for most of these credits. */
const CARD = 'https://www.americanexpress.com/us/credit-cards/card/platinum/'

export const TERMS: Record<string, TermsRecord> = {
  hotel: {
    rule:
      'Prepaid booking through Amex Travel, including Airbnb Luxe. One night still qualifies. ' +
      'From January 1, 2027, Fine Hotels + Resorts bookings need two nights; The Hotel ' +
      'Collection already requires them. Book by Jun 30 and Dec 31. The halves don’t roll over.',
    upcoming: {
      from: '2027-01-01',
      rule:
        'Prepaid booking through Amex Travel, including Airbnb Luxe. Every booking needs at ' +
        'least two nights. Book by Jun 30 and Dec 31. The halves don’t roll over.',
    },
    sources: [
      'https://www.americanexpress.com/en-us/travel/benefits/how-to-use-hotel-credit',
      'https://www.americanexpress.com/en-us/travel/platinum-card-hotel-programs/',
    ],
    expect: ['two-night', 'Fine Hotels'],
    checked: '2026-12-15',
  },

  airline: {
    rule:
      'Pick one qualifying airline each January in your Amex account. Up to $200 a calendar ' +
      'year on incidental fees: checked bags, seat fees, flight changes, overweight bags, ' +
      'lounge day passes, pet kennels and phone bookings. Never the ticket itself. Buying a ' +
      'small gift card on some airlines is a known workaround.',
    sources: [CARD],
    expect: ['selected qualifying airline', 'flight-change fees'],
    checked: '2026-12-15',
  },

  resy: {
    rule:
      'Up to $100 a quarter on eligible purchases at qualifying US Resy restaurants. ' +
      'Enrollment required. The quarters don\u2019t roll over.',
    sources: [CARD],
    expect: ['$100 in statement credits each quarter', 'qualifying U.S. Resy restaurants'],
    checked: '2026-12-15',
  },

  lululemon: {
    rule:
      'Up to $75 a quarter at US lululemon stores and lululemon.com. Outlets are excluded. ' +
      'Enrollment required.',
    sources: [CARD],
    expect: ['U.S. lululemon retail stores (excluding outlets)', '$75 in statement credits each quarter'],
    checked: '2026-12-15',
  },

  'digital-entertainment': {
    rule:
      'Up to $25 a month on Disney+ (and the Disney+ bundle), ESPN, Hulu, Paramount+, ' +
      'Peacock, YouTube Premium, YouTube TV, The New York Times and The Wall Street Journal. ' +
      'Netflix, Spotify and Max don\u2019t count. Subscribe directly with the service: charges ' +
      'through an app store usually don\u2019t qualify. Enrollment required.',
    sources: [CARD],
    expect: ['$25 in statement credits each month', 'YouTube TV', 'The Wall Street Journal'],
    checked: '2026-12-15',
  },

  'uber-cash': {
    rule:
      'Add the Platinum as a payment method in your Uber account to receive it. $15 a month ' +
      'plus a $20 bonus in December, for rides and Uber Eats in the US. Unused Uber Cash is ' +
      'forfeited at month end; it doesn\u2019t accumulate.',
    sources: [CARD],
    expect: ['$15 in Uber Cash each month', 'bonus $20 in December'],
    checked: '2026-12-15',
  },

  'uber-one': {
    rule:
      'Separate from Uber Cash. Up to $120 a calendar year after you buy an auto-renewing ' +
      'Uber One membership with the card.',
    sources: [CARD],
    expect: ['$120 in statement credits each calendar year', 'auto-renewing Uber One membership'],
    checked: '2026-12-15',
  },

  clear: {
    rule:
      'Up to $219 a calendar year after you pay for an auto-renewing CLEAR+ membership, ' +
      'taxes and fees excluded.',
    sources: [CARD],
    expect: ['$219 in statement credits per calendar year', 'CLEAR+ Membership'],
    checked: '2026-12-15',
  },

  oura: {
    rule:
      'Up to $200 a calendar year when you buy an Oura Ring at ouraring.com with the card. ' +
      'Enrollment required.',
    sources: [CARD],
    expect: ['$200 in statement credits', 'ouraring.com'],
    checked: '2026-12-15',
  },

  'walmart-plus': {
    rule:
      'Covers one auto-renewing monthly Walmart+ membership, up to $12.95 plus tax a month. ' +
      'The annual plan doesn\u2019t qualify. Amex still lists this credit, but it stays off here ' +
      'until you turn it on in Settings.',
    sources: [CARD],
    expect: ['$12.95', 'monthly Walmart+ membership'],
    checked: '2026-12-15',
  },

  'global-entry': {
    rule:
      'Charge the application fee to the card. Global Entry is reimbursed $120 once every ' +
      'four years; TSA PreCheck up to $85 for a five-year membership booked through an ' +
      'official enrollment provider. Global Entry includes TSA PreCheck.',
    sources: [CARD],
    expect: ['statement credit every 4 years after you apply for Global Entry', 'TSA PreCheck'],
    checked: '2026-12-15',
  },
}

/** Midnight-safe compare: both sides are plain YYYY-MM-DD, so a string compare is the date. */
const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

/**
 * The note to show for a credit today: the upcoming rule once its date has arrived,
 * otherwise the current one, otherwise whatever the benefit itself says.
 */
export function noteFor(id: string, fallback: string, today: Date): string {
  const t = TERMS[id]
  if (!t) return fallback
  if (t.upcoming && iso(today) >= t.upcoming.from) return t.upcoming.rule
  return t.rule
}

/**
 * A change that is coming but has not landed, with how many days are left. Returns null
 * once it has landed, because by then it is simply the rule.
 */
export function pendingChange(id: string, today: Date): { from: string; days: number } | null {
  const t = TERMS[id]
  if (!t?.upcoming) return null
  const now = iso(today)
  if (now >= t.upcoming.from) return null
  const days = Math.ceil(
    (new Date(t.upcoming.from + 'T00:00:00').getTime() - new Date(now + 'T00:00:00').getTime()) / 86_400_000,
  )
  return { from: t.upcoming.from, days }
}

/** "Jan 1" — the short form the rest of the app uses for a deadline. */
export function shortDate(from: string): string {
  return new Date(from + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

/**
 * A change the checker found since the rule was last confirmed by a person. Written by
 * `scripts/check-terms.mjs` into terms-alerts.json, which ships empty: an alert in the
 * working tree means a page really did stop saying what we recorded.
 */
export function alertFor(id: string): TermsAlert | null {
  const alerts = (alertsFile as { alerts: Record<string, TermsAlert> }).alerts
  return alerts[id] ?? null
}
