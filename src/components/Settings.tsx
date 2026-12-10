import { useRef, useState } from 'react'
import { AlertDialog, Button, Dialog, Flex, Select, Switch, TextField } from '@radix-ui/themes'
import { ChevronIcon } from './icons'
import { DateField } from './DateField'
import { CADENCE_LABEL, fmtMoney, type Cadence } from '../periods'
import { annualValue, type AppState, type LiveBenefit, type Override } from '../store'
import { BENEFITS, type OneOffBenefit } from '../benefits'

const CADENCES: Cadence[] = ['monthly', 'quarterly', 'semiannual', 'annual']

const PER: Record<Cadence, string> = {
  monthly: 'a month',
  quarterly: 'a quarter',
  semiannual: 'every six months',
  annual: 'a year',
}

interface Props {
  state: AppState
  benefits: LiveBenefit[]
  oneOffs: OneOffBenefit[]
  year: number
  today: Date
  setAnnualFee: (n: number) => void
  setCardOpened: (d: string | null) => void
  setOverride: (id: string, patch: Override) => void
  resetOverride: (id: string) => void
  setOneOffYear: (id: string, year: number | null) => void
  clearYear: (year: number) => void
  importState: (s: AppState) => void
  /** Show a snackbar whose Undo puts `before` back. */
  onEdited: (message: string, before: AppState) => void
}

function Section({ title, intro, children }: { title: string; intro?: React.ReactNode; children: React.ReactNode }) {
  const id = 'sec-' + title.toLowerCase().replace(/\W+/g, '-')
  return (
    <section aria-labelledby={id}>
      <div className="section-head"><h2 className="section-title" id={id}>{title}</h2></div>
      <div className="surface">
        {intro && <p className="muted" style={{ fontSize: 14, lineHeight: '20px', margin: 0 }}>{intro}</p>}
        {children}
      </div>
    </section>
  )
}

/** A number the user types, committed on blur or Enter. An empty or invalid entry keeps the old value. */
function parseAmount(draft: string): number | null {
  if (draft.trim() === '') return null
  const n = Number(draft)
  return Number.isFinite(n) && n >= 0 ? n : null
}

export function Settings({
  state, benefits, oneOffs, year, today,
  setAnnualFee, setCardOpened, setOverride, resetOverride, setOneOffYear, clearYear, importState, onEdited,
}: Props) {
  const fileRef = useRef<HTMLInputElement>(null)
  const opener = useRef<HTMLElement | null>(null)
  const [pending, setPending] = useState<AppState | null>(null)
  const [importError, setImportError] = useState<string | null>(null)
  const [confirmClear, setConfirmClear] = useState(false)
  const [feeDraft, setFeeDraft] = useState<string | null>(null)

  // One edit sheet at a time. Everything changed in it is undone together.
  const [editing, setEditing] = useState<string | null>(null)
  const [editingOneOff, setEditingOneOff] = useState<string | null>(null)
  const [amountDraft, setAmountDraft] = useState('')
  const [yearDraft, setYearDraft] = useState('')
  const sheetBefore = useRef<AppState | null>(null)
  const sheetDirty = useRef(false)

  const editingBenefit = benefits.find((b) => b.id === editing)
  const editingOneOffItem = oneOffs.find((o) => o.id === editingOneOff)

  function openBenefit(b: LiveBenefit, el: HTMLElement) {
    opener.current = el
    sheetBefore.current = state
    sheetDirty.current = false
    setAmountDraft(String(b.amount))
    setEditing(b.id)
  }

  function openOneOff(o: OneOffBenefit, el: HTMLElement) {
    opener.current = el
    sheetBefore.current = state
    sheetDirty.current = false
    setYearDraft(String(state.oneOffs[o.id]?.usedYear ?? ''))
    setEditingOneOff(o.id)
  }

  function commitAmount() {
    if (!editingBenefit) return
    const n = parseAmount(amountDraft)
    if (n === null) { setAmountDraft(String(editingBenefit.amount)); return }
    if (n !== editingBenefit.amount) {
      sheetDirty.current = true
      setOverride(editingBenefit.id, { amount: n })
    }
  }

  function commitYear() {
    if (!editingOneOffItem) return
    const current = state.oneOffs[editingOneOffItem.id]?.usedYear ?? null
    const n = yearDraft.trim() === '' ? null : Number(yearDraft)
    if (n !== null && (!Number.isInteger(n) || n < 1984 || n > year)) {
      setYearDraft(String(current ?? ''))
      return
    }
    if (n !== current) {
      sheetDirty.current = true
      setOneOffYear(editingOneOffItem.id, n)
    }
  }

  function closeSheet(name: string) {
    if (sheetDirty.current && sheetBefore.current) onEdited(`Updated ${name}`, sheetBefore.current)
    sheetDirty.current = false
    setEditing(null)
    setEditingOneOff(null)
  }

  const returnFocus = (e: Event) => {
    e.preventDefault()
    opener.current?.focus()
  }

  function commitFee() {
    if (feeDraft === null) return
    const n = parseAmount(feeDraft)
    setFeeDraft(null)
    if (n === null || n === state.annualFee) return
    const before = state
    setAnnualFee(n)
    onEdited(`Set the annual fee to ${fmtMoney(n)}`, before)
  }

  function exportJson() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `platinum-tracker-${new Date().toISOString().slice(0, 10)}.json`
    document.body.appendChild(a)
    a.click()
    a.remove()
    // Revoking synchronously cancels the download in Firefox and some Safari versions.
    setTimeout(() => URL.revokeObjectURL(url), 0)
  }

  function readFile(file: File) {
    file.text().then((text) => {
      try {
        const parsed = JSON.parse(text) as AppState
        if (typeof parsed !== 'object' || parsed === null || !('claims' in parsed)) {
          throw new Error('not a tracker file')
        }
        setImportError(null)
        setPending({
          version: 1,
          annualFee: typeof parsed.annualFee === 'number' ? parsed.annualFee : state.annualFee,
          cardOpened: typeof parsed.cardOpened === 'string' ? parsed.cardOpened : state.cardOpened,
          claims: parsed.claims ?? {},
          overrides: parsed.overrides ?? {},
          oneOffs: parsed.oneOffs ?? {},
          enrolled: parsed.enrolled ?? state.enrolled,
          skipped: parsed.skipped ?? {},
        })
      } catch {
        setImportError('That file isn’t a backup from this app. Look for a platinum-tracker file ending in .json.')
      }
    })
  }

  return (
    <div className="stack-lg">
      <Section
        title="Your card"
        intro="Your opening date decides which periods were ever yours, so credits that closed before it aren't counted against you. The fee is what your credits are measured against."
      >
        <Flex gap="4" wrap="wrap" mt="4">
          <div>
            <label className="field-label" htmlFor="card-opened">Card opened</label>
            <DateField
              id="card-opened"
              value={state.cardOpened}
              today={today}
              onCommit={(v) => {
                const before = state
                setCardOpened(v)
                onEdited(v ? 'Updated your card’s opening date' : 'Cleared your card’s opening date', before)
              }}
            />
          </div>
          <div>
            <label className="field-label" htmlFor="annual-fee">Annual fee</label>
            <TextField.Root
              id="annual-fee"
              type="number"
              inputMode="decimal"
              size="3"
              min="0"
              step="1"
              style={{ width: 150 }}
              value={feeDraft ?? String(state.annualFee)}
              onChange={(e) => setFeeDraft(e.target.value)}
              onBlur={commitFee}
              onKeyDown={(e) => { if (e.key === 'Enter') commitFee() }}
            >
              <TextField.Slot>$</TextField.Slot>
            </TextField.Root>
          </div>
        </Flex>
      </Section>

      <Section
        title="Benefits and amounts"
        intro="Amounts come from public 2026 write-ups, and a few disagreed. Your statement is the authority, so tap a credit to correct its amount or turn it off."
      >
        <div className="rows">
          {benefits.map((b) => (
            <button type="button" className="row" key={b.id} onClick={(e) => openBenefit(b, e.currentTarget)}
              aria-label={`Edit ${b.name}`}>
              <div className="row-main" style={{ opacity: b.enabled ? 1 : .6 }}>
                <div className="row-title">{b.name}</div>
                <div className="row-sub chips-inline">
                  <span>{fmtMoney(b.amount)} {PER[b.cadence]}</span>
                  {!b.enabled && <span className="chip">Off</span>}
                  {b.confidence === 'check' && b.enabled && <span className="chip warning">Verify</span>}
                  {b.edited && <span className="chip primary">Edited</span>}
                </div>
              </div>
              <span className="chev"><ChevronIcon size={20} /></span>
            </button>
          ))}
        </div>
      </Section>

      <Section
        title="Multi-year credits"
        intro="These don't reset every year, so they stay out of the fee math. Tap one to record the year you last claimed it."
      >
        <div className="rows">
          {oneOffs.map((o) => {
            const usedYear = state.oneOffs[o.id]?.usedYear ?? null
            const nextYear = usedYear === null ? null : usedYear + o.everyYears
            const eligible = nextYear === null || nextYear <= year
            return (
              <button type="button" className="row" key={o.id} onClick={(e) => openOneOff(o, e.currentTarget)}
                aria-label={`Edit ${o.name}`}>
                <div className="row-main">
                  <div className="row-title">{o.name}</div>
                  <div className="row-sub chips-inline">
                    <span>
                      {fmtMoney(o.amount)} every {o.everyYears} years
                      {usedYear === null ? ', never claimed' : `, claimed ${usedYear}`}
                    </span>
                    {eligible
                      ? <span className="chip success">Available now</span>
                      : <span className="chip">Next in {nextYear}</span>}
                  </div>
                </div>
                <span className="chev"><ChevronIcon size={20} /></span>
              </button>
            )
          })}
        </div>
      </Section>

      <Section
        title="Your data"
        intro="Everything is stored in this browser and never leaves your machine. Clearing site data erases it, so export a backup if you want to keep your history."
      >
        <Flex gap="2" wrap="wrap" mt="4">
          <Button variant="soft" onClick={exportJson}>Export a backup</Button>
          <Button variant="soft" onClick={() => fileRef.current?.click()}>Restore a backup</Button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            style={{ display: 'none' }}
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) readFile(f)
              e.target.value = ''
            }}
          />
          <Button variant="ghost" color="red" className="flush" onClick={() => setConfirmClear(true)}>
            Clear what I logged in {year}
          </Button>
        </Flex>
        {importError && <p className="field-error" role="alert">{importError}</p>}
      </Section>

      <Dialog.Root open={editingBenefit !== undefined}
        onOpenChange={(o) => { if (!o && editingBenefit) { commitAmount(); closeSheet(editingBenefit.name) } }}>
        {editingBenefit && (
          <Dialog.Content className="sheet" maxWidth="440px" aria-describedby={undefined} onCloseAutoFocus={returnFocus}>
            <Dialog.Title className="sheet-title">{editingBenefit.name}</Dialog.Title>
            <p className="sheet-sub">
              {fmtMoney(annualValue(editingBenefit))} a year.{' '}
              {editingBenefit.confidence === 'check'
                ? 'Sources disagreed on this amount, so check it against your statement.'
                : 'You can undo any change after you close this.'}
            </p>
            <label className="row tonal" style={{ cursor: 'pointer', flexWrap: 'nowrap' }}>
              <div className="row-main">
                <div className="row-title">Track this credit</div>
                <div className="row-sub">Turned off, it&rsquo;s hidden everywhere and left out of the totals.</div>
              </div>
              <Switch
                checked={editingBenefit.enabled}
                onCheckedChange={(checked) => {
                  sheetDirty.current = true
                  setOverride(editingBenefit.id, { enabled: checked })
                }}
              />
            </label>
            <Flex gap="3" mt="4" wrap="wrap">
              <div style={{ flex: '1 1 140px' }}>
                <label className="field-label" htmlFor="edit-amount">Amount</label>
                <TextField.Root
                  id="edit-amount"
                  type="number"
                  inputMode="decimal"
                  size="3"
                  min="0"
                  step="0.01"
                  value={amountDraft}
                  onChange={(e) => setAmountDraft(e.target.value)}
                  onBlur={commitAmount}
                  onKeyDown={(e) => { if (e.key === 'Enter') commitAmount() }}
                >
                  <TextField.Slot>$</TextField.Slot>
                </TextField.Root>
              </div>
              <div style={{ flex: '1 1 140px' }}>
                <label className="field-label" htmlFor="edit-cadence">Resets</label>
                <Select.Root
                  value={editingBenefit.cadence}
                  onValueChange={(v) => {
                    sheetDirty.current = true
                    setOverride(editingBenefit.id, { cadence: v as Cadence })
                  }}
                >
                  <Select.Trigger id="edit-cadence" style={{ width: '100%', height: 40 }} />
                  <Select.Content>
                    {CADENCES.map((c) => (
                      <Select.Item key={c} value={c}>{CADENCE_LABEL[c]}</Select.Item>
                    ))}
                  </Select.Content>
                </Select.Root>
              </div>
            </Flex>
            <div className="sheet-actions">
              {(editingBenefit.edited || state.overrides[editingBenefit.id]) && (
                <Button variant="ghost" size="3" className="flush" style={{ marginRight: 'auto' }}
                  onClick={() => {
                    sheetDirty.current = true
                    resetOverride(editingBenefit.id)
                    const shipped = BENEFITS.find((x) => x.id === editingBenefit.id)
                    if (shipped) setAmountDraft(String(shipped.amount))
                  }}>
                  Reset to default
                </Button>
              )}
              <Dialog.Close><Button size="3">Done</Button></Dialog.Close>
            </div>
          </Dialog.Content>
        )}
      </Dialog.Root>

      <Dialog.Root open={editingOneOffItem !== undefined}
        onOpenChange={(o) => { if (!o && editingOneOffItem) { commitYear(); closeSheet(editingOneOffItem.name) } }}>
        {editingOneOffItem && (
          <Dialog.Content className="sheet" maxWidth="440px" aria-describedby={undefined} onCloseAutoFocus={returnFocus}>
            <Dialog.Title className="sheet-title">{editingOneOffItem.name}</Dialog.Title>
            <p className="sheet-sub">
              {fmtMoney(editingOneOffItem.amount)} every {editingOneOffItem.everyYears} years. Enter the
              year you last claimed it, or leave it blank if you never have.
            </p>
            <label className="field-label" htmlFor="oneoff-year">Year last claimed</label>
            <TextField.Root
              id="oneoff-year"
              type="number"
              inputMode="numeric"
              size="3"
              min="1984"
              max={year}
              step="1"
              placeholder="Never"
              value={yearDraft}
              onChange={(e) => setYearDraft(e.target.value)}
              onBlur={commitYear}
              onKeyDown={(e) => { if (e.key === 'Enter') commitYear() }}
            />
            <div className="sheet-actions">
              {yearDraft !== '' && (
                <Button variant="ghost" size="3" className="flush" style={{ marginRight: 'auto' }}
                  onClick={() => setYearDraft('')}>
                  Never claimed
                </Button>
              )}
              <Dialog.Close><Button size="3">Done</Button></Dialog.Close>
            </div>
          </Dialog.Content>
        )}
      </Dialog.Root>

      <AlertDialog.Root open={pending !== null} onOpenChange={(o) => { if (!o) setPending(null) }}>
        <AlertDialog.Content className="sheet" maxWidth="420px">
          <AlertDialog.Title className="sheet-title">Restore this backup?</AlertDialog.Title>
          <AlertDialog.Description className="sheet-sub">
            It replaces everything in the app now, including your {Object.keys(state.claims).length} logged
            benefits, amounts and settings, with the {Object.keys(pending?.claims ?? {}).length} from the file.
            You can undo this right after.
          </AlertDialog.Description>
          <div className="sheet-actions">
            <AlertDialog.Cancel><Button variant="ghost" size="3" className="flush">Cancel</Button></AlertDialog.Cancel>
            <AlertDialog.Action>
              <Button size="3" onClick={() => { if (pending) importState(pending); setPending(null) }}>Restore</Button>
            </AlertDialog.Action>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Root>

      <AlertDialog.Root open={confirmClear} onOpenChange={setConfirmClear}>
        <AlertDialog.Content className="sheet" maxWidth="420px">
          <AlertDialog.Title className="sheet-title">Clear what you logged in {year}?</AlertDialog.Title>
          <AlertDialog.Description className="sheet-sub">
            Credits Plaid found on your statement stay, and so do your amounts and settings. You can
            undo this right after.
          </AlertDialog.Description>
          <div className="sheet-actions">
            <AlertDialog.Cancel><Button variant="ghost" size="3" className="flush">Cancel</Button></AlertDialog.Cancel>
            <AlertDialog.Action>
              <Button size="3" color="red" onClick={() => clearYear(year)}>Clear {year}</Button>
            </AlertDialog.Action>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Root>
    </div>
  )
}
