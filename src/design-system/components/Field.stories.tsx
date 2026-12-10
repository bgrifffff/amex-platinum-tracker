import type { Meta, StoryObj } from '@storybook/react-vite'
import { TextField } from '@radix-ui/themes'
import { Field } from './Field'

const meta = {
  title: 'Components/Field',
  component: Field,
  args: {
    label: 'Annual fee',
    htmlFor: 'fee',
    children: <TextField.Root id="fee" size="3" defaultValue="895" style={{ width: 150 }}><TextField.Slot>$</TextField.Slot></TextField.Root>,
  },
  parameters: { docs: { description: { component: 'Label above, input, then a hint or an error. Errors say how to fix the problem.' } } },
} satisfies Meta<typeof Field>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const WithHint: Story = { args: { hint: 'What your credits are measured against.' } }
export const WithError: Story = { args: { error: 'Enter an amount of $0 or more.' } }
