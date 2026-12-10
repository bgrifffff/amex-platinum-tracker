import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { CalendarDays, Clock, Moon, RefreshCw, SlidersHorizontal, Sun } from 'lucide-react'
import {
  Banner, BannerRow, Button, Chip, Count, Meter, NavList, NavTrigger, SectionHeader, SegmentedButton,
  SegmentedButtonItem, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Snackbar, StatTile,
  StatTiles, Surface, Tabs, TabsContent, ThemeProvider,
} from '@/design-system'
import { DateField } from './components/DateField'
import { BenefitCard, daysPhrase, deadlineTone } from './components/BenefitCard'
import { YearGrid } from './components/YearGrid'
import { Settings } from './components/Settings'
import { Connection } from './components/Connection'
import { CATEGORY_ORDER, type Category } from './benefits'
import { daysLeft, fmtMoney, periodFor } from './periods'
import {
  amountForPeriod, annualValue, useTracker, yearTotals, type AppState, type Claim, type LiveBenefit,
} from './store'
import { useBridge } from './plaid'
import { UNDETECTABLE, awaitingCredit, creditTotals, matchTransactions } from './matching'

type Tab = 'now' | 'year' | 'settings'
type Grouping = 'deadline' | 'category'

interface Row {
  benefit: LiveBenefit
  period: ReturnType<typeof periodFor>
  amount: number
  used: number
  left: number
}

interface Snack {
  id: number
  message: string
  undo?: () => void
}

function useAppearance() {
  const [appearance, setAppearance] = useState<'dark' | 'light'>(() => {
    try {
      const saved = localStorage.getItem('amex-platinum-tracker.theme')
      if (saved === 'light' || saved === 'dark') return saved
    } catch { /* storage blocked */ }
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
  })

  useEffect(() => {
    try {
      localStorage.setItem('amex-platinum-tracker.theme', appearance)
    } catch { /* storage blocked */ }
    // Match the browser chrome to the page. Read after the mode class lands on <html>.
    requestAnimationFrame(() => {
      const surface = getComputedStyle(document.documentElement).getPropertyValue('--ds-color-surface').trim()
      if (surface) document.querySelector('meta[name="theme-color"]')?.setAttribute('content', surface)
    })
  }, [appearance])

  return { appearance, toggle: () => setAppearance((a) => (a === 'dark' ? 'light' : 'dark')) }
}

/**
 * Animate a state change where the browser supports view transitions, so a card that
 * moves into "Used this period" slides there instead of jumping.
 */
function withTransition(update: () => void) {
  type VT = { ready: Promise<void>; finished: Promise<void>; updateCallbackDone: Promise<void> }
  const doc = document as Document & { startViewTransition?: (cb: () => void) => VT }
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  // A hidden tab can't run a transition, and the browser rejects it.
  if (!doc.startViewTransition || reduce || document.visibilityState !== 'visible') {
    update()
    return
  }
  const vt = doc.startViewTransition(() => flushSync(update))
  // An interrupted transition still applies the update; only the animation is lost.
  vt.ready.catch(() => {})
  vt.finished.catch(() => {})
  vt.updateCallbackDone.catch(() => {})
}

/**
 * After a write, a card often moves to another section and re-mounts, which drops
 * keyboard focus to <body>. Put it back on the first element the selector finds.
 * Waits out the view transition, and never scrolls, so a mouse user isn't yanked away.
 */
function focusSoon(selector: string) {
  window.setTimeout(() => {
    document.querySelector<HTMLElement>(selector)?.focus({ preventScroll: true })
  }, 320)
}

function shortDate(d: Date): string {
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

function syncedAgo(iso: string | null, now: Date): string {
  if (!iso) return 'Not synced yet'
  const mins = Math.round((now.getTime() - new Date(iso).getTime()) / 60000)
  if (mins < 1) return 'Synced just now'
  if (mins < 60) return `Synced ${mins} min ago`
  const hours = Math.round(mins / 60)
  if (hours < 24) return `Synced ${hours} h ago`
  return `Synced ${shortDate(new Date(iso))}`
}

export default function App() {
  const t = useTracker()
  const { appearance, toggle } = useAppearance()
  const [tab, setTab] = useState<Tab>('now')
  const [grouping, setGrouping] = useState<Grouping>('deadline')
  const [showEnroll, setShowEnroll] = useState(false)
  // A countdown app must not freeze its clock at mount: a tab left open overnight
  // would keep reporting yesterday's days-left and never roll into the next period.
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const tick = () => setNow(new Date())
    const id = setInterval(tick, 60_000)
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearInterval(id)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [])
  const thisYear = now.getFullYear()
  const [year, setYear] = useState(thisYear)

  const bridge = useBridge()

  // ---------- undo snackbar ----------
  const [snack, setSnack] = useState<Snack | null>(null)
  const snackTimer = useRef<number>()
  const snackHeld = useRef(false)
  const armSnack = useCallback(() => {
    window.clearTimeout(snackTimer.current)
    // Ten seconds, and the clock stops while the pointer or focus is on the snackbar,
    // so a keyboard user can reach Undo.
    snackTimer.current = window.setTimeout(() => { if (!snackHeld.current) setSnack(null) }, 10_000)
  }, [])
  const notify = useCallback((message: string, undo?: () => void) => {
    setSnack({ id: Date.now(), message, undo })
    armSnack()
  }, [armSnack])

  const undoWith = useCallback((message: string, before: AppState, focus?: string) => () => {
    withTransition(() => t.importState(before))
    if (focus) focusSoon(focus)
    notify(`Undid: ${message}`)
  }, [t.importState, notify])

  /** Run a write and offer to put the previous state back. `focus` is where keyboard focus lands after. */
  const act = useCallback((message: string, write: () => void, focus?: string) => {
    const before: AppState = t.state
    withTransition(write)
    if (focus) focusSoon(focus)
    notify(message, undoWith(message, before, focus))
  }, [t.state, notify, undoWith])

  // Ctrl+Z or Cmd+Z undoes the last change while its snackbar is up, outside text fields.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.shiftKey || e.key.toLowerCase() !== 'z') return
      const el = e.target instanceof Element ? e.target : null
      if (el?.closest('input, textarea, select, [contenteditable="true"]')) return
      if (!snack?.undo) return
      e.preventDefault()
      const undo = snack.undo
      setSnack(null)
      undo()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [snack])

  const match = useMemo(
    () => matchTransactions(bridge.txns, t.benefits, bridge.learned),
    [bridge.txns, t.benefits, bridge.learned],
  )
  const autoTotals = useMemo(() => creditTotals(match.credits), [match.credits])
  const awaiting = useMemo(() => awaitingCredit(match), [match])

  /**
   * A posted statement credit is stronger evidence than a manual tick, so the two are
   * merged by taking whichever is larger rather than summing them.
   */
  const claimFor = useCallback((benefitId: string, periodKey: string): Claim | undefined => {
    const manual = t.claimFor(benefitId, periodKey)
    const auto = autoTotals.get(benefitId + '|' + periodKey) ?? 0
    const used = Math.max(manual?.used ?? 0, auto)
    if (used <= 0) return undefined
    return { used, at: manual?.at ?? '' }
  }, [t.claimFor, autoTotals])

  const rows = useMemo<Row[]>(() => t.benefits
    .filter((b) => b.enabled)
    .map((benefit) => {
      const period = periodFor(benefit.cadence, now)
      const amount = amountForPeriod(benefit, period)
      return {
        benefit,
        period,
        amount,
        used: Math.min(claimFor(benefit.id, period.key)?.used ?? 0, amount),
        left: daysLeft(period, now),
      }
    }), [t.benefits, claimFor, now])

  const nowTotals = useMemo(
    () => yearTotals(t.benefits, claimFor, thisYear, now, t.state.cardOpened, t.isSkipped),
    [t.benefits, claimFor, thisYear, now, t.state.cardOpened, t.isSkipped],
  )
  const totals = useMemo(
    () => yearTotals(t.benefits, claimFor, year, now, t.state.cardOpened, t.isSkipped),
    [t.benefits, claimFor, year, now, t.state.cardOpened, t.isSkipped],
  )

  const isSkippedRow = (r: Row) => t.isSkipped(r.benefit.id, r.period.key)
  const skippedRows = rows.filter(isSkippedRow)
  const openRows = rows.filter((r) => r.used < r.amount && !isSkippedRow(r))
  const doneRows = rows.filter((r) => r.used >= r.amount && !isSkippedRow(r))
  const openNow = openRows.reduce((sum, r) => sum + (r.amount - r.used), 0)
  const sortedOpen = [...openRows].sort((a, b) => a.left - b.left || b.amount - a.amount)

  /** How much of the year's logged total Amex has actually paid back. */
  const confirmed = useMemo(() => {
    let sum = 0
    for (const [, amount] of autoTotals) sum += amount
    return Math.min(sum, nowTotals.used)
  }, [autoTotals, nowTotals.used])

  const fee = t.state.annualFee
  const feePct = Math.min(100, (nowTotals.used / Math.max(1, fee)) * 100)
  const covered = nowTotals.used >= fee

  // A credit set aside for this period can't be spent anyway, so it doesn't need enrolling now.
  const unenrolled = rows.filter((r) => !r.benefit.enrolled && !t.isSkipped(r.benefit.id, r.period.key)).map((r) => r.benefit)

  const byDeadline = useMemo(() => {
    const groups: { end: Date; left: number; rows: Row[] }[] = []
    for (const r of sortedOpen) {
      const g = groups.find((x) => x.end.getTime() === r.period.end.getTime())
      if (g) g.rows.push(r)
      else groups.push({ end: r.period.end, left: r.left, rows: [r] })
    }
    return groups
  }, [sortedOpen])

  const byCategory = useMemo(() => {
    const map = new Map<Category, Row[]>()
    for (const r of rows) {
      const list = map.get(r.benefit.category) ?? []
      list.push(r)
      map.set(r.benefit.category, list)
    }
    return map
  }, [rows])

  const availableLabel = t.state.cardOpened && new Date(t.state.cardOpened + 'T00:00:00').getFullYear() === year
    ? `since ${new Date(t.state.cardOpened + 'T00:00:00')
        .toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}`
    : `in ${year}`

  const setUsedWithUndo = useCallback((b: LiveBenefit, periodKey: string, amount: number, prev: number, used: number) => {
    const added = used - prev
    const message = used <= 0
      ? `Cleared ${b.name}`
      : prev === 0 && used >= amount
        ? `Logged ${fmtMoney(amount)} for ${b.name}`
        : `Logged ${fmtMoney(added)} more for ${b.name}, ${fmtMoney(used)} of ${fmtMoney(amount)} now`
    act(message, () => t.setUsed(b.id, periodKey, used), `[data-card="${b.id}"]`)
  }, [act, t.setUsed])

  const firstOpen = sortedOpen[0]?.benefit.id
  const card = (r: Row, showDeadline = false) => {
    const key = r.benefit.id + '|' + r.period.key
    const b = r.benefit
    return (
      <BenefitCard
        key={b.id}
        benefit={b}
        period={r.period}
        amount={r.amount}
        used={r.used}
        daysLeft={r.left}
        showDeadline={showDeadline}
        emphasis={!showDeadline && b.id === firstOpen}
        auto={(autoTotals.get(key) ?? 0) > 0}
        awaiting={awaiting.has(key)}
        manualOnly={UNDETECTABLE[b.id]}
        onSetUsed={(used) => setUsedWithUndo(b, r.period.key, r.amount, r.used, used)}
        onSetEnrolled={(enrolled) => act(
          enrolled ? `Marked ${b.name} as enrolled` : `Marked ${b.name} as not enrolled`,
          () => t.setEnrolled(b.id, enrolled),
          `[data-card="${b.id}"]`,
        )}
        skipped={t.isSkipped(b.id, r.period.key)}
        onSetSkipped={(v) => act(
          v ? `Set aside ${b.name} for this period` : `${b.name} is back on your list`,
          () => t.setSkipped(b.id, r.period.key, v),
          `[data-card="${b.id}"]`,
        )}
      />
    )
  }

  const linked = Boolean(bridge.status?.linked)

  const groupHead = 'mx-1 mb-2.5 flex flex-wrap items-center justify-between gap-3'
  const groupTitle = 'm-0 text-body font-medium'

  return (
    <ThemeProvider appearance={appearance}>
      <main className="mx-auto max-w-[840px] px-4 pt-4 pb-24 min-[640px]:px-6 min-[640px]:pt-6 max-[600px]:pb-32">
        <header className="mb-5 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="m-0 text-title-lg font-medium tracking-[-0.01em]">Platinum Benefits</h1>
            <div className="text-body text-text-secondary">
              {now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
            </div>
          </div>
          <div className="flex items-center gap-1">
            {linked && (
              <Button variant="text" tone="neutral" onClick={bridge.sync} loading={bridge.busy}
                aria-label="Sync with Amex now">
                <RefreshCw />
                <span className="max-[600px]:hidden">{syncedAgo(bridge.status?.lastSyncedAt ?? null, now)}</span>
              </Button>
            )}
            <Button variant="text" tone="neutral" size="icon" onClick={toggle}
              aria-label={appearance === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}>
              {appearance === 'dark' ? <Sun /> : <Moon />}
            </Button>
          </div>
        </header>

        <Tabs value={tab} onValueChange={(v) => setTab(v as Tab)}>
          <NavList aria-label="Sections">
            <NavTrigger value="now" icon={<Clock className="size-6" />} label="Now"
              badge={<Count value={openRows.length} label={`${openRows.length} open`} />} />
            <NavTrigger value="year" icon={<CalendarDays className="size-6" />} label="Year" />
            <NavTrigger value="settings" icon={<SlidersHorizontal className="size-6" />} label="Settings"
              badge={<Count value={match.unclaimed.length} label={`${match.unclaimed.length} to review`} />} />
          </NavList>

          <TabsContent value="now">
            <div className="flex flex-col gap-8">
              <Surface variant="hero" as="section" aria-label="Summary">
                <div className="text-body font-medium">Left to use right now</div>
                <div className="num mt-1 mb-0.5 text-display font-medium tracking-[-0.02em]">{fmtMoney(openNow)}</div>
                <div className="text-body opacity-85">
                  {sortedOpen.length === 0
                    ? 'Every open credit is logged.'
                    : `${sortedOpen.length} ${sortedOpen.length === 1 ? 'credit is' : 'credits are'} open, and the first closes ${shortDate(sortedOpen[0].period.end)}.`}
                </div>

                <div className="mt-5 border-t border-on-primary-container/15 pt-4">
                  <div className="mb-2.5 flex items-baseline justify-between gap-3 text-body">
                    <span className="num">{fmtMoney(nowTotals.used)} of your {fmtMoney(fee)} fee logged</span>
                    <span className="num font-medium whitespace-nowrap">
                      {covered ? `Covered, ${fmtMoney(nowTotals.used - fee)} over` : `${fmtMoney(fee - nowTotals.used)} to go`}
                    </span>
                  </div>
                  <Meter value={nowTotals.used} max={fee} onHero
                    label={`${Math.round(feePct)} percent of the annual fee logged`} />
                  {nowTotals.used > 0 && (
                    <div className="mt-2 text-body-sm opacity-85">
                      {confirmed >= nowTotals.used
                        ? 'All of it is confirmed by a posted credit.'
                        : confirmed > 0
                          ? `${fmtMoney(confirmed)} is confirmed by a posted credit, and you logged the other ${fmtMoney(nowTotals.used - confirmed)}.`
                          : 'You logged all of it, and no posted credit confirms it yet.'}
                    </div>
                  )}
                </div>
              </Surface>

              {!t.state.cardOpened && (
                <Surface as="section" aria-labelledby="setup-title">
                  <h2 className="m-0 text-title-md font-medium" id="setup-title">When did you open the card?</h2>
                  <p className="m-0 mt-1 mb-4 text-body text-text-secondary">
                    Credits that closed before then were never yours, so they won&rsquo;t count as missed.
                    It saves when you press Enter or leave the field.
                  </p>
                  <DateField
                    id="first-run-opened"
                    label="Date you opened the card"
                    value={null}
                    today={now}
                    onCommit={(v) => {
                      if (v) act('Saved your card\u2019s opening date', () => t.setCardOpened(v), '#credits-title')
                    }}
                  />
                </Surface>
              )}

              {unenrolled.length > 0 && (
                <div id="enroll-banner" tabIndex={-1} className="rounded-lg outline-none">
                  <Banner
                    label="Enrollment"
                    title={`Enroll in ${unenrolled.length} ${unenrolled.length === 1 ? 'credit' : 'credits'} before you spend`}
                    body="Amex pays these only after you enroll in the Amex app. Mark each one here once you have."
                  >
                    {showEnroll || unenrolled.length <= 2 ? (
                      <>
                        <div role="list">
                          {unenrolled.map((b) => (
                            <div role="listitem" key={b.id}>
                              <BannerRow action={
                                <Button size="small" variant="outlined" tone="neutral" aria-label={`I\u2019ve enrolled in ${b.name}`}
                                  onClick={() => act(`Marked ${b.name} as enrolled`, () => t.setEnrolled(b.id, true),
                                    '#enroll-banner, #credits-title')}>
                                  I&rsquo;ve enrolled
                                </Button>
                              }>{b.name}</BannerRow>
                            </div>
                          ))}
                        </div>
                        {unenrolled.length > 2 && (
                          <Button variant="text" className="mt-2 -ml-3" aria-expanded
                            aria-controls="enroll-banner" onClick={() => setShowEnroll(false)}>
                            Hide the list
                          </Button>
                        )}
                      </>
                    ) : (
                      <Button variant="text" className="-ml-3" aria-expanded={false}
                        aria-controls="enroll-banner" onClick={() => setShowEnroll(true)}>
                        Show the {unenrolled.length} credits
                      </Button>
                    )}
                  </Banner>
                </div>
              )}

              <div>
                <SectionHeader
                  title={<span id="credits-title" tabIndex={-1} className="outline-none">Your credits</span>}
                  action={
                    <SegmentedButton value={grouping} onValueChange={(v) => setGrouping(v as Grouping)} aria-label="Group credits">
                      <SegmentedButtonItem value="deadline">By deadline</SegmentedButtonItem>
                      <SegmentedButtonItem value="category">By category</SegmentedButtonItem>
                    </SegmentedButton>
                  }
                />

                {grouping === 'deadline' ? (
                  <div className="flex flex-col gap-6">
                    {sortedOpen.length === 0 && (
                      <Surface className="px-8 py-8 text-center">
                        <h3 className="m-0 text-title-md font-medium">You&rsquo;re all caught up</h3>
                        <div className="mt-1 text-body text-text-secondary">
                          Nothing is sitting unused in the current periods. New credits open on the 1st.
                        </div>
                      </Surface>
                    )}
                    {byDeadline.map((g) => (
                      <section key={g.end.getTime()}>
                        <div className={groupHead}>
                          <h3 className={groupTitle}>Closes {shortDate(g.end)}</h3>
                          <span className="flex items-center gap-2">
                            <span className="num text-body-sm text-text-secondary">
                              {fmtMoney(g.rows.reduce((s, r) => s + r.amount - r.used, 0))} open
                            </span>
                            <Chip tone={deadlineTone(g.left)}>{daysPhrase(g.left)}</Chip>
                          </span>
                        </div>
                        <div className="flex flex-col gap-3">{g.rows.map((r) => card(r))}</div>
                      </section>
                    ))}
                    {doneRows.length > 0 && (
                      <section>
                        <div className={groupHead}><h3 className={groupTitle}>Used this period</h3></div>
                        <div className="flex flex-col gap-3">{doneRows.map((r) => card(r))}</div>
                      </section>
                    )}
                    {skippedRows.length > 0 && (
                      <section>
                        <div className={groupHead}><h3 className={groupTitle}>Not using this period</h3></div>
                        <div className="flex flex-col gap-3">{skippedRows.map((r) => card(r))}</div>
                      </section>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-col gap-6">
                    {CATEGORY_ORDER.filter((c) => byCategory.has(c)).map((category) => (
                      <section key={category}>
                        <div className={groupHead}>
                          <h3 className={groupTitle}>{category}</h3>
                          <span className="num text-body-sm text-text-secondary">
                            {fmtMoney((byCategory.get(category) ?? []).reduce((s, r) => s + annualValue(r.benefit), 0))} a year
                          </span>
                        </div>
                        <div className="flex flex-col gap-3">{(byCategory.get(category) ?? []).map((r) => card(r, true))}</div>
                      </section>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="year">
            <div className="flex flex-col gap-8">
              <div>
                <SectionHeader
                  title={`Your ${year}`}
                  action={
                    <Select value={String(year)} onValueChange={(v) => setYear(Number(v))}>
                      <SelectTrigger variant="tonal" aria-label="Year"><SelectValue /></SelectTrigger>
                      <SelectContent align="end">
                        {[thisYear - 1, thisYear, thisYear + 1].map((y) => (
                          <SelectItem key={y} value={String(y)}>{y}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  }
                />
                <StatTiles>
                  <StatTile label="Logged" value={fmtMoney(totals.used)} sub={`of ${fmtMoney(fee)} fee`} />
                  <StatTile label="Expired" value={fmtMoney(totals.forfeited)} sub="never used"
                    tone={totals.forfeited > 0 ? 'error' : 'default'} />
                  <StatTile label="Total value" value={fmtMoney(totals.available)} sub={`offered ${availableLabel}`} />
                </StatTiles>
              </div>

              <YearGrid
                benefits={t.benefits}
                year={year}
                now={now}
                claimFor={claimFor}
                setUsed={(benefitId, periodKey, used, label) => {
                  const b = t.benefits.find((x) => x.id === benefitId)
                  if (!b) return
                  act(used > 0 ? `Logged ${fmtMoney(used)} for ${b.name}, ${label}` : `Cleared ${b.name}, ${label}`,
                    () => t.setUsed(benefitId, periodKey, used))
                }}
                cardOpened={t.state.cardOpened}
                isSkipped={t.isSkipped}
              />
            </div>
          </TabsContent>

          <TabsContent value="settings">
            <div className="flex flex-col gap-8">
              <Settings
                state={t.state}
                benefits={t.benefits}
                oneOffs={t.oneOffs}
                year={thisYear}
                today={now}
                setAnnualFee={t.setAnnualFee}
                setCardOpened={t.setCardOpened}
                setOverride={t.setOverride}
                resetOverride={t.resetOverride}
                setOneOffYear={t.setOneOffYear}
                clearYear={(y) => act(`Cleared what you logged in ${y}`, () => t.clearYear(y))}
                importState={(s) => act('Restored your backup', () => t.importState(s))}
                onEdited={(message, before) => notify(message, undoWith(message, before))}
              />
              <section aria-labelledby="sec-connection">
                <SectionHeader title="Amex connection" id="sec-connection" />
                <Connection
                  status={bridge.status}
                  online={bridge.online}
                  error={bridge.error}
                  busy={bridge.busy}
                  txns={bridge.txns}
                  match={match}
                  benefits={t.benefits}
                  learned={bridge.learned}
                  onRefresh={bridge.refresh}
                  onSync={bridge.sync}
                  onUnlink={bridge.unlink}
                  onError={bridge.setError}
                  teach={bridge.teach}
                  forget={bridge.forget}
                />
              </section>
            </div>
          </TabsContent>
        </Tabs>

        <details className="group mt-10 rounded-lg bg-surface-low px-5 py-1 text-body text-text-secondary dark:bg-surface-mid">
          <summary className="flex cursor-pointer list-none justify-between py-3 font-medium text-text [&::-webkit-details-marker]:hidden">
            How this app decides a credit is used
            <span aria-hidden className="text-[18px] leading-5 group-open:hidden">+</span>
            <span aria-hidden className="hidden text-[18px] leading-5 group-open:inline">&minus;</span>
          </summary>
          <div className="space-y-3 pb-3 [&_p]:m-0">
            <p>
              A credit counts as used in one of two ways. When you log it yourself, that only records
              that you spent the money. When it says &ldquo;Credit posted,&rdquo; Plaid found the credit
              on your statement, which means Amex actually paid you back. If both exist, the larger
              amount wins, so treat anything without &ldquo;Credit posted&rdquo; as unconfirmed.
            </p>
            <p>
              Amounts come from public 2026 write-ups rather than from American Express, and some sources
              disagreed. Anything marked &ldquo;Verify&rdquo; in Settings is a best guess until you check
              your own statement. Enrollment is the one thing only you can confirm, so mark each credit
              once you&rsquo;ve enrolled in the Amex app.
            </p>
          </div>
        </details>
      </main>

      {/* Always mounted, so screen readers hear each new message instead of a region that
          appears and disappears. */}
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {snack ? `${snack.message}${snack.undo ? '. Undo is available, or press Control Z.' : ''}` : ''}
      </div>
      {snack && (
        <Snackbar
          key={snack.id}
          announce={false}
          message={snack.message}
          actionLabel={snack.undo ? 'Undo' : undefined}
          actionAriaLabel={`Undo: ${snack.message}`}
          actionKeyShortcuts="Control+Z Meta+Z"
          onAction={() => { const u = snack.undo; snackHeld.current = false; setSnack(null); u?.() }}
          onMouseEnter={() => { snackHeld.current = true; window.clearTimeout(snackTimer.current) }}
          onMouseLeave={() => { snackHeld.current = false; armSnack() }}
          onFocus={() => { snackHeld.current = true; window.clearTimeout(snackTimer.current) }}
          onBlur={() => { snackHeld.current = false; armSnack() }}
        />
      )}
    </ThemeProvider>
  )
}
