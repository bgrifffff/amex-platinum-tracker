import type { Meta, StoryObj } from '@storybook/react-vite'
import { StatTile, StatTiles } from './StatTile'
import { Meter } from './Meter'

const meta = {
  title: 'Components/StatTile',
  component: StatTile,
  args: { label: 'Logged', value: '$360', sub: 'of $895 fee' },
  parameters: { docs: { description: { component: 'One number with a label above and a short line below that finishes the thought. Only money already lost gets the error tone.' } } },
} satisfies Meta<typeof StatTile>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Error: Story = { args: { label: 'Expired', value: '$40', sub: 'never used', tone: 'error' } }

/** The Year screen's summary row. */
export const Row: Story = {
  render: () => (
    <StatTiles>
      <StatTile label="Logged" value="$360" sub="of $895 fee">
        <Meter value={360} max={895} size="small" label="" />
      </StatTile>
      <StatTile label="Expired" value="$40" sub="never used" tone="error" />
      <StatTile label="Available" value="$920" sub="since Nov 2026" />
    </StatTiles>
  ),
}
