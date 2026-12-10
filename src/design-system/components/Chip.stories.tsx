import type { Meta, StoryObj } from '@storybook/react-vite'
import { Flex } from '@radix-ui/themes'
import { Chip } from './Chip'

const meta = {
  title: 'Components/Chip',
  component: Chip,
  args: { children: '21 days left', tone: 'neutral' },
  parameters: {
    docs: {
      description: {
        component: 'Status labels. The tone carries meaning, so never pick one for looks. Deadline chips change tone by days left: neutral above 30, primary from 8 to 30, error at 7 or fewer. No exclamation marks.',
      },
    },
  },
} satisfies Meta<typeof Chip>

export default meta
type Story = StoryObj<typeof meta>

export const Neutral: Story = {}
export const Primary: Story = { args: { tone: 'primary', children: '21 days left' } }
export const Error: Story = { args: { tone: 'error', children: '3 days left' } }
export const Warning: Story = { args: { tone: 'warning', children: 'Not enrolled' } }
export const Success: Story = { args: { tone: 'success', children: 'Credit posted' } }

/** Every tone side by side, for checking contrast in both modes. */
export const AllTones: Story = {
  render: () => (
    <Flex gap="2" wrap="wrap">
      <Chip>45 days left</Chip>
      <Chip tone="primary">21 days left</Chip>
      <Chip tone="error">Ends today</Chip>
      <Chip tone="warning">Not enrolled</Chip>
      <Chip tone="success">Logged by you</Chip>
    </Flex>
  ),
}
