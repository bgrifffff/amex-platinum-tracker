import { useEffect, useState } from 'react'
import { usePlaidLink } from 'react-plaid-link'
import {
  Banner, Button, Chip, List, ListRow, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Surface,
} from '@/design-system'
import { createLinkToken, exchangePublicToken, type BridgeStatus } from '../plaid'
import { UNDETECTABLE, type LearnedRule, type MatchResult, type Txn } from '../matching'
import { fmtMoney } from '../periods'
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
        onError('Plaid returned no public token, so nothing was linked.')
        return
      }
      try {
        await exchangePublicToken(publicToken, metadata.institution?.name ?? undefined)
        setToken(null)
        onLinked()
      } catch (e) {
        onError(e instanceof Error ? e.message : String(e))
      }
    },
    onExit: (err) => {
      setToken(null)
      setStarting(false)
      if (err) onError(err.display_message || err.error_message || 'Link cancelled')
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
  teach: (pattern: string, benefitId: string) => void
  forget: (pattern: string) => void
}

export function Connection({
  status, online, error, busy, txns, match, benefits, learned,
  onRefresh, onSync, onUnlink, onError, teach, forget,
}: Props) {
  const enabled = benefits.filter((b) => b.enabled)

  const P = 'm-0 text-body text-text-secondary'
  const H3 = 'm-0 mb-1 text-title-md font-medium'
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
        <Banner label="Test data" title="These numbers are test data"
          body={<>Plaid&rsquo;s sandbox invents every transaction, so any &ldquo;Credit posted&rdquo; and the
            totals on every other tab are fake. Set <Code>PLAID_ENV=production</Code> before trusting
            them, and disconnect to clear the test data.</>} />
      )}

      {error && online !== false && (
        <div role="alert" className="rounded-lg bg-error-container px-5 py-4 text-body text-error">{error}</div>
      )}

      <Surface>
        {online === false ? (
          <>
            <p className={`${P} mb-3`}>
              Syncing needs the local Plaid server, which isn&rsquo;t running. Start it with{' '}
              <Code>npm run server</Code>. SETUP.md covers the keys it needs.
            </p>
            <Button variant="tonal" onClick={onRefresh}>Check again</Button>
          </>
        ) : !status ? (
          <p className={P}>Checking&hellip;</p>
        ) : !status.linked ? (
          <>
            <p className={`${P} mb-3`}>
              Connect the card and the app reads your statement credits directly. You sign in on
              American Express&rsquo;s own page through Plaid, so no password reaches this app, and the
              access token it stores never leaves your machine. Running against Plaid{' '}
              <Chip tone="warning">{status.env}</Chip>.
            </p>
            <LinkButton label="Connect American Express" onLinked={onRefresh} onError={onError} />
          </>
        ) : (
          <>
            <p className={`${P} mb-3`}>
              Connected to <span className="font-medium text-text">{status.institutionName ?? 'your card'}</span>{' '}
              &middot; {status.transactionCount} transactions &middot;{' '}
              {status.lastSyncedAt
                ? `last synced ${new Date(status.lastSyncedAt).toLocaleString('en-US')}`
                : 'never synced'}{' '}
              &middot; Plaid {status.env}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button onClick={onSync} loading={busy}>Sync now</Button>
              <Button variant="text" tone="danger" onClick={onUnlink} disabled={busy}>Disconnect</Button>
            </div>
          </>
        )}
      </Surface>

      {status?.linked && (
        <Surface>
          <h3 className={H3}>What the sync found</h3>
          <p className={P}>
            {match.credits.length} statement {match.credits.length === 1 ? 'credit' : 'credits'} matched
            to a benefit, {match.pending.length} qualifying{' '}
            {match.pending.length === 1 ? 'purchase' : 'purchases'} still waiting on a credit,{' '}
            {match.unclaimed.length} unrecognized{' '}
            {match.unclaimed.length === 1 ? 'credit' : 'credits'} out of {txns.length} transactions.
          </p>
          {match.credits.length > 0 && (
            <div className="mt-3 flex flex-col gap-1">
              {match.credits.slice(0, 8).map((c) => (
                <div key={c.transactionId} className="flex flex-wrap items-center gap-2 text-body">
                  <span className="text-text-secondary">{c.date}</span>
                  <span className="num font-medium">{fmtMoney(c.amount)}</span>
                  <span className="text-text-secondary">{c.name}</span>
                  {c.confidence === 'medium' && <Chip tone="warning">Amount differs</Chip>}
                </div>
              ))}
            </div>
          )}
        </Surface>
      )}

      {match.unclaimed.length > 0 && (
        <Surface>
          <h3 className={H3}>Credits the matcher didn&rsquo;t recognize</h3>
          <p className={`${P} mb-3`}>
            Amex does not publish the wording it uses on benefit credits, so some will not match the
            built-in rules. Tell the app which benefit each one belongs to and it will recognize that
            wording from now on.
          </p>
          <List>
            {match.unclaimed.slice(0, 12).map((t) => (
              <ListRow
                key={t.id}
                title={t.name}
                subtitle={<>{t.date} &middot; {fmtMoney(Math.abs(t.amount))} credited</>}
                trailing={
                  <Select onValueChange={(v) => teach(t.name, v)}>
                    <SelectTrigger className="w-[200px]" aria-label={`Assign ${t.name} to a benefit`}>
                      <SelectValue placeholder="Pick a benefit" />
                    </SelectTrigger>
                    <SelectContent>
                      {enabled.map((b) => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}
                    </SelectContent>
                  </Select>
                }
              />
            ))}
          </List>
        </Surface>
      )}

      {learned.length > 0 && (
        <Surface>
          <h3 className={`${H3} mb-3`}>Wording you&rsquo;ve taught the matcher</h3>
          <List>
            {learned.map((l) => {
              const b = benefits.find((x) => x.id === l.benefitId)
              return (
                <ListRow
                  key={l.pattern}
                  title={l.pattern}
                  subtitle={`counts as ${b?.name ?? l.benefitId}`}
                  trailing={<Button variant="text" onClick={() => forget(l.pattern)}>Forget</Button>}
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
