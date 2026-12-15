import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { Switch } from '../ui/switch'
import { List, ListRow } from './List'
import { Chip } from './Chip'

const meta = {
  title: 'Components/List',
  component: ListRow,
  args: { title: 'Uber Cash', subtitle: '$15 a month' },
  parameters: { docs: { description: { component: 'Rows for settings and sync. A tappable row opens a Sheet and shows a chevron; it never holds a second control. Rows that need a control inline (a Switch) are not tappable.' } } },
} satisfies Meta<typeof ListRow>

export default meta
type Story = StoryObj<typeof meta>

export const Tappable: Story = {
  args: { onClick: fn(), actionLabel: 'Edit Uber Cash' },
  render: (args) => <List><ListRow {...args} /></List>,
  // The row is named by what it shows, so voice control can say "Uber Cash"; the action is its description.
  play: async ({ args, canvas, userEvent }) => {
    const row = canvas.getByRole('button', { name: /Uber Cash/ })
    await expect(row).toHaveAccessibleDescription('Edit Uber Cash')
    await userEvent.click(row)
    await expect(args.onClick).toHaveBeenCalledOnce()
  },
}

export const WithTrailingControl: Story = {
  args: { title: 'Track this credit', subtitle: 'Turned off, it’s hidden everywhere and left out of the totals.', trailing: <Switch defaultChecked />, asLabel: true },
  render: (args) => <List><ListRow {...args} /></List>,
  // asLabel makes the whole row toggle the switch, not just the switch itself.
  play: async ({ canvas, userEvent }) => {
    const toggle = canvas.getByRole('switch')
    await expect(toggle).toBeChecked()
    await userEvent.click(canvas.getByText('Track this credit'))
    await expect(toggle).not.toBeChecked()
  },
}

/** A settings list: subtitle text and chips side by side. */
export const SettingsList: Story = {
  render: () => (
    <List label="Benefits and amounts">
      <ListRow title="Lodging credit" subtitle="$300 every six months" onClick={() => {}} actionLabel="Edit Lodging credit" />
      <ListRow title="Uber Cash" subtitle={<><span>$15 a month</span><Chip tone="primary">Edited</Chip></>} onClick={() => {}} actionLabel="Edit Uber Cash" />
      <ListRow title="Equinox credit" subtitle={<><span>$300 a year</span><Chip tone="primary">Edited</Chip></>} onClick={() => {}} actionLabel="Edit Equinox credit" />
      <ListRow title="Walmart+ credit" subtitle={<><span>$12.95 a month</span><Chip>Off</Chip></>} muted onClick={() => {}} actionLabel="Edit Walmart+ credit" />
    </List>
  ),
}
