import type { Meta, StoryObj } from '@storybook/react-vite'
import { Meter } from './Meter'
import { Surface } from './Surface'

const meta = {
  title: 'Components/Meter',
  component: Meter,
  args: { value: 360, max: 895, label: '40 percent of the annual fee logged' },
  parameters: { docs: { description: { component: 'Progress toward a goal. Lilac to lavender while filling, green once the goal is met. An empty meter shows only its track.' } } },
} satisfies Meta<typeof Meter>

export default meta
type Story = StoryObj<typeof meta>

export const InProgress: Story = {}
export const Empty: Story = { args: { value: 0 } }
export const Complete: Story = { args: { value: 1020, label: 'Annual fee covered' } }
export const Small: Story = { args: { size: 'small', label: '' } }
/** Under a credit row: how much of the credit is used, always green. */
export const Used: Story = { args: { size: 'small', value: 50, max: 100, label: '', tone: 'used' } }
export const OnHero: Story = {
  args: { onHero: true },
  render: (args) => <Surface variant="hero"><Meter {...args} /></Surface>,
}
