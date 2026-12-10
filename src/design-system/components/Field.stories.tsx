import type { Meta, StoryObj } from '@storybook/react-vite'
import { InputWithPrefix } from '../ui/input'
import { Field } from './Field'

const meta = {
  title: 'Components/Field',
  component: Field,
  args: {
    label: 'Annual fee',
    htmlFor: 'fee',
    children: <InputWithPrefix prefix="$" id="fee" defaultValue="895" className="w-[150px]" />,
  },
  parameters: { docs: { description: { component: 'Label above, input, then a hint or an error. Errors say how to fix the problem.' } } },
} satisfies Meta<typeof Field>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const WithHint: Story = { args: { hint: 'What your credits are measured against.' } }
export const WithError: Story = { args: { error: 'Enter an amount of $0 or more.' } }
