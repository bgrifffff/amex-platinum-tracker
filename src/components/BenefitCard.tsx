import { useRef, useState } from 'react'
import { Button, Dialog, DropdownMenu, IconButton, TextField } from '@radix-ui/themes'
import { CADENCE_LABEL, fmtMoney, type PeriodRef } from '../periods'
import type { LiveBenefit } from '../store'
import { CheckIcon, ClockIcon, MoreIcon } from './icons'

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
export function deadlineTone(daysLeft: number): '' | 'primary' | 'error' {
  if (daysLeft <= CRITICAL_DAYS) return 'error'
  if (daysLeft <= URGENT_DAYS) return 'primary'
  return ''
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
      className={`bcard${skipped ? ' quiet' : done ? ' done' : ''}`}
      data-card={benefit.id}
      tabIndex={-1}
      aria-labelledby={nameId}
      style={{ viewTransitionName: `card-${benefit.id}` } as React.CSSProperties}
    >
      <div className="bcard-top">
        <div style={{ minWidth: 0 }}>
          <h4 className="bcard-name" id={nameId}>{benefit.name}</h4>
          <div className="bcard-meta">
            {CADENCE_LABEL[benefit.cadence]}, {period.label}
            {showDeadline && !done && !skipped && `, use by ${deadline}`}
          </div>
        </div>
        <div className={`bcard-amount num${done ? ' success' : ''}`}>
          {used > 0 && !done
            ? <>{fmtMoney(used)} <span className="of">of {fmtMoney(amount)}</span></>
            : fmtMoney(amount)}
        </div>
      </div>

      <div className="bcard-chips">
        {/* One chip for state, so "used" and "awaiting" can never contradict each other. */}
        {skipped ? (
          showDeadline ? <span className="chip">Not using this {noun}</span> : null
        ) : confirmed ? (
          <span className="chip success"><CheckIcon size={14} />Credit posted</span>
        ) : done ? (
          <span className="chip success">Logged by you</span>
        ) : awaiting ? (
          <span className="chip primary">Spent, waiting for the credit</span>
        ) : showDeadline ? (
          <span className={`chip ${deadlineTone(daysLeft)}`}>
            <ClockIcon size={14} />{daysPhrase(daysLeft)}
          </span>
        ) : null}
        {/* Enrollment lives in one banner above the list. Repeating it on every card was noise,
            so the card only says so in views where that banner isn't beside it. */}
        {!benefit.enrolled && !skipped && showDeadline && <span className="chip warning">Not enrolled</span>}
      </div>

      <div className="bcard-actions">
        {skipped ? (
          <Button size="2" variant="soft" onClick={() => onSetSkipped(false)}
            aria-label={`I can use ${benefit.name} after all`}>
            I can use it after all
          </Button>
        ) : done ? (
          confirmed ? null : (
            <Button size="2" variant="ghost" className="flush" onClick={() => onSetUsed(0)}
              aria-label={`Clear what you logged for ${benefit.name}`}>Clear</Button>
          )
        ) : (
          <>
            <Button size="2" variant={emphasis ? 'solid' : 'soft'} onClick={() => onSetUsed(amount)}
              aria-label={`Log ${fmtMoney(remaining)} spent on ${benefit.name}`}>
              Log {fmtMoney(remaining)} spent
            </Button>
            <Button size="2" variant="ghost" className="flush" ref={partButton} onClick={() => setAdding(true)}
              aria-label={`Log part of ${benefit.name}`}>
              Log part of it
            </Button>
          </>
        )}

        <span className="spacer" />

        <DropdownMenu.Root>
          <DropdownMenu.Trigger>
            <IconButton size="2" variant="ghost" color="gray" aria-label={`More for ${benefit.name}`}>
              <MoreIcon />
            </IconButton>
          </DropdownMenu.Trigger>
          <DropdownMenu.Content align="end">
            <DropdownMenu.Item onSelect={() => setShowNote((v) => !v)}>
              {showNote ? 'Hide details' : 'Show details'}
            </DropdownMenu.Item>
            {benefit.enroll && (
              <DropdownMenu.Item onSelect={() => onSetEnrolled(!benefit.enrolled)}>
                {benefit.enrolled ? 'Mark as not enrolled' : 'I’ve enrolled'}
              </DropdownMenu.Item>
            )}
            {!skipped && !done && (
              <DropdownMenu.Item onSelect={() => onSetSkipped(true)}>
                I can&rsquo;t use it this {noun}
              </DropdownMenu.Item>
            )}
            {used > 0 && !confirmed && (
              <>
                <DropdownMenu.Separator />
                <DropdownMenu.Item color="red" onSelect={() => onSetUsed(0)}>
                  Clear the {fmtMoney(used)} I logged
                </DropdownMenu.Item>
              </>
            )}
          </DropdownMenu.Content>
        </DropdownMenu.Root>
      </div>

      <Dialog.Root open={adding} onOpenChange={(o) => { setAdding(o); if (!o) setPartial('') }}>
        <Dialog.Content className="sheet" maxWidth="420px" aria-describedby={undefined}
          onCloseAutoFocus={(e) => {
            // The card may have moved to "Used this period", where it re-mounts and the
            // App focuses it. Otherwise send focus back to the button that opened the sheet.
            e.preventDefault()
            partButton.current?.focus()
          }}>
          <Dialog.Title className="sheet-title">How much did you spend?</Dialog.Title>
          <p className="sheet-sub num">
            {used > 0
              ? `${benefit.name}: ${fmtMoney(used)} of ${fmtMoney(amount)} is logged so far.`
              : `${benefit.name}: up to ${fmtMoney(amount)} counts toward this credit.`}
          </p>
          <form onSubmit={(e) => { e.preventDefault(); applyPartial() }}>
            <label className="field-label" htmlFor={`partial-${benefit.id}`}>Amount spent</label>
            <TextField.Root
              id={`partial-${benefit.id}`}
              size="3"
              type="number"
              inputMode="decimal"
              min="0"
              step="0.01"
              autoFocus
              value={partial}
              onChange={(e) => setPartial(e.target.value)}
            >
              <TextField.Slot>$</TextField.Slot>
            </TextField.Root>
            <p className="muted num" style={{ fontSize: 13, margin: '8px 0 0', minHeight: 18 }}>
              {partialIsValid && (used + partialValue > amount
                ? `Only ${fmtMoney(remaining)} more counts toward this credit, so it will be logged as fully used.`
                : `That brings it to ${fmtMoney(used + partialValue)} of ${fmtMoney(amount)}.`)}
            </p>
            <div className="sheet-actions">
              <Dialog.Close><Button type="button" variant="ghost" size="3" className="flush">Cancel</Button></Dialog.Close>
              <Button type="submit" size="3" disabled={!partialIsValid}>Log it</Button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Root>

      {showNote && (
        <div className="bcard-note">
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
