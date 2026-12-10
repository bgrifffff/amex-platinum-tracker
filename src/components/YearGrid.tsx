import { cn, Surface } from '@/design-system'
import {
  CADENCE_LABEL, fmtMoney, shortDate, periodsInYear, type Cadence, type PeriodRef,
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
  return shortDate(period.end)
}

type PipState = 'open' | 'used' | 'partial' | 'missed' | 'skipped' | 'na' | 'future'

/** One period square. The legend uses the same function, so the two can't drift. */
function pipClass(state: PipState, opts: { current?: boolean; small?: boolean } = {}) {
  return cn(
    'flex w-full items-center justify-center rounded-sm p-0 text-body leading-none transition-[background-color,transform] duration-100',
    opts.small ? 'size-5 rounded-xs text-[11px]' : 'h-10',
    // Today's period gets a bar underneath, so it can't be mistaken for the keyboard focus ring.
    'relative',
    opts.current && "before:absolute before:inset-x-1.5 before:-bottom-1.5 before:h-[3px] before:rounded-full before:bg-brand before:content-['']",
    state === 'open' && 'cursor-pointer bg-surface-low text-text-secondary shadow-[inset_0_0_0_1.5px_var(--ds-color-outline)] hover:bg-primary-container hover:text-on-primary-container hover:shadow-[inset_0_0_0_1.5px_var(--ds-color-primary)] active:scale-95',
    state === 'used' && 'cursor-pointer bg-success-fill font-bold text-surface-lowest active:scale-95',
    // The fill rises with the share used, so 20% and 80% don't look the same.
    state === 'partial' && 'cursor-pointer overflow-hidden bg-surface-low shadow-[inset_0_0_0_1.5px_var(--ds-color-success-fill)] active:scale-95',
    state === 'missed' && 'cursor-pointer bg-error-container font-bold text-error active:scale-95',
    // A slash, so a skipped square never reads as an available one.
    state === 'skipped' && 'bg-transparent bg-[linear-gradient(to_top_right,transparent_calc(50%-0.75px),var(--ds-color-outline)_calc(50%-0.75px),var(--ds-color-outline)_calc(50%+0.75px),transparent_calc(50%+0.75px))] shadow-[inset_0_0_0_1.5px_var(--ds-color-outline-variant)]',
    state === 'na' && "bg-transparent after:block after:size-1 after:rounded-full after:bg-outline after:content-['']",
    state === 'future' && 'border-[1.5px] border-dashed border-outline-variant bg-transparent',
    !opts.small && 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
  )
}

/** The used share of a partly used square, filled from the bottom. */
function PartialFill({ share }: { share: number }) {
  return <span aria-hidden className="absolute inset-x-0 bottom-0 bg-success-container"
    style={{ height: `${Math.round(Math.min(Math.max(share, 0.1), 0.9) * 100)}%` }} />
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
    <div className="flex flex-col gap-3">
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
          <Surface as="section" key={cadence} aria-labelledby={`cad-${cadence}`}>
            <div className="mb-3 flex items-baseline justify-between gap-3">
              <h3 className="m-0 text-title-md font-medium" id={`cad-${cadence}`}>{CADENCE_LABEL[cadence]}</h3>
              {openPeriod && (
                <span className="text-body-sm text-text-secondary">
                  {periods.length > 1
                    ? `${cadence === 'monthly' ? MONTH_SHORT[currentIndex] : columnLabel(cadence, currentIndex)} closes ${deadline(openPeriod)}`
                    : `Closes ${deadline(openPeriod)}`}
                </span>
              )}
            </div>

            {periods.length > 0 && (
              <div className="mb-2 grid gap-1 text-center text-label-sm text-text-secondary" style={cols} aria-hidden>
                {periods.map((p, i) => (
                  <span key={p.key} className={i === currentIndex ? 'font-bold text-primary-text' : undefined}>{columnLabel(cadence, i)}</span>
                ))}
              </div>
            )}

            {rows.map((b) => {
              let usedTotal = 0
              let reachable = 0
              let skippedAny = false

              const cells = periods.map((period, i) => {
                const amount = amountForPeriod(b, period)
                const current = i === currentIndex

                if (!periodWasAvailable(period, cardOpened)) {
                  const label = `${period.label}: before you opened the card`
                  return <span key={period.key} className={pipClass('na')} role="img" title={label} aria-label={label} />
                }

                if (isSkipped(b.id, period.key)) {
                  skippedAny = true
                  const label = `${period.label}: skipped`
                  return <span key={period.key} className={pipClass('skipped', { current })} role="img" title={label} aria-label={label} />
                }

                reachable += amount
                const used = Math.min(claimFor(b.id, period.key)?.used ?? 0, amount)
                usedTotal += used
                const future = period.start.getTime() > now.getTime()
                const closed = period.end.getTime() < now.getTime()

                const state: PipState = future ? 'future'
                  : used >= amount ? 'used' : used > 0 ? 'partial' : closed ? 'missed' : 'open'
                const glyph = used >= amount ? '✓' : closed && used === 0 ? '✕' : ''

                const title = `${period.label}: ${fmtMoney(used)} of ${fmtMoney(amount)} used`
                  + (future ? `, opens ${shortDate(period.start)}`
                    : closed && used < amount ? ', missed'
                    : `, use by ${deadline(period)}`)

                return (
                  <button
                    key={period.key}
                    className={pipClass(state, { current })}
                    title={title}
                    aria-label={title}
                    aria-current={current ? 'date' : undefined}
                    disabled={future}
                    onClick={() => setUsed(b.id, period.key, used >= amount ? 0 : amount, period.label)}
                  >
                    {state === 'partial' && <PartialFill share={used / amount} />}
                    {glyph}
                  </button>
                )
              })

              return (
                <div className="border-outline-variant py-3 [&+&]:border-t" key={b.id} role="group" aria-label={b.name}>
                  <div className="mb-2 flex items-baseline justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-body font-medium">{b.name}</div>
                      <div className="text-label text-text-secondary">{fmtMoney(annualValue(b))} a year</div>
                    </div>
                    <div className="num text-body whitespace-nowrap">
                      {reachable === 0 ? <span className="text-text-secondary">{skippedAny ? 'Skipped' : 'Before you opened the card'}</span> : (
                        <>
                          <span className="font-medium">{fmtMoney(usedTotal)}</span>
                          <span className="text-text-secondary"> of {fmtMoney(reachable)}</span>
                        </>
                      )}
                    </div>
                  </div>
                  <div className="grid gap-1" style={cols}>{cells}</div>
                </div>
              )
            })}
          </Surface>
        )
      })}

      <Surface variant="tonal" compact role="note" aria-label="How to read the calendar">
        <div className="flex flex-wrap gap-x-4 gap-y-2 text-body-sm text-text-secondary">
          {([
            ['used', '✓', 'Used'],
            ['partial', '', 'Partly used'],
            ['missed', '✕', 'Missed'],
            ['open', '', 'Available'],
            ['skipped', '', 'Skipped'],
            ['na', '', 'Before you opened the card'],
            ['future', '', 'Opens later'],
          ] as const).map(([state, glyph, label]) => (
            <span key={label} className="inline-flex items-center gap-2">
              <span className={cn(pipClass(state, { small: true }), 'w-5 cursor-default')} aria-hidden>
                {state === 'partial' && <PartialFill share={0.5} />}
                {glyph}
              </span>
              {label}
            </span>
          ))}
        </div>
        <p className="m-0 mt-3 text-body-sm text-text-secondary">
          Tap a square to log that period&rsquo;s full credit, and tap it again to clear it. The square
          with a blue bar under it is today&rsquo;s period. Unused credit doesn&rsquo;t roll over, so an available square
          is money you lose when the period ends.
        </p>
      </Surface>
    </div>
  )
}
