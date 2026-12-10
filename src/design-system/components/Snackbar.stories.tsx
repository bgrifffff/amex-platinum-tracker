import type { Meta, StoryObj } from '@storybook/react-vite'
import { Snackbar } from './Snackbar'

const meta = {
  title: 'Components/Snackbar',
  component: Snackbar,
  args: { message: 'Logged $300 for Hotel credit', actionLabel: 'Undo', onAction: () => {}, inline: true },
  parameters: { docs: { description: { component: 'Every write gets a snackbar with Undo instead of a confirmation beforehand. The message is past tense and names the thing that changed.' } } },
} satisfies Meta<typeof Snackbar>

export default meta
type Story = StoryObj<typeof meta>

export const WithUndo: Story = {}
export const MessageOnly: Story = { args: { message: 'Undone', actionLabel: undefined } }
