import {
  CADENCE_LABEL, fmtMoney, periodsInYear, type Cadence, type PeriodRef,
} from '../periods'
import { amountForPeriod, annualValue, periodWasAvailable, type Claim, type LiveBenefit } from '../store'

const CADENCE_ORDER: Cadence[] = ['monthly', 'quarterly', 'semiannual', 'annual']

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** Column label: one letter for months so twelve fit on a phone, words for the rest. */
function columnLabel(cadence: Cadence, index: number): string {
  switch (cadence) {
    case 'monthly': return MONTH_SHORT[index][0]
    case 'quarterly': return `Q${index + 1}`
    case 'semiannual': return index === 0 ? 'Jan–Jun' : 'Jul–Dec'
    case 'annual': return 'Full year'
  }
}

/** The date by which the credit has to be used. */
function deadline(period: PeriodRef): string {
  return period.end.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

interface Props {
  benefits: LiveBenefit[]
  year: number
  now: Date
  claimFor: (benefitId: string, periodKey: string) => Claim | undefined
  /** `label` names the period, e.g. "December 2026", for the snackbar. */
  setUsed: (benefitId: string, periodKey: string, used: number, label: string) => void
  cardOpened: string | null
  isSkipped: (benefitId: string, periodKey: string) => boolean
}

export function YearGrid({ benefits, year, now, claimFor, setUsed, cardOpened, isSkipped }: Props) {
  const active = benefits.filter((b) => b.enabled)

  return (
    <div className="stack">
      {CADENCE_ORDER.map((cadence) => {
        const rows = active.filter((b) => b.cadence === cadence)
        if (rows.length === 0) return null

        const periods = periodsInYear(cadence, year)
        // One or two periods would stretch into wide bars that read as empty inputs, so
        // those keep a square's proportions instead of filling the row.
        const cols = { gridTemplateColumns: periods.length <= 2
          ? `repeat(${periods.length}, 72px)`
          : `repeat(${periods.length}, minmax(0, 1fr))` }
        const isOpen = (p: PeriodRef) => p.start.getTime() <= now.getTime() && p.end.getTime() >= now.getTime()
        const currentIndex = periods.findIndex(isOpen)
        const openPeriod = periods[currentIndex]

        return (
          <section className="surface" key={cadence} aria-labelledby={`cad-${cadence}`}>

            <div className="section-head" style={{ margin: '0 0 12px' }}>
              <h3 className="section-title" id={`cad-${cadence}`}>{CADENCE_LABEL[cadence]}</h3>
              {openPeriod && (
                <span className="muted" style={{ fontSize: 13 }}>
                  {periods.length > 1
                    ? `${cadence === 'monthly' ? MONTH_SHORT[currentIndex] : columnLabel(cadence, currentIndex)} closes ${deadline(openPeriod)}`
                    : `Closes ${deadline(openPeriod)}`}
                </span>
              )}
            </div>

            {periods.length > 0 && (
              <div className="ycols" style={cols} aria-hidden>
                {periods.map((p, i) => (
                  <span key={p.key} className={i === currentIndex ? 'current' : undefined}>{columnLabel(cadence, i)}</span>
                ))}
              </div>
            )}

            {rows.map((b) => {
              let usedTotal = 0
              let reachable = 0
              let skippedAny = false

              const cells = periods.map((period, i) => {
                const amount = amountForPeriod(b, period)
                const current = i === currentIndex && periods.length > 1 ? ' current' : ''

                if (!periodWasAvailable(period, cardOpened)) {
                  const label = `${period.label}: before you opened the card`
                  return <span key={period.key} className="pip na" role="img" title={label} aria-label={label} />
                }

                if (isSkipped(b.id, period.key)) {
                  skippedAny = true
                  const label = `${period.label}: you marked this one unusable`
                  return <span key={period.key} className={`pip skipped${current}`} role="img" title={label} aria-label={label} />
                }

                reachable += amount
                const used = Math.min(claimFor(b.id, period.key)?.used ?? 0, amount)
                usedTotal += used
                const future = period.start.getTime() > now.getTime()
                const closed = period.end.getTime() < now.getTime()

                const cls = used >= amount ? 'used' : used > 0 ? 'partial' : closed ? 'missed' : ''
                const glyph = used >= amount ? '✓' : used > 0 ? '½' : closed ? '✕' : ''

                const title = `${period.label}: ${fmtMoney(used)} of ${fmtMoney(amount)} used`
                  + (future ? `, opens ${period.start.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`
                    : closed && used < amount ? ', closed unused'
                    : `, use by ${deadline(period)}`)

                return (
                  <button
                    key={period.key}
                    className={`pip ${cls}${current}${future ? ' future' : ''}`}
                    title={title}
                    aria-label={title}
                    aria-current={current ? 'date' : undefined}
                    disabled={future}
                    data-future={future || undefined}
                    onClick={() => setUsed(b.id, period.key, used >= amount ? 0 : amount, period.label)}
                  >
                    {glyph}
                  </button>
                )
              })

              return (
                <div className="yrow" key={b.id} role="group" aria-label={b.name}>
                  <div className="yrow-head">
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 14, lineHeight: '20px', fontWeight: 500 }}>{b.name}</div>
                      <div className="muted" style={{ fontSize: 12 }}>{fmtMoney(annualValue(b))} a year</div>
                    </div>
                    <div className="num" style={{ fontSize: 14, whiteSpace: 'nowrap' }}>
                      {reachable === 0 ? <span className="muted">{skippedAny ? 'Skipped' : 'Not yours yet'}</span> : (
                        <>
                          <span style={{ fontWeight: 500 }}>{fmtMoney(usedTotal)}</span>
                          <span className="muted"> of {fmtMoney(reachable)}</span>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="ystrip" style={cols}>{cells}</div>
                </div>
              )
            })}
          </section>
        )
      })}

      <div className="surface-low" role="note" aria-label="How to read the year view">
        <div className="legend">
          {[
            { cls: 'used', glyph: '✓', label: 'Used' },
            { cls: 'partial', glyph: '½', label: 'Partly used' },
            { cls: 'missed', glyph: '✕', label: 'Expired unused' },
            { cls: '', glyph: '', label: 'Open' },
            { cls: 'skipped', glyph: '', label: 'Not usable' },
            { cls: 'na', glyph: '', label: 'Before your card' },
          ].map((l) => (
            // The legend keys are real pips, so they cannot drift from the grid.
            <span key={l.label}><span className={`pip ${l.cls}`} aria-hidden>{l.glyph}</span>{l.label}</span>
          ))}
          <span><span className="pip future" aria-hidden />Not open yet</span>
        </div>
        <p className="muted" style={{ fontSize: 13, lineHeight: '18px', margin: '12px 0 0' }}>
          Tap a square to log that period&rsquo;s full credit, and tap again to clear it. The ringed
          square is the period you&rsquo;re in. No credit rolls over, so an open square is money that
          disappears when its period ends.
        </p>
      </div>
    </div>
  )
}
