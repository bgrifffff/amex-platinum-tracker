import { describe, expect, it } from 'vitest'
import { BENEFITS } from './benefits'
import { matchTransactions, type Txn } from './matching'
import type { LiveBenefit } from './store'

const benefits: LiveBenefit[] = BENEFITS.map((b) => ({
  ...b,
  enabled: !b.retired,
  enrolled: true,
  edited: false,
}))

function credit(name: string, dollars: number, date: string, category: string | null = null): Txn {
  return {
    id: name + date,
    date,
    name,
    merchant: null,
    // Money in is negative in Plaid's convention.
    amount: -dollars,
    pending: false,
    category,
  }
}

/**
 * Amex's real statement wording for benefit credits, which follows the shape
 * "Platinum <thing> Credit". These are regression tests: the hotel credit went
 * unmatched because the rules guessed "Fine Hotels" while the statement says
 * "Lodging". Amounts and dates below are representative, not anyone's real ones.
 */
describe('real Amex statement descriptors', () => {
  it('matches the hotel credit, which posts as "Lodging"', () => {
    const r = matchTransactions([credit('Platinum Lodging Credit', 300, '2026-11-15', 'TRAVEL')], benefits)

    expect(r.unclaimed).toHaveLength(0)
    expect(r.credits[0]).toMatchObject({ benefitId: 'hotel', amount: 300, confidence: 'high' })
  })

  it('matches Resy, Lululemon and Uber One', () => {
    const r = matchTransactions([
      credit('Platinum Resy Credit', 100, '2026-11-15', 'TRANSFER_IN'),
      credit('Platinum Lululemon Credit', 75, '2026-11-15'),
      credit('Platinum Uber One Credit', 40, '2026-11-15', 'TRANSPORTATION'),
    ], benefits)

    expect(r.unclaimed).toHaveLength(0)
    expect(r.credits.map((c) => c.benefitId).sort()).toEqual(['lululemon', 'resy', 'uber-one'])
  })

  it('matches the Oura Ring credit', () => {
    const r = matchTransactions([credit('Platinum Oura Ring Credit', 200, '2026-11-15')], benefits)

    expect(r.credits[0]).toMatchObject({ benefitId: 'oura', amount: 200 })
  })

  it('flags a part-sized credit rather than calling the benefit done', () => {
    // A credit smaller than the benefit is worth a look rather than a silent "done".
    const r = matchTransactions([credit('Platinum Uber One Credit', 40, '2026-11-15')], benefits)

    expect(r.credits[0].confidence).toBe('medium')
  })

  it('does not mistake a merchant refund for a benefit credit', () => {
    // A refund at a merchant the rules know is money in, but it is larger than that
    // merchant's credit, so it must not be claimed as one.
    const r = matchTransactions([
      credit('LULULEMON ATHLETICA', 150, '2026-11-15'),
      credit('Walmart', 180, '2026-12-01'),
    ], benefits)

    expect(r.credits).toHaveLength(0)
    expect(r.refunds).toHaveLength(2)
  })

  it('still ignores the card payment', () => {
    const r = matchTransactions([
      credit('ONLINE PAYMENT - THANK YOU', 500, '2026-11-15', 'LOAN_PAYMENTS'),
    ], benefits)

    expect(r.credits).toHaveLength(0)
    expect(r.unclaimed).toHaveLength(0)
  })

  it('treats the Amex Travel booking as a purchase awaiting its credit', () => {
    const booking: Txn = {
      id: 'fhr', date: '2026-11-15', name: 'AMEX Fine Hotels andAmexTravel.com',
      merchant: null, amount: 450, pending: false, category: 'TRAVEL',
    }
    const r = matchTransactions([booking], benefits)

    expect(r.pending[0]).toMatchObject({ benefitId: 'hotel' })
  })
})

/**
 * A refund is money in that the app must not claim as a benefit credit, and must not
 * park in the sort queue forever either: the queue has to be able to reach zero.
 */
describe('refunds and dismissals', () => {
  it('keeps merchant refunds out of the sort queue', () => {
    const r = matchTransactions([
      credit('LULULEMON ATHLETICA', 150, '2026-11-15'),
      credit('Walmart', 180, '2026-12-01'),
    ], benefits)

    expect(r.unclaimed).toHaveLength(0)
    expect(r.refunds.map((t) => t.name)).toEqual(['LULULEMON ATHLETICA', 'Walmart'])
  })

  it('still queues anything worded like a benefit credit', () => {
    const r = matchTransactions([credit('Platinum Mystery Credit', 50, '2026-11-15')], benefits)

    expect(r.unclaimed).toHaveLength(1)
    expect(r.refunds).toHaveLength(0)
  })

  it('moves a dismissed credit out of the queue', () => {
    const t = credit('Platinum Mystery Credit', 50, '2026-11-15')
    const before = matchTransactions([t], benefits)
    const after = matchTransactions([t], benefits, [], [t.id])

    expect(before.unclaimed).toHaveLength(1)
    expect(after.unclaimed).toHaveLength(0)
    expect(after.refunds).toHaveLength(1)
  })

  it('never counts a dismissed line toward a benefit', () => {
    const t = credit('Platinum Mystery Credit', 50, '2026-11-15')
    expect(matchTransactions([t], benefits, [], [t.id]).credits).toHaveLength(0)
  })

  it('still matches a real credit that was never dismissed', () => {
    const real = credit('Platinum Lodging Credit', 300, '2026-11-15', 'TRAVEL')
    const other = credit('Platinum Mystery Credit', 50, '2026-11-15')
    const r = matchTransactions([real, other], benefits, [], [other.id])

    expect(r.credits[0]).toMatchObject({ benefitId: 'hotel', amount: 300 })
    expect(r.unclaimed).toHaveLength(0)
  })
})
