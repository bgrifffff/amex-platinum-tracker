import type { Meta, StoryObj } from '@storybook/react-vite'
import { expect, fn } from 'storybook/test'
import { Snackbar } from './Snackbar'

const meta = {
  title: 'Components/Snackbar',
  component: Snackbar,
  args: { message: 'Logged $300 for Lodging credit', actionLabel: 'Undo', onAction: fn(), inline: true },
  parameters: { docs: { description: { component: 'Every write gets a snackbar with Undo instead of a confirmation beforehand. The message is past tense and names the thing that changed.' } } },
} satisfies Meta<typeof Snackbar>

export default meta
type Story = StoryObj<typeof meta>

export const WithUndo: Story = {
  play: async ({ args, canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: /undo/i }))
    await expect(args.onAction).toHaveBeenCalledOnce()
  },
}
export const MessageOnly: Story = { args: { message: 'Undone', actionLabel: undefined } }
