import type { Meta, StoryObj } from '@storybook/react-vite'
import { Count } from './Count'

const meta = {
  title: 'Components/Count',
  component: Count,
  args: { value: 8, label: '8 open' },
  parameters: { docs: { description: { component: 'A number badge on a tab. Shows nothing at zero, so callers never need to check.' } } },
} satisfies Meta<typeof Count>

export default meta
type Story = StoryObj<typeof meta>

export const Neutral: Story = {}
export const Primary: Story = { args: { tone: 'primary' } }
export const Zero: Story = { args: { value: 0, label: 'none open' } }
