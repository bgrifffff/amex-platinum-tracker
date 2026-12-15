import { useRef, useState } from 'react'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogTitle, Button, Chip, Field, InputWithPrefix, Input, List, ListRow,
  SectionHeader, SegmentedButton, SegmentedButtonItem, Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
  Sheet, Surface, Switch,
} from '@/design-system'
import { Moon, Sun } from 'lucide-react'
import { DateField } from './DateField'
import { CADENCE_LABEL, fmtMoney, type Cadence } from '../periods'
import { annualValue, type AppState, type LiveBenefit, type Override } from '../store'
import { BENEFITS, type OneOffBenefit } from '../benefits'
import { noteFor } from '../terms'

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
  appearance: 'light' | 'dark'
  setAppearance: (a: 'light' | 'dark') => void
}

function Section({ title, intro, children }: { title: string; intro?: React.ReactNode; children: React.ReactNode }) {
  const id = 'sec-' + title.toLowerCase().replace(/\W+/g, '-')
  return (
    <section aria-labelledby={id}>
      <SectionHeader title={title} id={id} />
      <Surface>
        {intro && <p className="m-0 text-body text-text-secondary">{intro}</p>}
        {children}
      </Surface>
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
  appearance, setAppearance,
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
  const oneOffNote = editingOneOffItem
    ? noteFor(editingOneOffItem.id, editingOneOffItem.note ?? '', today)
    : ''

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
          // Anyone with a backup to restore has been through setup, whether or not the file
          // is old enough to say so.
          onboarded: true,
        })
      } catch {
        setImportError('That file isn’t a backup from this app. Look for a platinum-tracker file ending in .json.')
      }
    })
  }

  return (
    <div className="flex flex-col gap-8">
      <section aria-labelledby="sec-appearance">
        <SectionHeader title="Appearance" id="sec-appearance" />
        <SegmentedButton value={appearance} onValueChange={(v) => setAppearance(v as 'light' | 'dark')}
          aria-labelledby="sec-appearance" className="w-full max-w-[320px]">
          <SegmentedButtonItem value="light" className="gap-2"><Sun className="size-4" />Light</SegmentedButtonItem>
          <SegmentedButtonItem value="dark" className="gap-2"><Moon className="size-4" />Dark</SegmentedButtonItem>
        </SegmentedButton>
      </section>

      <Section
        title="Your card"
        intro="Credits that closed before your opening date aren’t counted against you."
      >
        <div className="mt-4 flex flex-wrap gap-4">
          <Field label="Card opened" htmlFor="card-opened">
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
          </Field>
          <Field label="Annual fee" htmlFor="annual-fee">
            <InputWithPrefix
              prefix="$"
              id="annual-fee"
              type="number"
              inputMode="decimal"
              min="0"
              step="1"
              className="w-[150px]"
              value={feeDraft ?? String(state.annualFee)}
              onChange={(e) => setFeeDraft(e.target.value)}
              onBlur={commitFee}
              onKeyDown={(e) => { if (e.key === 'Enter') commitFee() }}
            />
          </Field>
        </div>
      </Section>

      <Section
        title="Credits and amounts"
        intro="These amounts came from published guides, so check them against your statement. Tap a credit to change its amount or stop tracking it."
      >
        <List className="mt-3">
          {benefits.map((b) => (
            <ListRow
              key={b.id}
              title={b.name}
              muted={!b.enabled}
              actionLabel={`Edit ${b.name}`}
              onClick={(el) => openBenefit(b, el)}
              subtitle={<>
                <span>{fmtMoney(b.amount)} {PER[b.cadence]}{!b.enabled && ' · Off'}</span>
                {b.edited && <Chip tone="primary">Edited</Chip>}
              </>}
            />
          ))}
        </List>
      </Section>

      <Section
        title="Multi-year credits"
        intro="These don’t reset every year, so they don’t count toward the fee. Tap one to record when you last used it."
      >
        <List className="mt-3">
          {oneOffs.map((o) => {
            const usedYear = state.oneOffs[o.id]?.usedYear ?? null
            const nextYear = usedYear === null ? null : usedYear + o.everyYears
            const eligible = nextYear === null || nextYear <= year
            return (
              <ListRow
                key={o.id}
                title={o.name}
                actionLabel={`Edit ${o.name}`}
                onClick={(el) => openOneOff(o, el)}
                subtitle={<>
                  <span>
                    {fmtMoney(o.amount)} every {o.everyYears} years
                    {usedYear === null ? ', never used' : `, last used ${usedYear}`}
                  </span>
                  {eligible ? <Chip tone="success">Available now</Chip> : <Chip>Next in {nextYear}</Chip>}
                </>}
              />
            )
          })}
        </List>
      </Section>

      <Section
        title="Your data"
        intro="Everything stays in this browser. Clearing site data erases it, so export a backup."
      >
        <div className="mt-4 flex flex-wrap gap-2">
          <Button variant="tonal" onClick={exportJson}>Export a backup</Button>
          <Button variant="outlined" onClick={() => fileRef.current?.click()}>Restore a backup</Button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) readFile(f)
              e.target.value = ''
            }}
          />
          <Button variant="text" tone="danger" onClick={() => setConfirmClear(true)}>
            Clear what you logged in {year}
          </Button>
        </div>
        {importError && <p className="m-0 mt-3 text-body-sm text-error" role="alert">{importError}</p>}
      </Section>

      <Sheet
        open={editingBenefit !== undefined}
        onOpenChange={(o) => { if (!o && editingBenefit) { commitAmount(); closeSheet(editingBenefit.name) } }}
        title={editingBenefit?.name ?? ''}
        returnFocusTo={opener.current}
        description={editingBenefit && <>
          {fmtMoney(annualValue(editingBenefit))} a year.
          {editingBenefit.confidence === 'check' && 'Sources disagreed, so check your statement.'}
        </>}
        secondaryAction={editingBenefit && (editingBenefit.edited || state.overrides[editingBenefit.id]) && (
          <Button variant="text" size="large" className="-ml-3"
            onClick={() => {
              sheetDirty.current = true
              resetOverride(editingBenefit.id)
              const shipped = BENEFITS.find((x) => x.id === editingBenefit.id)
              if (shipped) setAmountDraft(String(shipped.amount))
            }}>
            Reset to default
          </Button>
        )}
        primaryAction={<Button size="large" onClick={() => {
          if (editingBenefit) { commitAmount(); closeSheet(editingBenefit.name) }
        }}>Done</Button>}
      >
        {editingBenefit && (
          <>
            <List>
              <ListRow
                asLabel
                title="Track this credit"
                subtitle="Turned off, it’s hidden everywhere and left out of the totals."
                trailing={<Switch
                  checked={editingBenefit.enabled}
                  onCheckedChange={(checked) => {
                    sheetDirty.current = true
                    setOverride(editingBenefit.id, { enabled: checked })
                  }}
                />}
              />
            </List>
            <div className="mt-4 flex flex-wrap gap-3">
              <Field label="Amount" htmlFor="edit-amount" className="flex-[1_1_140px]">
                <InputWithPrefix
                  prefix="$"
                  id="edit-amount"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="0.01"
                  value={amountDraft}
                  onChange={(e) => setAmountDraft(e.target.value)}
                  onBlur={commitAmount}
                  onKeyDown={(e) => { if (e.key === 'Enter') commitAmount() }}
                />
              </Field>
              <Field label="Resets" htmlFor="edit-cadence" className="flex-[1_1_140px]">
                <Select
                  value={editingBenefit.cadence}
                  onValueChange={(v) => {
                    sheetDirty.current = true
                    setOverride(editingBenefit.id, { cadence: v as Cadence })
                  }}
                >
                  <SelectTrigger id="edit-cadence"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {CADENCES.map((c) => (
                      <SelectItem key={c} value={c}>{CADENCE_LABEL[c]}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
            </div>
          </>
        )}
      </Sheet>

      <Sheet
        open={editingOneOffItem !== undefined}
        onOpenChange={(o) => { if (!o && editingOneOffItem) { commitYear(); closeSheet(editingOneOffItem.name) } }}
        title={editingOneOffItem?.name ?? ''}
        returnFocusTo={opener.current}
        description={editingOneOffItem && <>
          {fmtMoney(editingOneOffItem.amount)} every {editingOneOffItem.everyYears} years.
        </>}
        secondaryAction={yearDraft !== '' && (
          <Button variant="text" size="large" className="-ml-3" onClick={() => setYearDraft('')}>
            Never used
          </Button>
        )}
        primaryAction={<Button size="large" onClick={() => {
          if (editingOneOffItem) { commitYear(); closeSheet(editingOneOffItem.name) }
        }}>Done</Button>}
      >
        <Field label="Year last used" htmlFor="oneoff-year">
          <Input
            id="oneoff-year"
            type="number"
            inputMode="numeric"
            min="1984"
            max={year}
            step="1"
            placeholder="Never"
            value={yearDraft}
            onChange={(e) => setYearDraft(e.target.value)}
            onBlur={commitYear}
            onKeyDown={(e) => { if (e.key === 'Enter') commitYear() }}
          />
        </Field>
        {/* A multi-year credit is the one you reach for least often, so the rule for
            claiming it is the thing you are least likely to remember. */}
        {oneOffNote && (
          <div className="glass mt-3 rounded-lg px-4 py-3 text-body-sm text-text-secondary">
            <p className="m-0">{oneOffNote}</p>
          </div>
        )}
      </Sheet>

      <AlertDialog open={pending !== null} onOpenChange={(o) => { if (!o) setPending(null) }}>
        <AlertDialogContent>
          <AlertDialogTitle>Restore this backup?</AlertDialogTitle>
          <AlertDialogDescription>
            Replaces your {Object.keys(state.claims).length} logged credits with the
            {' '}{Object.keys(pending?.claims ?? {}).length} in this file, along with your amounts and
            settings. You can undo this right after.
          </AlertDialogDescription>
          <AlertDialogFooter>
            <AlertDialogCancel asChild><Button variant="text" size="large">Cancel</Button></AlertDialogCancel>
            <AlertDialogAction asChild>
              <Button size="large" tone="danger" onClick={() => { if (pending) importState(pending); setPending(null) }}>Restore this backup</Button>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={confirmClear} onOpenChange={setConfirmClear}>
        <AlertDialogContent>
          <AlertDialogTitle>Clear what you logged in {year}?</AlertDialogTitle>
          <AlertDialogDescription>
            Credits found on your statement stay, and so do your amounts and settings. You can undo
            this right after.
          </AlertDialogDescription>
          <AlertDialogFooter>
            <AlertDialogCancel asChild><Button variant="text" size="large">Cancel</Button></AlertDialogCancel>
            <AlertDialogAction asChild>
              <Button size="large" tone="danger" onClick={() => clearYear(year)}>Clear {year}</Button>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
