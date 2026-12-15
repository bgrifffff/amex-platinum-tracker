import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { ArrowLeft, ChevronDown, RefreshCw, Settings as SettingsIcon, Sparkles } from 'lucide-react'
import {
  Banner, BannerRow, Button, Chip, List, SectionHeader,
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Snackbar, StatTile,
  StatTiles, Surface, ThemeProvider,
} from '@/design-system'
import { motionDuration } from './design-system/lib/utils'
import { DateField } from './components/DateField'
import { Onboarding } from './components/Onboarding'
import { SummaryHero } from './components/SummaryHero'
import { StippleBackground } from './components/StippleBackground'
import { CADENCE_NOUN, CreditRow, daysPhrase, deadlineTone } from './components/BenefitCard'
import { YearGrid } from './components/YearGrid'
import { Settings } from './components/Settings'
import { Connection, CreditsToSort } from './components/Connection'
import { CATEGORY_ORDER, type Category } from './benefits'
import { daysLeft, fmtMoney, periodFor, shortDate } from './periods'
import {
  amountForPeriod, annualValue, useTracker, yearTotals, type AppState, type Claim, type LiveBenefit,
} from './store'
import { useBridge } from './plaid'
import { UNDETECTABLE, awaitingCredit, creditTotals, matchTransactions } from './matching'

type Tab = 'now' | 'year' | 'settings'
type Grouping = 'deadline' | 'category'

/**
 * What the sort control shows. "Sort by" lives in its accessible name instead: the heading
 * beside it already says what is being sorted, and spelling it out on screen made a pill
 * wide enough to compete with that heading.
 */
const GROUPING_LABEL: Record<Grouping, string> = {
  deadline: 'By deadline',
  category: 'By category',
}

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

  return { appearance, setAppearance }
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

function syncedAgo(iso: string | null, now: Date): string {
  if (!iso) return 'Not synced yet'
  const mins = Math.round((now.getTime() - new Date(iso).getTime()) / 60000)
  if (mins < 1) return 'Synced just now'
  if (mins < 60) return `Synced ${mins} ${mins === 1 ? 'minute' : 'minutes'} ago`
  const hours = Math.round(mins / 60)
  if (hours < 24) return `Synced ${hours} ${hours === 1 ? 'hour' : 'hours'} ago`
  return `Synced ${shortDate(new Date(iso))}`
}

export default function App() {
  const t = useTracker()
  const { appearance, setAppearance } = useAppearance()
  const [tab, setTabState] = useState<Tab>('now')
  const lastView = useRef<'now' | 'year'>('now')
  const setTab = (next: Tab) => {
    if (next !== 'settings') lastView.current = next
    setTabState(next)
    window.scrollTo({ top: 0 })
  }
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
    () => matchTransactions(bridge.txns, t.benefits, bridge.learned, bridge.dismissed),
    [bridge.txns, t.benefits, bridge.learned, bridge.dismissed],
  )
  /**
   * The sync's triage queue: credits Amex posted that the matcher couldn't place, waiting on
   * her. It opens Settings while it holds work and is not there otherwise. `openedWithWork`
   * is frozen when the page opens, so sorting the last one resolves the section in place
   * rather than pulling it out from under the tap that finished it.
   */
  const toSort = match.unclaimed.length > 0
  const [openedWithWork, setOpenedWithWork] = useState(toSort)
  const latestToSort = useRef(toSort)
  useEffect(() => { latestToSort.current = toSort }, [toSort])
  useEffect(() => { if (tab === 'settings') setOpenedWithWork(latestToSort.current) }, [tab])

  /**
   * Clearing the queue without leaving the page answers itself where the list stood, waits
   * long enough to be read, and then retires. Saying nothing at all would pull the section
   * out from under the tap that finished it; leaving it up would keep a heading for work
   * that no longer exists.
   */
  const resolved = openedWithWork && !toSort
  const [retiring, setRetiring] = useState(false)
  const [retired, setRetired] = useState(false)
  useEffect(() => {
    if (!resolved) { setRetiring(false); setRetired(false); return }
    const id = setTimeout(() => setRetiring(true), 3500)
    return () => clearTimeout(id)
  }, [resolved])
  useEffect(() => {
    if (!retiring) return
    const id = setTimeout(() => setRetired(true), motionDuration('--ds-motion-duration-emphasis', 500))
    return () => clearTimeout(id)
  }, [retiring])

  const sortSection = (openedWithWork || toSort) && !retired && (
    <div className={retiring ? 'retiring' : undefined}>
      <section aria-labelledby="sec-sort">
        <SectionHeader title="Credits to sort" id="sec-sort" />
        {toSort ? (
          <CreditsToSort match={match} benefits={t.benefits} teach={bridge.teach} dismiss={bridge.dismiss} />
        ) : (
          /* Polite, not assertive: she is looking at the row she just cleared, and a live
             region that interrupts to say the obvious is worse than silence. */
          <Surface variant="tonal" compact>
            <p className="m-0 text-body" role="status">Nothing left to sort.</p>
          </Surface>
        )}
      </section>
    </div>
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

  // The day after the earliest current period ends is when the next credit becomes available.
  const nextOpens = rows.reduce<Date | null>((min, r) => {
    const d = new Date(r.period.end.getFullYear(), r.period.end.getMonth(), r.period.end.getDate() + 1)
    return !min || d < min ? d : min
  }, null) ?? now
  const isSkippedRow = (r: Row) => t.isSkipped(r.benefit.id, r.period.key)
  const skippedRows = rows.filter(isSkippedRow)
  const openRows = rows.filter((r) => r.used < r.amount && !isSkippedRow(r))
  const doneRows = rows.filter((r) => r.used >= r.amount && !isSkippedRow(r))
  const sortedOpen = [...openRows].sort((a, b) => a.left - b.left || b.amount - a.amount)

  const fee = t.state.annualFee

  // A credit set aside for this period can't be spent anyway, so it doesn't need enrolling now.
  // A credit Amex has posted proves you're enrolled, even if you never marked it.
  const postedIds = new Set(match.credits.map((c) => c.benefitId))
  const unenrolled = rows
    .filter((r) => !r.benefit.enrolled && !postedIds.has(r.benefit.id) && !t.isSkipped(r.benefit.id, r.period.key))
    .map((r) => r.benefit)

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

  const card = (r: Row, showDeadline = false) => {
    const key = r.benefit.id + '|' + r.period.key
    const b = r.benefit
    return (
      <CreditRow
        key={b.id}
        benefit={postedIds.has(b.id) && !b.enrolled ? { ...b, enrolled: true } : b}
        period={r.period}
        amount={r.amount}
        used={r.used}
        daysLeft={r.left}
        showDeadline={showDeadline}
        now={now}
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
          v ? `Skipped ${b.name} for this ${CADENCE_NOUN[b.cadence] ?? 'period'}` : `Stopped skipping ${b.name}`,
          () => t.setSkipped(b.id, r.period.key, v),
          `[data-card="${b.id}"]`,
        )}
      />
    )
  }

  const linked = Boolean(bridge.status?.linked)

  const groupHead = 'mx-1 mb-2.5 flex flex-wrap items-center justify-between gap-3'
  const groupTitle = 'm-0 text-body font-medium'

  // First run comes before everything else on the page, including the header and the gear:
  // there is nothing to go back to yet, and a figure in a hero built from defaults nobody
  // has confirmed is exactly what setup exists to stop showing.
  if (!t.state.onboarded) {
    return (
      <ThemeProvider appearance={appearance}>
        <StippleBackground />
        <Onboarding
          benefits={t.benefits}
          annualFee={t.state.annualFee}
          cardOpened={t.state.cardOpened}
          today={now}
          linked={Boolean(bridge.status?.linked)}
          error={bridge.error}
          setAnnualFee={t.setAnnualFee}
          setCardOpened={t.setCardOpened}
          setEnabled={(id, enabled) => t.setOverride(id, { enabled })}
          onRefresh={bridge.refresh}
          onError={bridge.setError}
          onDone={() => t.setOnboarded(true)}
        />
      </ThemeProvider>
    )
  }

  return (
    <ThemeProvider appearance={appearance}>
      <StippleBackground />
      {/* Gutters follow DESIGN.md: 16px on phones, 24px from 640px up. */}
      <main className="glass-panel mx-auto mt-16 mb-10 w-[calc(100%-32px)] max-w-[840px] px-4 pt-5 pb-24 min-[640px]:mt-20 min-[640px]:mb-12 min-[640px]:w-[calc(100%-48px)] min-[640px]:px-7 min-[640px]:pt-7">
        {/* One height for every view. The Now header carries a title and the date, a sub-page
            carries a back arrow and a title, and left to themselves they differ by 8px, so
            everything below them shifted on the way in and back again on the way out. */}
        <header className="mb-5 flex min-h-12 items-center justify-between gap-3">
          {tab === 'now' ? (
            <div className="min-w-0">
              <h1 className="m-0 text-title-lg font-medium tracking-[-0.01em]">Platinum Benefits</h1>
              <div className="text-body text-text-secondary">
                {now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
              </div>
            </div>
          ) : (
            // A sub-page swaps the app name for its own title, so there's one top-level heading.
            <div className="-ml-3 flex min-w-0 items-center gap-1">
              <Button variant="text" tone="neutral" size="icon"
                onClick={() => setTab(tab === 'settings' ? lastView.current : 'now')}
                aria-label={tab === 'settings' && lastView.current === 'year' ? 'Back to the full year' : 'Back to your credits'}>
                <ArrowLeft />
              </Button>
              <h1 className="m-0 text-title-lg font-medium tracking-[-0.01em]">{tab === 'settings' ? 'Settings' : 'Full year'}</h1>
            </div>
          )}
          <div className="flex items-center gap-1">
            {linked && (
              <Button variant="text" tone="neutral" onClick={bridge.sync} loading={bridge.busy}
                aria-label="Sync with Amex now">
                <RefreshCw />
                <span className="max-[600px]:hidden">{syncedAgo(bridge.status?.lastSyncedAt ?? null, now)}</span>
              </Button>
            )}
            {/* The full-year view is hidden until it's redesigned. Its code below still works:
                bring back a button that calls setTab('year') to show it again. */}
            {/* Not on the page it leads to: the back arrow already leaves, the title already
                says where she is, and a control that cannot act is still read as one. The
                sync button taking its place for that visit is the cheaper trade. */}
            {tab !== 'settings' && (
              <Button variant="text" tone="neutral" size="icon"
                className="gem-button group relative rounded-full"
                onClick={() => setTab('settings')}
                aria-label={match.unclaimed.length > 0
                  ? `Settings, ${match.unclaimed.length} ${match.unclaimed.length === 1 ? 'credit' : 'credits'} to sort`
                  : 'Settings'}>
                <SettingsIcon className="transition-transform duration-emphasis ease-spring group-hover:rotate-90" />
              </Button>
            )}
          </div>
        </header>

          {tab === 'now' && (
            <div className="flex flex-col gap-8">
              <SummaryHero
                openCount={sortedOpen.length}
                used={nowTotals.used}
                fee={fee}
              />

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
                    label="Before you spend"
                    title={`Enroll in ${unenrolled.length} ${unenrolled.length === 1 ? 'credit' : 'credits'} in the Amex app`}
                    body="Amex won’t pay a credit until you enroll. Mark each one as enrolled once you have."
                  >
                    {showEnroll || unenrolled.length <= 2 ? (
                      <>
                        <div role="list">
                          {unenrolled.map((b) => (
                            <div role="listitem" key={b.id}>
                              <BannerRow action={
                                <Button size="small" variant="outlined" aria-label={`I\u2019ve enrolled in ${b.name}`}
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
                            Hide list
                          </Button>
                        )}
                      </>
                    ) : (
                      <Button variant="text" className="-ml-3" aria-expanded={false}
                        aria-controls="enroll-banner" onClick={() => setShowEnroll(true)}>
                        Show all {unenrolled.length}
                      </Button>
                    )}
                  </Banner>
                </div>
              )}

              {match.unclaimed.length > 0 && (
                <Surface variant="tonal" compact className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-body">
                    {match.unclaimed.length} {match.unclaimed.length === 1 ? 'credit needs' : 'credits need'} sorting.
                  </span>
                  <Button variant="outlined" size="small" onClick={() => {
                    setTab('settings')
                  }}>Sort credits</Button>
                </Surface>
              )}

              <div>
                <SectionHeader
                  title={<span id="credits-title" tabIndex={-1} className="outline-none">Your credits</span>}
                  action={
                    <Select value={grouping} onValueChange={(v) => setGrouping(v as Grouping)}>
                      <SelectTrigger variant="quiet" className="w-auto" aria-label="Sort order">
                        {GROUPING_LABEL[grouping]}
                      </SelectTrigger>
                      <SelectContent align="end">
                        <SelectItem value="deadline">By deadline</SelectItem>
                        <SelectItem value="category">By category</SelectItem>
                      </SelectContent>
                    </Select>
                  }
                />

                {grouping === 'deadline' ? (
                  <div className="flex flex-col gap-6">
                    {sortedOpen.length === 0 && (
                      <Surface className="px-8 py-8 text-center">
                        <h3 className="m-0 text-title-md font-medium">You&rsquo;re all caught up</h3>
                        <div className="mt-1 text-body text-text-secondary">
                          Every credit is used or skipped. The next one opens {shortDate(nextOpens)}.
                        </div>
                      </Surface>
                    )}
                    {byDeadline.map((g) => (
                      <section key={g.end.getTime()}>
                        <div className={groupHead}>
                          <h3 className={groupTitle}>Closes {shortDate(g.end)}</h3>
                          <Chip tone={deadlineTone(g.left)}>{daysPhrase(g.left)}</Chip>
                        </div>
                        <List tiles>{g.rows.map((r) => card(r))}</List>
                      </section>
                    ))}
                    {doneRows.length > 0 && (
                      <section>
                        <div className={groupHead}><h3 className={groupTitle}>Used this period</h3></div>
                        <List tiles>{doneRows.map((r) => card(r))}</List>
                      </section>
                    )}
                    {skippedRows.length > 0 && (
                      <section>
                        <div className={groupHead}><h3 className={groupTitle}>Skipped</h3></div>
                        <List tiles>{skippedRows.map((r) => card(r))}</List>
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
                        <List tiles>{(byCategory.get(category) ?? []).map((r) => card(r, true))}</List>
                      </section>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'year' && (
            <div className="flex flex-col gap-8">
              <div>
                <SectionHeader
                  title="Totals"
                  action={
                    <Select value={String(year)} onValueChange={(v) => setYear(Number(v))}>
                      <SelectTrigger className="w-auto" aria-label="Show year"><SelectValue /></SelectTrigger>
                      <SelectContent align="end">
                        {[thisYear - 1, thisYear, thisYear + 1].map((y) => (
                          <SelectItem key={y} value={String(y)}>{y}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  }
                />
                <StatTiles>
                  <StatTile label="Used" value={fmtMoney(totals.used)} sub={`of ${fmtMoney(fee)} fee`} />
                  <StatTile label="Missed" value={fmtMoney(totals.forfeited)} sub="never used"
                    tone={totals.forfeited > 0 ? 'error' : 'default'} />
                  <StatTile label="Available" value={fmtMoney(totals.available)} sub={`offered ${availableLabel}`} />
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
          )}

          {tab === 'settings' && (
            <div className="flex flex-col gap-8">
              {/* Work first, settings second: while the sync has left credits to sort, this
                  opens the page. Once they are sorted, what's left is the refunds it set
                  aside, which are a record rather than a task, so the section moves below
                  the settings instead of standing between her and them. */}
              {sortSection}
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
                appearance={appearance}
                setAppearance={setAppearance}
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
                  forget={bridge.forget}
                  teach={bridge.teach}
                  undismiss={bridge.undismiss}
                  dismissed={bridge.dismissed}
                />
              </section>
              <details className="glass-tile group text-body text-text-secondary">
                <summary className="flex cursor-pointer list-none items-center gap-3 rounded-lg text-text outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
                  <span aria-hidden className="gem-icon"><Sparkles /></span>
                  <span className="flex-1 font-medium">How this app decides a credit is used</span>
                  <ChevronDown aria-hidden className="size-5 shrink-0 text-text-secondary transition-transform duration-long group-open:rotate-180" />
                </summary>
                <div className="mt-3 flex flex-col gap-3 pl-[52px] [&_p]:m-0">
                  <p>
                    A credit counts as used in one of two ways. When you log it yourself, that only records
                    that you spent the money. When it says &ldquo;Credit posted,&rdquo; Plaid found the credit
                    on your statement, which means Amex actually paid you back. If both exist, the larger
                    amount wins, so treat anything without &ldquo;Credit posted&rdquo; as unconfirmed.
                  </p>
                  <p>
                    Amounts come from public 2026 write-ups rather than from American Express, and some sources
                    disagreed, so check any amount that looks wrong against your own statement and correct it
                    in Settings. Enrollment is the one thing only you can confirm, so mark each credit
                    once you&rsquo;ve enrolled in the Amex app.
                  </p>
                </div>
              </details>
            </div>
          )}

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
