import type { Cadence } from './periods'

export type Category = 'Travel' | 'Dining' | 'Shopping' | 'Entertainment' | 'Wellness' | 'Transport'

/**
 * Confidence in the amount below:
 *  'verified' - multiple 2026 sources agree
 *  'check'    - sources disagree, or the benefit may have changed. Confirm in the Amex app.
 */
export type Confidence = 'verified' | 'check'

export interface Benefit {
  id: string
  name: string
  /** Credit available per period, in dollars. */
  amount: number
  cadence: Cadence
  category: Category
  /** Needs one-time enrollment in the Amex app before it pays out. */
  enroll: boolean
  /** Omitted when `TERMS` in terms.ts owns this credit's fine print, which is dated. */
  note?: string
  confidence: Confidence
  /** Off by default - benefit ended or may no longer be offered. */
  retired?: boolean
  /** Month-specific amount overrides, keyed by 0-based month. */
  monthOverrides?: Record<number, number>
}

/**
 * US Consumer Platinum, post-2025-refresh ($895 fee). Figures gathered Nov 2026 from
 * The Points Guy, CNBC Select, Upgraded Points and others. Where they disagreed the
 * amount is marked 'check' and the disagreement is named in the note. Every amount is
 * editable in the app, so correct anything that does not match your own statement.
 */
export const BENEFITS: Benefit[] = [
  {
    id: 'hotel',
    name: 'Lodging credit',
    amount: 300,
    cadence: 'semiannual',
    category: 'Travel',
    enroll: false,
    confidence: 'verified',
  },
  {
    id: 'airline',
    name: 'Airline incidental fee credit',
    amount: 200,
    cadence: 'annual',
    category: 'Travel',
    enroll: true,
    confidence: 'verified',
  },
  {
    id: 'resy',
    name: 'Resy dining credit',
    amount: 100,
    cadence: 'quarterly',
    category: 'Dining',
    enroll: true,
    confidence: 'verified',
  },
  {
    id: 'lululemon',
    name: 'Lululemon credit',
    amount: 75,
    cadence: 'quarterly',
    category: 'Shopping',
    enroll: true,
    confidence: 'verified',
  },
  {
    id: 'digital-entertainment',
    name: 'Digital entertainment credit (YouTube TV)',
    amount: 25,
    cadence: 'monthly',
    category: 'Entertainment',
    enroll: true,
    confidence: 'verified',
  },
  {
    id: 'uber-cash',
    name: 'Uber Cash',
    amount: 15,
    cadence: 'monthly',
    category: 'Transport',
    enroll: false,
    confidence: 'verified',
    monthOverrides: { 11: 35 },
  },
  {
    id: 'uber-one',
    name: 'Uber One membership credit',
    amount: 120,
    cadence: 'annual',
    category: 'Transport',
    enroll: true,
    confidence: 'verified',
  },
  {
    id: 'clear',
    name: 'CLEAR Plus membership credit',
    amount: 219,
    cadence: 'annual',
    category: 'Travel',
    enroll: true,
    confidence: 'verified',
  },
  {
    id: 'equinox',
    name: 'Equinox credit',
    amount: 25,
    cadence: 'monthly',
    category: 'Wellness',
    enroll: true,
    confidence: 'check',
    note: 'Up to $300 a year on Equinox club memberships or Equinox+. Reported as both a monthly $25 and an annual $300, so adjust the cadence if your statement differs. Amex\u2019s public benefits page no longer lists this credit, so keep an eye on your statement in case it ends.',
  },
  {
    id: 'oura',
    name: 'Oura Ring credit',
    amount: 200,
    cadence: 'annual',
    category: 'Wellness',
    enroll: true,
    confidence: 'verified',
  },
  {
    id: 'walmart-plus',
    name: 'Walmart+ membership credit',
    amount: 12.95,
    cadence: 'monthly',
    category: 'Shopping',
    enroll: false,
    confidence: 'verified',
    retired: true,
  },
  {
    id: 'saks',
    name: 'Saks Fifth Avenue credit',
    amount: 50,
    cadence: 'semiannual',
    category: 'Shopping',
    enroll: true,
    confidence: 'verified',
    retired: true,
    note: 'Ended June 30, 2026. Off by default, kept here so your earlier-2026 history still adds up.',
  },
]

export interface OneOffBenefit {
  id: string
  name: string
  amount: number
  everyYears: number
  /** Omitted when `TERMS` in terms.ts owns this credit's fine print. */
  note?: string
}

export const ONE_OFFS: OneOffBenefit[] = [
  {
    id: 'global-entry',
    name: 'Global Entry / TSA PreCheck / NEXUS application fee',
    amount: 120,
    everyYears: 4,
  },
]

export const CATEGORY_ORDER: Category[] = [
  'Travel', 'Dining', 'Shopping', 'Entertainment', 'Wellness', 'Transport',
]

export const DEFAULT_ANNUAL_FEE = 895
