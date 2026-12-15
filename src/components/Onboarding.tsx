import { useState } from 'react'
import { AlertCircle } from 'lucide-react'
import { Button, Field, InputWithPrefix, List, ListRow, Surface, Switch } from '@/design-system'
import { DateField } from './DateField'
import { LinkButton } from './Connection'
import type { LiveBenefit } from '../store'
import { fmtMoney } from '../periods'

/**
 * First run.
 *
 * The app used to open straight onto the dashboard and ask for what it needed through prompt
 * cards wedged between the credits, so a new arrival met a headline figure built from
 * assumptions they had never been asked about. Four questions up front, each on its own
 * screen, each explaining why it is being asked: what the card costs, when it was opened,
 * whether to read the statement, and which credits are actually theirs.
 *
 * Nothing here is a gate. Every answer has a sensible default and every screen can be
 * skipped, because someone who just wants to see the thing should be allowed to, and all
 * four live in Settings afterwards anyway.
 */

type Step = 'what' | 'card' | 'connect' | 'credits'
const ORDER: Step[] = ['what', 'card', 'connect', 'credits']

export function Onboarding({
  benefits, annualFee, cardOpened, today, linked, error,
  setAnnualFee, setCardOpened, setEnabled, onRefresh, onError, onDone,
}: {
  benefits: LiveBenefit[]
  annualFee: number
  cardOpened: string | null
  today: Date
  /** True once a card is connected, which turns the connect step into a confirmation. */
  linked: boolean
  /** Why connecting failed, if it did. Shown here because first run has nowhere else. */
  error: string | null
  setAnnualFee: (fee: number) => void
  setCardOpened: (date: string | null) => void
  /** Turns a credit on or off for this cardholder. */
  setEnabled: (id: string, enabled: boolean) => void
  onRefresh: () => void
  onError: (message: string) => void
  /** Records that setup is finished and hands over to the dashboard. */
  onDone: () => void
}) {
  const [step, setStep] = useState<Step>('what')
  const [feeDraft, setFeeDraft] = useState(String(annualFee))
  const i = ORDER.indexOf(step)

  function commitFee() {
    const n = Number(feeDraft)
    if (Number.isFinite(n) && n >= 0) setAnnualFee(n)
    else setFeeDraft(String(annualFee))
  }

  const next = () => setStep(ORDER[Math.min(ORDER.length - 1, i + 1)])
  const back = () => setStep(ORDER[Math.max(0, i - 1)])

  return (
    <div className="relative z-[1] mx-auto flex min-h-dvh max-w-[840px] flex-col px-4 py-6 pb-[calc(16px+env(safe-area-inset-bottom))] sm:px-6">
      {/* Where you are, without numbering the screens: four questions is short enough that a
          "Step 2 of 4" label would be the loudest thing on a page that is mostly one field. */}
      <div className="mb-8 flex gap-1.5" role="presentation">
        {ORDER.map((s, n) => (
          <span
            key={s}
            className={`h-1 flex-1 rounded-full transition-colors duration-medium ease-standard ${
              n <= i ? 'bg-primary' : 'bg-outline-variant'
            }`}
          />
        ))}
      </div>

      {/* Clears the sticky bar below, so the last row of a long list is readable. */}
      <div className="flex flex-1 flex-col pb-4">
        {step === 'what' && (
          <Intro fee={annualFee} onNext={next} />
        )}

        {step === 'card' && (
          <Screen
            title="Your card"
            blurb="Two things set every figure in the app. Both are editable later in Settings."
          >
            <Surface>
              <Field label="Annual fee" htmlFor="ob-fee">
                <InputWithPrefix
                  prefix="$"
                  id="ob-fee"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="1"
                  className="w-[150px]"
                  value={feeDraft}
                  onChange={(e) => setFeeDraft(e.target.value)}
                  onBlur={commitFee}
                  onKeyDown={(e) => { if (e.key === 'Enter') commitFee() }}
                />
              </Field>
              <p className="m-0 mt-2 mb-5 text-body-sm text-text-secondary">
                That&rsquo;s the US Consumer Platinum. Change it if your card bills differently.
              </p>

              <Field label="When you opened the card" htmlFor="ob-opened">
                <DateField id="ob-opened" value={cardOpened} today={today} onCommit={setCardOpened} />
              </Field>
              <p className="m-0 mt-2 text-body-sm text-text-secondary">
                Credits that closed before this date were never yours, so the app won&rsquo;t
                count them against you. Leave it blank if you&rsquo;ve had the card all year.
              </p>
            </Surface>
          </Screen>
        )}

        {step === 'connect' && (
          <Screen
            title={linked ? 'Your card is connected' : 'Connect your Amex'}
            blurb={
              linked
                ? 'The app will read posted credits from your statement from now on.'
                : 'Amex posts most credits to your statement days or weeks after you spend. Connecting lets the app spot them for you instead of asking you to remember.'
            }
          >
            <Surface variant="tonal">
              <p className="m-0 text-body text-text-secondary">
                {linked
                  ? 'The app reads transactions only. It never sees your Amex password, can never move money, and your credits stay on this device.'
                  : 'You sign in with Amex directly through Plaid. The app never sees your password, reads transactions only, and can never move money. Your credits stay on this device.'}
              </p>
            </Surface>
            {/* Without this the button spins, gives up and says nothing, which on first run
                leaves her guessing at a bridge that is unreachable or wants its code. */}
            {!linked && error && (
              <Surface role="alert" compact className="mt-4 flex items-start gap-3 text-body">
                <AlertCircle className="mt-0.5 size-5 shrink-0 text-error" aria-hidden />
                <span>{error}</span>
              </Surface>
            )}
            {!linked && (
              <p className="m-0 mt-4 text-body-sm text-text-secondary">
                You can skip this and tick credits off by hand. Connecting later takes one tap in
                Settings.
              </p>
            )}
          </Screen>
        )}

        {step === 'credits' && (
          <Screen
            title="Which credits do you have?"
            blurb="Turn off the ones you can’t use. They stop counting toward your fee, and nothing you turn off here is gone for good."
          >
            <Surface>
              <List>
                {benefits.map((b) => (
                  <ListRow
                    key={b.id}
                    asLabel
                    title={b.name}
                    subtitle={cadenceLine(b)}
                    trailing={
                      <Switch
                        checked={b.enabled}
                        onCheckedChange={(on) => setEnabled(b.id, on)}
                        aria-label={b.name}
                      />
                    }
                  />
                ))}
              </List>
            </Surface>
          </Screen>
        )}
      </div>

      {/* Wraps rather than crushing, like the rows in List: three controls and a button
          named for the whole of American Express do not fit one phone-width line, and a
          primary action with its last letter cut off is worse than one on its own line. */}
      {step !== 'what' && (
        <div className="glass sticky bottom-4 mt-8 flex flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded-lg px-3 py-2">
          <Button variant="text" onClick={back}>Back</Button>
          {step === 'connect' && !linked ? (
            <div className="flex flex-1 flex-wrap items-center justify-end gap-2">
              <Button variant="text" onClick={next}>Not now</Button>
              <LinkButton label="Connect American Express" onLinked={() => { onRefresh(); next() }} onError={onError} />
            </div>
          ) : step === 'credits' ? (
            <Button size="large" onClick={onDone}>Start tracking</Button>
          ) : (
            <Button size="large" onClick={next}>Continue</Button>
          )}
        </div>
      )}
    </div>
  )
}

/** "Every month", "Every quarter, Jan to Mar" and so on: why a credit expires when it does. */
function cadenceLine(b: LiveBenefit): string {
  const every = {
    monthly: 'Every month',
    quarterly: 'Every quarter',
    semiannual: 'Every six months',
    annual: 'Once a year',
  }[b.cadence] ?? 'Once a year'
  return `${fmtMoney(b.amount)}. ${every}.`
}

/**
 * The opening screen carries the argument for the app existing, so it gets the hero and no
 * form. Everything after it is a question, and questions get a plain title.
 */
function Intro({ fee, onNext }: { fee: number; onNext: () => void }) {
  return (
    <div className="flex flex-1 flex-col justify-center">
      <h1 className="m-0 mb-3 text-display font-medium">Platinum Benefits</h1>
      <p className="m-0 mb-2 text-body text-text-secondary">
        Your card charges {fmtMoney(fee)} a year. The credits that pay it back reset on five
        different schedules, and an unused one is simply gone when its period closes.
      </p>
      <p className="m-0 mb-8 text-body text-text-secondary">
        This app keeps count: what&rsquo;s still open, how long you have, and how much of the
        fee you&rsquo;ve earned back so far.
      </p>
      <div>
        <Button size="large" onClick={onNext}>Set up your card</Button>
      </div>
    </div>
  )
}

function Screen({ title, blurb, children }: { title: string; blurb: string; children: React.ReactNode }) {
  return (
    <>
      <h1 className="m-0 mb-2 text-title-lg font-medium">{title}</h1>
      <p className="m-0 mb-6 text-body text-text-secondary">{blurb}</p>
      {children}
    </>
  )
}
