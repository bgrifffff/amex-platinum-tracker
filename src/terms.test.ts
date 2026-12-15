import { describe, expect, it } from 'vitest'
import { BENEFITS } from './benefits'
import { TERMS, noteFor, pendingChange } from './terms'

const on = (d: string) => new Date(d + 'T12:00:00')

describe('terms records', () => {
  it('names a benefit that exists', () => {
    for (const id of Object.keys(TERMS)) {
      expect(BENEFITS.some((b) => b.id === id), `${id} is not a benefit`).toBe(true)
    }
  })

  it('carries sources and phrases for the checker to read', () => {
    for (const [id, t] of Object.entries(TERMS)) {
      expect(t.sources.length, `${id} has no source`).toBeGreaterThan(0)
      expect(t.expect.length, `${id} has nothing to check`).toBeGreaterThan(0)
      for (const url of t.sources) expect(url).toMatch(/^https:\/\//)
    }
  })

  /** A benefit the record owns must not also carry its own note, or the two will drift. */
  it('owns the note outright', () => {
    for (const id of Object.keys(TERMS)) {
      expect(BENEFITS.find((b) => b.id === id)?.note, `${id} has a second note`).toBeUndefined()
    }
  })
})

describe('a rule with a start date', () => {
  it('reads as today‘s rule until the day arrives', () => {
    expect(noteFor('hotel', '', on('2026-12-31'))).toContain('One night still qualifies')
  })

  it('turns over on the day, with no release', () => {
    const after = noteFor('hotel', '', on('2027-01-01'))
    expect(after).toContain('at least two nights')
    expect(after).not.toContain('One night still qualifies')
  })

  it('counts down to the change and then stops', () => {
    expect(pendingChange('hotel', on('2026-12-15'))).toEqual({ from: '2027-01-01', days: 17 })
    expect(pendingChange('hotel', on('2027-01-01'))).toBeNull()
  })

  it('leaves a benefit it knows nothing about alone', () => {
    expect(noteFor('not-a-credit', 'whatever the benefit says', on('2026-12-15')))
      .toBe('whatever the benefit says')
    expect(pendingChange('not-a-credit', on('2026-12-15'))).toBeNull()
  })
})
