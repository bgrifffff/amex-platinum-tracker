import { useEffect, useState } from 'react'
import { AlertCircle } from 'lucide-react'
import { usePlaidLink } from 'react-plaid-link'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogTitle, AlertDialogTrigger, Button, Chip, List, ListRow, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Surface,
} from '@/design-system'
import { createLinkToken, exchangePublicToken, type BridgeStatus } from '../plaid'
import { UNDETECTABLE, type LearnedRule, type MatchResult, type Txn } from '../matching'
import { fmtMoney, shortDate, shortIsoDate } from '../periods'
import type { LiveBenefit } from '../store'

function LinkButton({ onLinked, onError, label }: {
  onLinked: () => void
  onError: (m: string) => void
  label: string
}) {
  const [token, setToken] = useState<string | null>(null)
  const [starting, setStarting] = useState(false)

  const { open, ready } = usePlaidLink({
    token,
    onSuccess: async (publicToken, metadata) => {
      if (!publicToken) {
        onError('The card didn\u2019t connect. Try again.')
        return
      }
      try {
        await exchangePublicToken(publicToken, metadata.institution?.name ?? undefined)
        setToken(null)
        onLinked()
      } catch (e) {
        console.error(e)
        onError('The card didn\u2019t connect. Try again.')
      }
    },
    onExit: (err) => {
      setToken(null)
      setStarting(false)
      if (err) onError(err.display_message || err.error_message || 'Connection canceled.')
    },
  })

  useEffect(() => {
    if (token && ready) {
      open()
      setStarting(false)
    }
  }, [token, ready, open])

  async function begin() {
    setStarting(true)
    try {
      setToken(await createLinkToken())
    } catch (e) {
      setStarting(false)
      onError(e instanceof Error ? e.message : String(e))
    }
  }

  return (
    <Button onClick={begin} disabled={starting}>
      {starting ? 'Opening…' : label}
    </Button>
  )
}

interface Props {
  status: BridgeStatus | null
  online: boolean | null
  error: string | null
  busy: boolean
  txns: Txn[]
  match: MatchResult
  benefits: LiveBenefit[]
  learned: LearnedRule[]
  onRefresh: () => void
  onSync: () => void
  onUnlink: () => void
  onError: (m: string) => void
  forget: (pattern: string) => void
}

export function Connection({
  status, online, error, busy, txns, match, benefits, learned,
  onRefresh, onSync, onUnlink, onError, forget,
}: Props) {
  const P = 'm-0 text-body text-text-secondary'
  const H3 = 'm-0 mb-1 text-body font-medium'
  const Code = ({ children }: { children: string }) => (
    <code className="rounded-xs bg-surface-high px-1 py-0.5 font-mono text-[0.9em] text-text">{children}</code>
  )

  return (
    <div className="flex flex-col gap-3">
      {/*
        Sandbox transactions are invented by Plaid. They match, earn green "Credit posted"
        badges and inflate the headline, with nothing otherwise saying the money is fictional.
      */}
      {status?.linked && status.env === 'sandbox' && (
        <Surface variant="tonal" as="section" aria-labelledby="sandbox-title">
          <h3 className={H3} id="sandbox-title">These numbers are test data</h3>
          <p className={P}>
            Plaid&rsquo;s sandbox invents every transaction, so any &ldquo;Credit posted&rdquo; and the
            totals on every other page are fake. Set <Code>PLAID_ENV=production</Code> before trusting
            them, and disconnect to clear the test data.
          </p>
        </Surface>
      )}

      {error && online !== false && (
        <Surface role="alert" compact className="flex items-start gap-3 text-body">
          <AlertCircle className="mt-0.5 size-5 shrink-0 text-error" aria-hidden />
          <span>{error}</span>
        </Surface>
      )}

      <Surface>
        {online === false ? (
          <>
            <p className={`${P} mb-3`}>
              Syncing needs the local Plaid server, which isn&rsquo;t running. Start it with{' '}
              <Code>npm run server</Code>. SETUP.md covers the keys it needs.
            </p>
            <Button onClick={onRefresh}>Check again</Button>
          </>
        ) : !status ? (
          <p className={P}>Checking&hellip;</p>
        ) : !status.linked ? (
          <>
            <p className={`${P} mb-3`}>
              Connect the card and the app reads your statement credits directly. You sign in on
              American Express&rsquo;s own page through Plaid, so no password reaches this app, and the
              access token it stores never leaves your machine. Running against Plaid{' '}
              <Chip>{status.env}</Chip>.
            </p>
            <LinkButton label="Connect American Express" onLinked={onRefresh} onError={onError} />
          </>
        ) : (
          <>
            <p className={`${P} mb-3`}>
              Connected to <span className="font-medium text-text">{status.institutionName ?? 'your card'}</span>{' '}
              &middot; {status.transactionCount} transactions &middot;{' '}
              {status.lastSyncedAt
                ? `last synced ${shortDate(new Date(status.lastSyncedAt))}`
                : 'never synced'}{' '}
              &middot; Plaid {status.env}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button onClick={onSync} loading={busy}>Sync now</Button>
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="text" tone="danger" disabled={busy}>Disconnect</Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogTitle>Disconnect American Express?</AlertDialogTitle>
                  <AlertDialogDescription>
                    The app stops syncing and deletes the transactions it stored, so posted credits stop
                    counting. What you logged yourself stays, and you can connect the card again later.
                  </AlertDialogDescription>
                  <AlertDialogFooter>
                    <AlertDialogCancel asChild><Button variant="text" size="large">Cancel</Button></AlertDialogCancel>
                    <AlertDialogAction asChild>
                      <Button size="large" tone="danger" onClick={onUnlink}>Disconnect</Button>
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </>
        )}
      </Surface>

      {status?.linked && (
        <Surface>
          <h3 className={H3}>Last sync</h3>
          <p className={P}>
            Of {txns.length} transactions, {match.credits.length}{' '}
            {match.credits.length === 1 ? 'is a credit' : 'are credits'} matched to a benefit,{' '}
            {match.pending.length} {match.pending.length === 1 ? 'is a purchase' : 'are purchases'} waiting
            on a credit, and {match.unclaimed.length}{' '}
            {match.unclaimed.length === 1 ? 'is a credit' : 'are credits'} to sort.
          </p>
          {match.credits.length > 0 && (
            <div className="mt-3 flex flex-col gap-1">
              {match.credits.slice(0, 8).map((c) => (
                <div key={c.transactionId} className="flex flex-wrap items-center gap-2 text-body">
                  <span className="text-text-secondary">{shortIsoDate(c.date)}</span>
                  <span className="num font-medium">{fmtMoney(c.amount)}</span>
                  <span className="text-text-secondary">{c.name}</span>
                  {c.confidence === 'medium' && <Chip>Amount differs</Chip>}
                </div>
              ))}
            </div>
          )}
        </Surface>
      )}


      {learned.length > 0 && (
        <Surface>
          <h3 className={`${H3} mb-3`}>Saved matches</h3>
          <List>
            {learned.map((l) => {
              const b = benefits.find((x) => x.id === l.benefitId)
              return (
                <ListRow
                  key={l.pattern}
                  title={l.pattern}
                  subtitle={`Counts toward ${b?.name ?? l.benefitId}`}
                  trailing={<Button variant="text" tone="danger" onClick={() => forget(l.pattern)}
                    aria-label={`Remove the saved match for ${l.pattern}`}>Remove</Button>}
                />
              )
            })}
          </List>
        </Surface>
      )}

      {status?.linked && (
        <Surface variant="tonal">
          <h3 className={`${H3} mb-2`}>What syncing cannot tell you</h3>
          <div className="space-y-2">
            {Object.entries(UNDETECTABLE).map(([id, why]) => <p className={P} key={id}>{why}</p>)}
            <p className={P}>
              Credits also post days to weeks after the purchase. A benefit marked &ldquo;Spent, waiting
              for the credit&rdquo; means the purchase landed but Amex hasn&rsquo;t paid it back yet, so
              don&rsquo;t spend against that credit twice.
            </p>
          </div>
        </Surface>
      )}
    </div>
  )
}

/**
 * Credits Amex posted that the matcher couldn't place. Settings shows this first, because
 * the gear's dot and the main page's prompt both lead here.
 */
export function CreditsToSort({ match, benefits, teach, dismiss, undismiss, dismissed }: {
  match: MatchResult
  benefits: LiveBenefit[]
  teach: (pattern: string, benefitId: string) => void
  /** Marks a transaction as not a benefit credit, so it leaves the queue. */
  dismiss: (id: string) => void
  undismiss: (id: string) => void
  /** Ids the user dismissed by hand, as opposed to ones read as refunds. */
  dismissed: readonly string[]
}) {
  const [showRefunds, setShowRefunds] = useState(false)
  const enabled = benefits.filter((b) => b.enabled)
  if (match.unclaimed.length === 0 && match.refunds.length === 0) return null

  const picker = (t: { id: string; name: string }, canDismiss: boolean) => (
    <div className="flex flex-1 flex-wrap items-center justify-end gap-1">
      <Select onValueChange={(v) => teach(t.name, v)}>
        <SelectTrigger className="w-[190px] max-w-full" aria-label={`Assign ${t.name} to a benefit`}>
          <SelectValue placeholder="Pick a benefit" />
        </SelectTrigger>
        <SelectContent>
          {enabled.map((b) => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}
        </SelectContent>
      </Select>
      {canDismiss && (
        <Button variant="text" tone="neutral" size="small" onClick={() => dismiss(t.id)}
          aria-label={`${t.name} is not a benefit credit`}>
          Not a credit
        </Button>
      )}
    </div>
  )

  return (
    <Surface>
      {match.unclaimed.length > 0 ? (
        <>
          <p className="m-0 mb-3 text-body text-text-secondary">
            These credits posted to your card, but the app couldn&rsquo;t tell which benefit
            they&rsquo;re for. Pick one and the app will recognize the same wording next time,
            or say it isn&rsquo;t a benefit credit at all.
          </p>
          <List>
            {match.unclaimed.slice(0, 12).map((t) => (
              <ListRow
                key={t.id}
                title={t.name}
                subtitle={<>{shortIsoDate(t.date)} &middot; {fmtMoney(Math.abs(t.amount))} credited</>}
                trailing={picker(t, true)}
              />
            ))}
          </List>
        </>
      ) : null}

      {match.refunds.length > 0 && (
        <div className={match.unclaimed.length > 0 ? 'mt-4 border-t border-outline-variant pt-3' : 'mt-3'}>
          <Button variant="text" tone="neutral" size="small" className="-ml-3"
            onClick={() => setShowRefunds((v) => !v)} aria-expanded={showRefunds}>
            {showRefunds ? 'Hide' : 'Show'} {match.refunds.length}{' '}
            {match.refunds.length === 1 ? 'refund' : 'refunds'} left out
          </Button>
          {showRefunds && (
            <>
              <p className="m-0 mt-1 mb-2 text-body-sm text-text-secondary">
                These read as merchant refunds, not benefit credits, so they aren&rsquo;t counted.
                Assign one if that&rsquo;s wrong.
              </p>
              <List>
                {match.refunds.slice(0, 20).map((t) => (
                  <ListRow
                    key={t.id}
                    title={t.name}
                    subtitle={<>{shortIsoDate(t.date)} &middot; {fmtMoney(Math.abs(t.amount))} refunded</>}
                    trailing={picker(t, false)}
                    meta={dismissed.includes(t.id) ? (
                      <Button variant="text" tone="neutral" size="small"
                        onClick={() => undismiss(t.id)}
                        aria-label={`Put ${t.name} back in the sort queue`}>
                        Undo
                      </Button>
                    ) : undefined}
                  />
                ))}
              </List>
            </>
          )}
        </div>
      )}
    </Surface>
  )
}
