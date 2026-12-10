import { useRef, useState } from 'react'
import { Check, Clock, MoreVertical } from 'lucide-react'
import {
  Button, Chip, cn, Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle,
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
  Field, InputWithPrefix, type ChipTone,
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
  /** Show the deadline on the card itself, for views not already grouped by deadline. */
  showDeadline?: boolean
  /** The one card whose log action is filled, so a list of eight doesn't shout eight times. */
  emphasis?: boolean
}

export function BenefitCard({
  benefit, period, amount, used, daysLeft, onSetUsed, onSetEnrolled, skipped, onSetSkipped,
  auto, awaiting, manualOnly, showDeadline, emphasis,
}: Props) {
  const partButton = useRef<HTMLButtonElement>(null)
  const nameId = `card-name-${benefit.id}`
  const [showNote, setShowNote] = useState(false)
  const [adding, setAdding] = useState(false)
  const [partial, setPartial] = useState('')

  const status = statusOf(amount, used, daysLeft)
  const done = status === 'done'
  const remaining = Math.max(0, amount - used)
  // A posted credit is proof. A tick of my own only records that I spent the money.
  const confirmed = Boolean(auto)
  const noun = CADENCE_NOUN[benefit.cadence]

  const partialValue = Number(partial)
  const partialIsValid = partial !== '' && Number.isFinite(partialValue) && partialValue > 0

  function applyPartial() {
    if (!partialIsValid) return
    onSetUsed(Math.min(amount, used + partialValue))
    setPartial('')
    setAdding(false)
  }

  const deadline = period.end.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })

  return (
    <article
      className={cn(
        'rounded-lg pt-4 pr-4 pb-3 pl-5 outline-none transition-shadow duration-150',
        skipped
          ? 'bg-transparent shadow-[inset_0_0_0_1px_var(--ds-color-outline-variant)]'
          : 'bg-surface-card shadow-[inset_0_0_0_1px_var(--ds-color-outline-variant)] hover:shadow-[inset_0_0_0_1px_var(--ds-color-outline-variant),var(--ds-elevation-1)] dark:shadow-none dark:hover:shadow-elevation-1',
        'focus-visible:outline-2 focus-visible:outline-brand',
      )}
      data-card={benefit.id}
      tabIndex={-1}
      aria-labelledby={nameId}
      style={{ viewTransitionName: `card-${benefit.id}` } as React.CSSProperties}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h4 className="m-0 text-title-md font-medium" id={nameId}>{benefit.name}</h4>
          <div className="mt-0.5 text-body-sm text-text-secondary">
            {CADENCE_LABEL[benefit.cadence]}, {period.label}
            {showDeadline && !done && !skipped && `, use by ${deadline}`}
          </div>
        </div>
        <div className={cn('num text-right text-[20px] leading-[26px] font-medium whitespace-nowrap', done && 'text-success')}>
          {used > 0 && !done
            ? <>{fmtMoney(used)} <span className="text-body font-normal text-text-secondary">of {fmtMoney(amount)}</span></>
            : fmtMoney(amount)}
        </div>
      </div>

      <div className="mt-2.5 flex flex-wrap gap-1.5 empty:hidden">
        {/* One chip for state, so "used" and "awaiting" can never contradict each other. */}
        {skipped ? (
          showDeadline ? <Chip>Not using this {noun}</Chip> : null
        ) : confirmed ? (
          <Chip tone="success" icon={<Check />}>Credit posted</Chip>
        ) : done ? (
          <Chip tone="success">Logged by you</Chip>
        ) : awaiting ? (
          <Chip tone="primary">Spent, waiting for the credit</Chip>
        ) : showDeadline ? (
          <Chip tone={deadlineTone(daysLeft)} icon={<Clock />}>{daysPhrase(daysLeft)}</Chip>
        ) : null}
        {/* Enrollment lives in one banner above the list. Repeating it on every card was noise,
            so the card only says so in views where that banner isn't beside it. */}
        {!benefit.enrolled && !skipped && showDeadline && <Chip tone="warning">Not enrolled</Chip>}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {skipped ? (
          <Button variant="tonal" onClick={() => onSetSkipped(false)}
            aria-label={`I can use ${benefit.name} after all`}>
            I can use it after all
          </Button>
        ) : done ? (
          confirmed ? null : (
            <Button variant="text" className="-ml-3" onClick={() => onSetUsed(0)}
              aria-label={`Clear what you logged for ${benefit.name}`}>Clear</Button>
          )
        ) : (
          <>
            <Button variant={emphasis ? 'filled' : 'tonal'} onClick={() => onSetUsed(amount)}
              aria-label={`Log ${fmtMoney(remaining)} spent on ${benefit.name}`}>
              Log {fmtMoney(remaining)} spent
            </Button>
            <Button variant="text" ref={partButton} onClick={() => setAdding(true)}
              aria-label={`Log part of ${benefit.name}`}>
              Log part of it
            </Button>
          </>
        )}

        <span className="flex-1" />

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="text" tone="neutral" size="icon" aria-label={`More for ${benefit.name}`}>
              <MoreVertical />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => setShowNote((v) => !v)}>
              {showNote ? 'Hide details' : 'Show details'}
            </DropdownMenuItem>
            {benefit.enroll && (
              <DropdownMenuItem onSelect={() => onSetEnrolled(!benefit.enrolled)}>
                {benefit.enrolled ? 'Mark as not enrolled' : 'I’ve enrolled'}
              </DropdownMenuItem>
            )}
            {!skipped && !done && (
              <DropdownMenuItem onSelect={() => onSetSkipped(true)}>
                I can&rsquo;t use it this {noun}
              </DropdownMenuItem>
            )}
            {used > 0 && !confirmed && (
              <>
                <DropdownMenuSeparator />
                <DropdownMenuItem tone="danger" onSelect={() => onSetUsed(0)}>
                  Clear the {fmtMoney(used)} I logged
                </DropdownMenuItem>
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <Dialog open={adding} onOpenChange={(o) => { setAdding(o); if (!o) setPartial('') }}>
        <DialogContent
          onCloseAutoFocus={(e) => {
            // The card may have moved to "Used this period", where it re-mounts and the
            // App focuses it. Otherwise send focus back to the button that opened the sheet.
            e.preventDefault()
            partButton.current?.focus()
          }}>
          <DialogTitle>How much did you spend?</DialogTitle>
          <DialogDescription className="num">
            {used > 0
              ? `${benefit.name}: ${fmtMoney(used)} of ${fmtMoney(amount)} is logged so far.`
              : `${benefit.name}: up to ${fmtMoney(amount)} counts toward this credit.`}
          </DialogDescription>
          <form onSubmit={(e) => { e.preventDefault(); applyPartial() }}>
            <Field label="Amount spent" htmlFor={`partial-${benefit.id}`}>
              <InputWithPrefix
                prefix="$"
                id={`partial-${benefit.id}`}
                type="number"
                inputMode="decimal"
                min="0"
                step="0.01"
                autoFocus
                value={partial}
                onChange={(e) => setPartial(e.target.value)}
              />
            </Field>
            <p className="num m-0 mt-2 min-h-[18px] text-body-sm text-text-secondary">
              {partialIsValid && (used + partialValue > amount
                ? `Only ${fmtMoney(remaining)} more counts toward this credit, so it will be logged as fully used.`
                : `That brings it to ${fmtMoney(used + partialValue)} of ${fmtMoney(amount)}.`)}
            </p>
            <DialogFooter>
              <DialogClose asChild><Button type="button" variant="text" size="large">Cancel</Button></DialogClose>
              <Button type="submit" size="large" disabled={!partialIsValid}>Log it</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {showNote && (
        <div className="mt-3 space-y-2 rounded-md bg-surface-low px-3.5 py-3 text-body text-text-secondary dark:bg-surface-high [&_p]:m-0">
          <p>{benefit.note}</p>
          {benefit.confidence === 'check' && (
            <p>Sources disagreed on this amount, so check it against your statement and correct it in Settings if it&rsquo;s wrong.</p>
          )}
          {manualOnly && <p>{manualOnly}</p>}
          {!benefit.enrolled && (
            <p>Amex pays this credit only after you enroll in the Amex app. Anything you spend before then earns nothing back.</p>
          )}
          {confirmed && <p>Amex posted this credit, so it can&rsquo;t be cleared by hand.</p>}
        </div>
      )}
    </article>
  )
}
