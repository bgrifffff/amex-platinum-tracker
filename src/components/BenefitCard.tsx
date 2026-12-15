import { useEffect, useState } from 'react'
import { alertFor, noteFor, pendingChange, shortDate } from '../terms'
import {
  Activity, BedDouble, Car, Check, Dumbbell, Gift, IdCard, Plane, ScanFace, Shirt, ShoppingBag, ShoppingCart,
  Ticket, Tv, UtensilsCrossed, type LucideIcon,
} from 'lucide-react'
import {
  Button, Chip, Field, InputWithPrefix, List, ListRow, Meter, Sheet, Switch, type ChipTone,
} from '@/design-system'
import { CADENCE_LABEL, fmtMoney, type PeriodRef } from '../periods'
import type { LiveBenefit } from '../store'

/**
 * Urgency is absolute calendar distance, not a fraction of the period.
 * Money that disappears in a week is equally urgent whether its credit was
 * monthly or annual, and grading per cadence made a $25 credit with 10 days
 * left look calmer than a $300 one with 41.
 */
export const CRITICAL_DAYS = 7
export const URGENT_DAYS = 30
/** The window "Closing soon" sums over. */
export const AT_RISK_DAYS = 45

export type Status = 'done' | 'partial' | 'critical' | 'urgent' | 'open'

/**
 * Credits that are one charge, not an amount you work toward: a subscription that
 * renews in full each month, or a single purchase. A bar adds nothing for these.
 */
const NO_PROGRESS = new Set(['oura', 'digital-entertainment'])

/**
 * What each credit is for, shown in the icon square at the start of its tile. The icon
 * names the credit; its state is in the words beside it and the section it sits in.
 */
const CREDIT_ICON: Record<string, LucideIcon> = {
  hotel: BedDouble,
  airline: Plane,
  resy: UtensilsCrossed,
  lululemon: Shirt,
  'digital-entertainment': Tv,
  'uber-cash': Car,
  'uber-one': Ticket,
  clear: ScanFace,
  equinox: Dumbbell,
  oura: Activity,
  'walmart-plus': ShoppingCart,
  saks: ShoppingBag,
  'global-entry': IdCard,
}

/**
 * Credits you just finished logging. The row remounts in the "Used" section, so the
 * celebration can't live in its state; it reads this once on mount.
 */
const justFinished = new Map<string, number>()

export function statusOf(amount: number, used: number, daysLeft: number): Status {
  if (used >= amount) return 'done'
  if (daysLeft <= CRITICAL_DAYS) return 'critical'
  if (daysLeft <= URGENT_DAYS) return 'urgent'
  if (used > 0) return 'partial'
  return 'open'
}

export function daysPhrase(daysLeft: number): string {
  if (daysLeft === 0) return 'Ends today'
  if (daysLeft === 1) return '1 day left'
  return `${daysLeft} days left`
}

/** Chip tone for a deadline: neutral when distant, blue within a month, red within a week. */
export function deadlineTone(daysLeft: number): ChipTone {
  // Only the last week gets color; any other deadline is a plain fact in the body grey.
  return daysLeft <= CRITICAL_DAYS ? 'error' : 'neutral'
}

export const CADENCE_NOUN: Record<string, string> = {
  monthly: 'month',
  quarterly: 'quarter',
  semiannual: 'half-year',
  annual: 'year',
}

interface Props {
  benefit: LiveBenefit
  period: PeriodRef
  amount: number
  used: number
  daysLeft: number
  onSetUsed: (used: number) => void
  /** A posted statement credit confirmed this, rather than a manual tick. */
  auto?: boolean
  /** A qualifying purchase posted but Amex has not credited it back yet. */
  awaiting?: boolean
  /** No statement credit can ever confirm this benefit. */
  manualOnly?: string
  onSetEnrolled: (enrolled: boolean) => void
  /** True when this period cannot be used at all, e.g. already billed elsewhere. */
  skipped?: boolean
  onSetSkipped: (skipped: boolean) => void
  /** Show the deadline on the row itself, for views not already grouped by deadline. */
  showDeadline?: boolean
  /** The app's live clock, so a rule with a start date turns over without a reload. */
  now: Date
}

/**
 * One credit, as a row in a List. Everything you can do to it lives in the sheet the
 * row opens, so a screen of credits reads as one surface rather than as a stack of
 * cards each carrying its own buttons.
 */
export function CreditRow({
  benefit, period, amount, used, daysLeft, onSetUsed, onSetEnrolled, skipped, onSetSkipped,
  auto, awaiting, manualOnly, showDeadline, now,
}: Props) {
  const [open, setOpen] = useState(false)
  const [opener, setOpener] = useState<HTMLButtonElement | null>(null)
  const [draft, setDraft] = useState('')

  const status = statusOf(amount, used, daysLeft)
  const done = status === 'done'
  // Flash the tile once if this credit was finished in the last couple of seconds.
  // Checked on mount and whenever `done` flips, since the row may move sections or stay put.
  const [celebrate, setCelebrate] = useState(false)
  useEffect(() => {
    const t = justFinished.get(benefit.id)
    if (done && t && Date.now() - t < 2500) {
      justFinished.delete(benefit.id)
      setCelebrate(true)
      const id = setTimeout(() => setCelebrate(false), 1200)
      return () => clearTimeout(id)
    }
  }, [done, benefit.id])
  /**
   * Why the fine print is worth a word on the row. A change Amex has announced gets a quiet
   * chip in the weeks before it lands, so a booking made now is made against the rule that
   * will actually apply. One the checker found gets a louder one, because it means the page
   * stopped saying what this app records and the note may now be wrong.
   */
  const found = alertFor(benefit.id)
  const soon = pendingChange(benefit.id, now)
  const termsChange = found
    ? { kind: 'found' as const, on: found.on }
    : soon && soon.days <= 60
      ? { kind: 'coming' as const, on: soon.from }
      : null

  const remaining = Math.max(0, amount - used)
  // A posted credit is proof. A tick of your own only records that you spent the money.
  // Only a credit Amex has paid in full counts as confirmed; a partial one still has money left.
  const confirmed = Boolean(auto) && done
  const postedPart = Boolean(auto) && !done
  const noun = CADENCE_NOUN[benefit.cadence] ?? 'period'
  const deadline = period.end.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })

  // Open with the amount that finishes the credit, which is what you usually mean.
  useEffect(() => { if (open) setDraft(remaining > 0 ? String(remaining) : '') }, [open, remaining])

  const value = Number(draft)
  const valid = draft !== '' && Number.isFinite(value) && value > 0
  const after = Math.min(amount, used + (valid ? value : 0))

  function logDraft() {
    if (!valid) return
    if (after >= amount && used < amount) justFinished.set(benefit.id, Date.now())
    onSetUsed(after)
    setOpen(false)
  }

  const CreditIcon = CREDIT_ICON[benefit.id] ?? Gift

  const stateLabel = skipped ? 'Skipped'
    : confirmed ? 'Amex posted this credit'
    : done ? 'You logged this as used'
    : awaiting ? 'Spent, waiting for the credit'
    : postedPart ? `Amex posted ${fmtMoney(used)} of ${fmtMoney(amount)}`
    : used > 0 ? `${fmtMoney(used)} of ${fmtMoney(amount)} logged`
    : 'Not used yet'

  // A finished credit already says so with its check and its section, so its state is
  // plain text, not a chip. Chips are for what still needs attention.
  const doneText = confirmed ? 'credit posted' : done ? 'logged by you' : null

  // A skipped credit sits under a “Skipped” heading and is dimmed, so a chip would say it twice.
  const statusChip = skipped ? null
    : doneText ? null
    : awaiting ? <Chip>Waiting for the credit</Chip>
    : showDeadline ? <Chip tone={deadlineTone(daysLeft)}>{daysPhrase(daysLeft)}</Chip>
    : null

  return (
    <>
      <ListRow
        identity={benefit.id}
        leading={done && !skipped ? <Check /> : <CreditIcon />}
        title={benefit.name}
        muted={skipped}
        done={done && !skipped}
        arrived={celebrate}
        // The amount and state are already in the row's text and accessible name.
        // Only a partly used credit gets a bar: a full one is done and an empty one has
        // nothing to show, and a bar on every row made the list read as stripes.
        progress={skipped || done || used <= 0 || NO_PROGRESS.has(benefit.id) ? undefined : <Meter size="small" tone="used" value={used} max={amount} label="" />}
        actionLabel={`${benefit.name}. ${stateLabel}. Open to log spending`}
        onClick={(el) => { setOpener(el); setOpen(true) }}
        subtitle={
          <>
            <span>
              {CADENCE_LABEL[benefit.cadence]}, {period.label}
              {showDeadline && !done && !skipped ? `, use by ${deadline}` : ''}
              {doneText ? `, ${doneText}` : ''}
            </span>
            {showDeadline ? statusChip : (confirmed || done || skipped || awaiting ? statusChip : null)}
            {/* The banner above this list already says which credits need enrolling.
                Repeating it on every row put six amber chips on one screen. */}
            {!benefit.enrolled && !skipped && showDeadline && <Chip tone="warning">Not enrolled</Chip>}
            {termsChange && (
              <Chip tone={termsChange.kind === 'found' ? 'warning' : undefined}>
                {termsChange.kind === 'found' ? 'Terms changed' : `Rules change ${shortDate(termsChange.on)}`}
              </Chip>
            )}
          </>
        }
        meta={
          // Every row says what its amount is: money still to use, or money already used.
          <span className={`num flex flex-col items-end whitespace-nowrap ${skipped ? 'text-text-secondary' : ''}`}>
            <span className="text-body font-medium">{fmtMoney(done || skipped ? amount : remaining)}</span>
            <span className="text-label text-text-secondary">
              {skipped ? 'skipped' : done ? 'used' : used > 0 ? `left of ${fmtMoney(amount)}` : 'left'}
            </span>
          </span>
        }
      />

      <Sheet
        open={open}
        onOpenChange={setOpen}
        returnFocusTo={opener}
        title={benefit.name}
        description={
          <>
            {CADENCE_LABEL[benefit.cadence]}, {period.label}. {done
              ? `All ${fmtMoney(amount)} is logged.`
              : used > 0
                ? `${fmtMoney(used)} of ${fmtMoney(amount)} logged. Use the rest by ${deadline}.`
                : `Up to ${fmtMoney(amount)} counts. Use it by ${deadline}.`}
          </>
        }
        secondaryAction={used > 0 && !confirmed
          ? <Button variant="text" tone="danger" size="large" onClick={() => { onSetUsed(0); setOpen(false) }}>
              Clear what you logged
            </Button>
          : undefined}
        primaryAction={
          <Button size="large" disabled={!valid || skipped || confirmed} onClick={logDraft}>
            {valid ? `Log ${fmtMoney(value)} spent` : 'Log spending'}
          </Button>
        }
      >
        {!confirmed && !skipped && (
          <form onSubmit={(e) => { e.preventDefault(); logDraft() }}>
            <Field label="Amount spent" htmlFor={`amt-${benefit.id}`}>
              <InputWithPrefix
                prefix="$"
                id={`amt-${benefit.id}`}
                type="number"
                inputMode="decimal"
                min="0"
                step="0.01"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
              />
            </Field>
            <p className="num m-0 mt-2 min-h-[18px] text-body-sm text-text-secondary">
              {valid && (used + value > amount
                ? `Only ${fmtMoney(remaining)} more counts, so this logs the credit as fully used.`
                : `That brings it to ${fmtMoney(after)} of ${fmtMoney(amount)}.`)}
            </p>
          </form>
        )}

        <List className="mt-2" label={`Options for ${benefit.name}`}>
          {benefit.enroll && (
            <ListRow
              asLabel
              title="Enrolled in the Amex app"
              subtitle={benefit.enrolled ? undefined : 'Amex pays nothing until you enroll.'}
              trailing={
                <Switch
                  checked={benefit.enrolled}
                  onCheckedChange={onSetEnrolled}
                  aria-label={`Enrolled in ${benefit.name}`}
                />
              }
            />
          )}
          <ListRow
            asLabel
            title={`Can’t use this ${noun}`}
            subtitle="Keeps it out of your totals instead of counting it as missed."
            trailing={
              <Switch
                checked={Boolean(skipped)}
                onCheckedChange={onSetSkipped}
                aria-label={`Can’t use ${benefit.name} this ${noun}`}
              />
            }
          />
        </List>

        <div className="glass mt-3 flex flex-col gap-2 rounded-lg px-4 py-3 text-body-sm text-text-secondary [&_p]:m-0">
          <p>{noteFor(benefit.id, benefit.note ?? '', now)}</p>
          {termsChange?.kind === 'found' && (
            <p className="text-text">
              Amex&rsquo;s own page stopped saying what&rsquo;s written above, so these terms may
              have changed since {shortDate(termsChange.on)}. Check them in the Amex app.
            </p>
          )}
          {benefit.confidence === 'check' && (
            <p>Sources disagreed on this amount, so check it against your statement and correct it in Settings if it&rsquo;s wrong.</p>
          )}
          {manualOnly && <p>{manualOnly}</p>}
          {confirmed && <p>Amex posted this credit, so it can&rsquo;t be cleared by hand.</p>}
        </div>
      </Sheet>
    </>
  )
}
