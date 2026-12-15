import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { CalendarDays, Clock, MoreVertical, SlidersHorizontal } from 'lucide-react'
import { Button } from './Button'
import { Count } from './Count'
import { Field } from './Field'
import { Input, InputWithPrefix } from '../ui/input'
import { SegmentedButton, SegmentedButtonItem } from '../ui/segmented'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select'
import { Switch } from '../ui/switch'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '../ui/dropdown-menu'
import { NavList, NavTrigger, Tabs, TabsContent } from '../ui/tabs'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogTitle, AlertDialogTrigger,
} from '../ui/alert-dialog'

/**
 * The shadcn/ui primitives, restyled as pink glass. Screens import them from
 * `@/design-system`, never from `radix-ui` directly.
 */
const meta = {
  title: 'Components/Controls',
  parameters: { docs: { description: { component: 'Inputs, pickers, menus and navigation. Each one wraps a Radix primitive, so keyboard and screen reader behavior come with it.' } } },
} satisfies Meta

export default meta
type Story = StoryObj<typeof meta>

/** Switch between views of the same content. Two to four options, and one is always on. */
export const Segmented: Story = {
  render: function Render() {
    const [value, setValue] = useState('deadline')
    return (
      <SegmentedButton value={value} onValueChange={setValue} aria-label="Group credits">
        <SegmentedButtonItem value="deadline">By deadline</SegmentedButtonItem>
        <SegmentedButtonItem value="category">By category</SegmentedButtonItem>
      </SegmentedButton>
    )
  },
}

/** Outlined text fields. Money gets a "$" prefix; always pair with Field for the label. */
export const TextFields: Story = {
  render: () => (
    <div className="flex flex-wrap gap-4">
      <Field label="Annual fee" htmlFor="s-fee"><InputWithPrefix prefix="$" id="s-fee" defaultValue="895" className="w-[150px]" /></Field>
      <Field label="Year last claimed" htmlFor="s-year"><Input id="s-year" type="number" placeholder="Never" className="w-[150px]" /></Field>
      <Field label="Amount" htmlFor="s-bad" error="Enter an amount of $0 or more.">
        <InputWithPrefix prefix="$" id="s-bad" defaultValue="-5" aria-invalid className="w-[150px]" />
      </Field>
    </div>
  ),
}

/**
 * Outlined inside forms, tonal when it sits in a header as a filter, quiet when that filter
 * shouldn't pull the eye away from the heading it sits beside.
 */
export const Selects: Story = {
  render: () => (
    <div className="flex flex-wrap items-end gap-4">
      <Field label="Resets" htmlFor="s-cad">
        <Select defaultValue="monthly">
          <SelectTrigger id="s-cad" className="w-[180px]"><SelectValue /></SelectTrigger>
          <SelectContent>
            {['Monthly', 'Quarterly', 'Every six months', 'Annual'].map((c) => <SelectItem key={c} value={c.toLowerCase()}>{c}</SelectItem>)}
          </SelectContent>
        </Select>
      </Field>
      <Select defaultValue="2026">
        <SelectTrigger variant="tonal" aria-label="Year"><SelectValue /></SelectTrigger>
        <SelectContent>
          {['2025', '2026', '2027'].map((y) => <SelectItem key={y} value={y}>{y}</SelectItem>)}
        </SelectContent>
      </Select>
      <Select defaultValue="deadline">
        <SelectTrigger variant="quiet" aria-label="Sort order">By deadline</SelectTrigger>
        <SelectContent align="end">
          <SelectItem value="deadline">By deadline</SelectItem>
          <SelectItem value="category">By category</SelectItem>
        </SelectContent>
      </Select>
    </div>
  ),
}

/** For a setting that applies the moment it changes. Put it in a ListRow with `asLabel`. */
export const Toggle: Story = {
  render: () => (
    <label className="flex items-center gap-3 text-body">
      <Switch defaultChecked /> Track this credit
    </label>
  ),
}

/** Secondary actions behind a ⋮ button. Destructive items go last, after a separator. */
export const Menu: Story = {
  render: () => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="text" tone="neutral" size="icon" aria-label="More for Uber Cash"><MoreVertical /></Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        <DropdownMenuItem>Show details</DropdownMenuItem>
        <DropdownMenuItem>I can’t use it this month</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem tone="danger">Clear the $15 I logged</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  ),
}

/** Asks before something Undo can't fully cover. Everything else gets a Snackbar instead. */
export const Confirm: Story = {
  render: () => (
    <AlertDialog>
      <AlertDialogTrigger asChild><Button variant="text" tone="danger">Clear what you logged in 2026</Button></AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogTitle>Clear what you logged in 2026?</AlertDialogTitle>
        <AlertDialogDescription>
          Credits Plaid found on your statement stay, and so do your amounts and settings. You can undo this right after.
        </AlertDialogDescription>
        <AlertDialogFooter>
          <AlertDialogCancel asChild><Button variant="text" size="large">Cancel</Button></AlertDialogCancel>
          <AlertDialogAction asChild><Button tone="danger" size="large">Clear 2026</Button></AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  ),
}

/** Top-level sections. Pills on wide screens, a bottom navigation bar at 600px and below. */
export const Navigation: Story = {
  render: function Render() {
    const [tab, setTab] = useState('now')
    return (
      <Tabs value={tab} onValueChange={setTab}>
        <NavList aria-label="Sections">
          <NavTrigger value="now" icon={<Clock className="size-6" />} label="Now" badge={<Count value={8} label="8 open" />} />
          <NavTrigger value="year" icon={<CalendarDays className="size-6" />} label="Year" />
          <NavTrigger value="settings" icon={<SlidersHorizontal className="size-6" />} label="Settings" />
        </NavList>
        <TabsContent value="now" className="text-body text-text-secondary">The Now screen.</TabsContent>
        <TabsContent value="year" className="text-body text-text-secondary">The Year screen.</TabsContent>
        <TabsContent value="settings" className="text-body text-text-secondary">The Settings screen.</TabsContent>
      </Tabs>
    )
  },
}
