import { useRef, useState } from 'react'
import { AlertDialog, Button, Dialog, Flex, Select, Switch, TextField } from '@radix-ui/themes'
import { ChevronIcon } from './icons'
import { CADENCE_LABEL, fmtMoney, type Cadence } from '../periods'
import { annualValue, type AppState, type LiveBenefit, type Override } from '../store'
import type { OneOffBenefit } from '../benefits'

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
  setAnnualFee: (n: number) => void
  setCardOpened: (d: string | null) => void
  setOverride: (id: string, patch: Override) => void
  resetOverride: (id: string) => void
  setOneOffYear: (id: string, year: number | null) => void
  clearYear: (year: number) => void
  importState: (s: AppState) => void
}

function Section({ title, intro, children }: { title: string; intro?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section>
      <div className="section-head"><h2 className="section-title">{title}</h2></div>
      <div className="surface">
        {intro && <p className="muted" style={{ fontSize: 14, lineHeight: '20px', margin: 0 }}>{intro}</p>}
        {children}
      </div>
    </section>
  )
}

export function Settings({
  state, benefits, oneOffs, year,
  setAnnualFee, setCardOpened, setOverride, resetOverride, setOneOffYear, clearYear, importState,
}: Props) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [pending, setPending] = useState<AppState | null>(null)
  const [importError, setImportError] = useState<string | null>(null)
  const [confirmClear, setConfirmClear] = useState(false)
  const [editing, setEditing] = useState<string | null>(null)
  const [editingOneOff, setEditingOneOff] = useState<string | null>(null)
  const editingBenefit = benefits.find((b) => b.id === editing)
  const editingOneOffItem = oneOffs.find((o) => o.id === editingOneOff)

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
            <TextField.Root
              id="card-opened"
              type="date"
              size="3"
              max={new Date().toISOString().slice(0, 10)}
              style={{ width: 190 }}
              value={state.cardOpened ?? ''}
              onChange={(e) => setCardOpened(e.target.value || null)}
            />
          </div>
          <div>
            <label className="field-label" htmlFor="annual-fee">Annual fee</label>
            <TextField.Root
              id="annual-fee"
              type="number"
              size="3"
              min="0"
              step="1"
              style={{ width: 150 }}
              value={state.annualFee}
              onChange={(e) => setAnnualFee(Math.max(0, Number(e.target.value) || 0))}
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
            <button type="button" className="row" key={b.id} onClick={() => setEditing(b.id)}
              aria-label={`Edit ${b.name}`}>
              <div className="row-main" style={{ opacity: b.enabled ? 1 : .6 }}>
                <div className="row-title">{b.name}</div>
                <div className="row-sub" style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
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
        intro="These don't reset every year, so they stay out of the fee math. Enter the year you last claimed each one."
      >
        <div className="rows">
          {oneOffs.map((o) => {
            const usedYear = state.oneOffs[o.id]?.usedYear ?? null
            const nextYear = usedYear === null ? null : usedYear + o.everyYears
            const eligible = nextYear === null || nextYear <= year
            return (
              <button type="button" className="row" key={o.id} onClick={() => setEditingOneOff(o.id)}
                aria-label={`Edit ${o.name}`}>
                <div className="row-main">
                  <div className="row-title">{o.name}</div>
                  <div className="row-sub" style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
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
          <Button variant="ghost" color="red" onClick={() => setConfirmClear(true)}>
            Clear what I logged in {year}
          </Button>
        </Flex>
        {importError && <p style={{ color: 'var(--md-error)', fontSize: 14, margin: '12px 0 0' }}>{importError}</p>}
      </Section>


      <Dialog.Root open={editingBenefit !== undefined} onOpenChange={(o) => { if (!o) setEditing(null) }}>
        {editingBenefit && (
          <Dialog.Content className="sheet" maxWidth="440px" aria-describedby={undefined}>
            <Dialog.Title className="sheet-title">{editingBenefit.name}</Dialog.Title>
            <p className="sheet-sub">
              {fmtMoney(annualValue(editingBenefit))} a year.{' '}
              {editingBenefit.confidence === 'check'
                ? 'Sources disagreed on this amount, so check it against your statement.'
                : 'Changes apply right away.'}
            </p>
            <label className="row" style={{ cursor: 'pointer', flexWrap: 'nowrap', borderRadius: 16 }}>
              <div className="row-main">
                <div className="row-title">Track this credit</div>
                <div className="row-sub">Turned off, it&rsquo;s hidden everywhere and left out of the totals.</div>
              </div>
              <Switch
                checked={editingBenefit.enabled}
                onCheckedChange={(checked) => setOverride(editingBenefit.id, { enabled: checked })}
              />
            </label>
            <Flex gap="3" mt="4" wrap="wrap">
              <div style={{ flex: '1 1 140px' }}>
                <label className="field-label" htmlFor="edit-amount">Amount</label>
                <TextField.Root
                  id="edit-amount"
                  type="number"
                  size="3"
                  min="0"
                  step="0.01"
                  value={editingBenefit.amount}
                  onChange={(e) => setOverride(editingBenefit.id, { amount: Math.max(0, Number(e.target.value) || 0) })}
                >
                  <TextField.Slot>$</TextField.Slot>
                </TextField.Root>
              </div>
              <div style={{ flex: '1 1 140px' }}>
                <label className="field-label" htmlFor="edit-cadence">Resets</label>
                <Select.Root
                  value={editingBenefit.cadence}
                  onValueChange={(v) => setOverride(editingBenefit.id, { cadence: v as Cadence })}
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
                <Button variant="ghost" size="3" onClick={() => resetOverride(editingBenefit.id)}
                  style={{ marginRight: 'auto' }}>
                  Reset to default
                </Button>
              )}
              <Dialog.Close><Button size="3">Done</Button></Dialog.Close>
            </div>
          </Dialog.Content>
        )}
      </Dialog.Root>

      <Dialog.Root open={editingOneOffItem !== undefined} onOpenChange={(o) => { if (!o) setEditingOneOff(null) }}>
        {editingOneOffItem && (
          <Dialog.Content className="sheet" maxWidth="440px" aria-describedby={undefined}>
            <Dialog.Title className="sheet-title">{editingOneOffItem.name}</Dialog.Title>
            <p className="sheet-sub">
              {fmtMoney(editingOneOffItem.amount)} every {editingOneOffItem.everyYears} years. Enter the
              year you last claimed it, or leave it blank if you never have.
            </p>
            <label className="field-label" htmlFor="oneoff-year">Year last claimed</label>
            <TextField.Root
              id="oneoff-year"
              type="number"
              size="3"
              min="2000"
              max={year + 1}
              step="1"
              placeholder="Never"
              value={state.oneOffs[editingOneOffItem.id]?.usedYear ?? ''}
              onChange={(e) => setOneOffYear(editingOneOffItem.id, e.target.value === '' ? null : Number(e.target.value))}
            />
            <div className="sheet-actions">
              {state.oneOffs[editingOneOffItem.id]?.usedYear != null && (
                <Button variant="ghost" size="3" style={{ marginRight: 'auto' }}
                  onClick={() => setOneOffYear(editingOneOffItem.id, null)}>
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
          <AlertDialog.Title>Restore this backup?</AlertDialog.Title>
          <AlertDialog.Description size="2">
            It replaces everything in the app now, including your {Object.keys(state.claims).length} logged
            benefits, amounts and settings, with the {Object.keys(pending?.claims ?? {}).length} from the file.
            You can undo this right after.
          </AlertDialog.Description>
          <Flex gap="3" mt="4" justify="end">
            <AlertDialog.Cancel><Button variant="ghost">Cancel</Button></AlertDialog.Cancel>
            <AlertDialog.Action>
              <Button onClick={() => { if (pending) importState(pending); setPending(null) }}>Restore</Button>
            </AlertDialog.Action>
          </Flex>
        </AlertDialog.Content>
      </AlertDialog.Root>

      <AlertDialog.Root open={confirmClear} onOpenChange={setConfirmClear}>
        <AlertDialog.Content className="sheet" maxWidth="420px">
          <AlertDialog.Title>Clear what you logged in {year}?</AlertDialog.Title>
          <AlertDialog.Description size="2">
            Credits Plaid found on your statement stay, and so do your amounts and settings. You can
            undo this right after.
          </AlertDialog.Description>
          <Flex gap="3" mt="4" justify="end">
            <AlertDialog.Cancel><Button variant="ghost">Cancel</Button></AlertDialog.Cancel>
            <AlertDialog.Action>
              <Button color="red" onClick={() => clearYear(year)}>Clear {year}</Button>
            </AlertDialog.Action>
          </Flex>
        </AlertDialog.Content>
      </AlertDialog.Root>
    </div>
  )
}
