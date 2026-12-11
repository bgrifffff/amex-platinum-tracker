import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { Button } from './Button'

const meta = {
  title: 'Components/Button',
  component: Button,
  args: { children: 'Log $300 spent', variant: 'filled', size: 'medium', onClick: fn() },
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

export const Filled: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Log $300 spent' }))
    await expect(args.onClick).toHaveBeenCalledOnce()
  },
}
export const Tonal: Story = { args: { variant: 'tonal', children: 'Log a partial amount' } }
export const Text: Story = { args: { variant: 'text', children: 'Cancel' } }
export const Outlined: Story = { args: { variant: 'outlined', children: 'I’ve enrolled' } }
export const Loading: Story = {
  args: { loading: true, children: 'Sync now' },
  // The spinner hides the label, but screen readers still hear it, and a busy button can't be pressed twice.
  play: async ({ canvas }) => {
    const button = canvas.getByRole('button', { name: 'Sync now' })
    await expect(button).toBeDisabled()
    await expect(button).toHaveAttribute('aria-busy', 'true')
  },
}
export const Disabled: Story = {
  args: { disabled: true, children: 'Add' },
  play: async ({ canvas }) => { await expect(canvas.getByRole('button', { name: 'Add' })).toBeDisabled() },
}

/** The confirm button of a destructive dialog, next to its Cancel. */
export const DangerConfirm: Story = {
  render: () => (
    <div className="flex justify-end gap-2">
      <Button variant="text" size="large">Cancel</Button>
      <Button tone="danger" size="large">Clear 2026</Button>
    </div>
  ),
}

/** The hierarchy inside one benefit card: one filled, one tonal, the rest in a menu. */
export const InACard: Story = {
  render: () => (
    <div className="flex items-center gap-2">
      <Button>Log $300 spent</Button>
      <Button variant="tonal">Log a partial amount</Button>
    </div>
  ),
}
