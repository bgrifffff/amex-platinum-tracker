import type { Meta, StoryObj } from '@storybook/react-vite'
import { Surface } from './Surface'

const meta = {
  title: 'Components/Surface',
  component: Surface,
  args: { variant: 'card', children: 'Your card' },
  parameters: {
    docs: {
      description: {
        component: 'Containers separate content by tone, not borders. `hero` appears once per screen. Never put a card inside a card; use `tonal` or a List inside it instead.',
      },
    },
  },
} satisfies Meta<typeof Surface>

export default meta
type Story = StoryObj<typeof meta>

export const Card: Story = {}
export const Tonal: Story = { args: { variant: 'tonal', children: 'How this app decides a credit is used' } }
export const Hero: Story = {
  args: {
    variant: 'hero',
    children: (
      <>
        <div className="ds-body-medium" style={{ fontWeight: 500 }}>Left to use right now</div>
        <div className="ds-display ds-num">$880</div>
      </>
    ),
  },
}
export const Compact: Story = { args: { compact: true, children: 'Compact padding for dense content' } }
