import { useEffect, useState } from 'react'
import { Check, CheckCircle2, Circle, CircleDot, Clock, MinusCircle } from 'lucide-react'
import {
  Button, Chip, Field, InputWithPrefix, List, ListRow, Sheet, Switch, type ChipTone,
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
  if (daysLeft <= CRITICAL_DAYS) return 'error'
  if (daysLeft <= URGENT_DAYS) return 'primary'
  return 'neutral'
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
}

/**
 * One credit, as a row in a List. Everything you can do to it lives in the sheet the
 * row opens, so a screen of credits reads as one surface rather than as a stack of
 * cards each carrying its own buttons.
 */
export function CreditRow({
  benefit, period, amount, used, daysLeft, onSetUsed, onSetEnrolled, skipped, onSetSkipped,
  auto, awaiting, manualOnly, showDeadline,
}: Props) {
  const [open, setOpen] = useState(false)
  const [opener, setOpener] = useState<HTMLButtonElement | null>(null)
  const [draft, setDraft] = useState('')

  const status = statusOf(amount, used, daysLeft)
  const done = status === 'done'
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
    onSetUsed(after)
    setOpen(false)
  }

  const stateIcon = skipped ? <MinusCircle className="text-text-secondary" />
    : confirmed ? <CheckCircle2 className="text-success" />
    : done ? <Check className="text-success" />
    : awaiting ? <Clock className="text-text-secondary" />
    : used > 0 ? <CircleDot className="text-success" />
    : <Circle className="text-outline" />

  const stateLabel = skipped ? 'Skipped'
    : confirmed ? 'Amex posted this credit'
    : done ? 'You logged this as used'
    : awaiting ? 'Spent, waiting for the credit'
    : postedPart ? `Amex posted ${fmtMoney(used)} of ${fmtMoney(amount)}`
    : used > 0 ? `${fmtMoney(used)} of ${fmtMoney(amount)} logged`
    : 'Not used yet'

  const statusChip = skipped ? <Chip>Skipped</Chip>
    : confirmed ? <Chip tone="success" icon={<Check />}>Credit posted</Chip>
    : done ? <Chip tone="success">Logged by you</Chip>
    : awaiting ? <Chip>Waiting for the credit</Chip>
    : showDeadline ? <Chip tone={deadlineTone(daysLeft)}>{daysPhrase(daysLeft)}</Chip>
    : null

  return (
    <>
      <ListRow
        leading={stateIcon}
        title={benefit.name}
        muted={skipped}
        actionLabel={`${benefit.name}. ${stateLabel}. Open to log spending`}
        onClick={(el) => { setOpener(el); setOpen(true) }}
        subtitle={
          <>
            <span>
              {CADENCE_LABEL[benefit.cadence]}, {period.label}
              {showDeadline && !done && !skipped ? `, use by ${deadline}` : ''}
            </span>
            {showDeadline ? statusChip : (confirmed || done || skipped || awaiting ? statusChip : null)}
            {/* The banner above this list already says which credits need enrolling.
                Repeating it on every row put six amber chips on one screen. */}
            {!benefit.enrolled && !skipped && showDeadline && <Chip tone="warning">Not enrolled</Chip>}
          </>
        }
        meta={
          <span className={`num text-body font-medium whitespace-nowrap ${done ? 'text-success' : ''}`}>
            {used > 0 && !done
              ? <>{fmtMoney(used)}<span className="font-normal text-text-secondary"> of {fmtMoney(amount)}</span></>
              : fmtMoney(amount)}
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
                ? `${fmtMoney(used)} of ${fmtMoney(amount)} logged, use the rest by ${deadline}.`
                : `Up to ${fmtMoney(amount)} counts, use it by ${deadline}.`}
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
              subtitle={benefit.enrolled ? undefined : 'Amex pays nothing until you enroll'}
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
            title={`Can't use this ${noun}`}
            subtitle="Keeps it out of your totals instead of counting it as missed"
            trailing={
              <Switch
                checked={Boolean(skipped)}
                onCheckedChange={onSetSkipped}
                aria-label={`Can't use ${benefit.name} this ${noun}`}
              />
            }
          />
        </List>

        <div className="mt-3 space-y-2 rounded-md bg-surface-low px-3.5 py-3 text-body-sm text-text-secondary dark:bg-surface-high [&_p]:m-0">
          <p>{benefit.note}</p>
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
