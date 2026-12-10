import type { Meta, StoryObj } from '@storybook/react-vite'
import { Flex } from '@radix-ui/themes'
import { Button } from './Button'

const meta = {
  title: 'Components/Button',
  component: Button,
  args: { children: 'Log $300 spent', variant: 'filled', size: 'medium' },
  parameters: {
    docs: {
      description: {
        component: 'Pick the variant by how much the action matters. A card, sheet or dialog has at most one `filled` button. Labels start with a verb and name the thing: "Log $300 spent", not "Submit".',
      },
    },
  },
} satisfies Meta<typeof Button>

export default meta
type Story = StoryObj<typeof meta>

export const Filled: Story = {}
export const Tonal: Story = { args: { variant: 'tonal', children: 'Log part of it' } }
export const Text: Story = { args: { variant: 'text', children: 'Cancel' } }
export const Outlined: Story = { args: { variant: 'outlined', children: 'I’ve enrolled' } }
export const Loading: Story = { args: { loading: true, children: 'Sync now' } }
export const Disabled: Story = { args: { disabled: true, children: 'Add' } }

/** The confirm button of a destructive dialog, next to its Cancel. */
export const DangerConfirm: Story = {
  render: () => (
    <Flex gap="2" justify="end">
      <Button variant="text" size="large">Cancel</Button>
      <Button tone="danger" size="large">Clear 2026</Button>
    </Flex>
  ),
}

/** The hierarchy inside one benefit card: one filled, one tonal, the rest in a menu. */
export const InACard: Story = {
  render: () => (
    <Flex gap="2" align="center">
      <Button>Log $300 spent</Button>
      <Button variant="tonal">Log part of it</Button>
    </Flex>
  ),
}
