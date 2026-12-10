import type { Meta, StoryObj } from '@storybook/react-vite'
import { Banner } from './Banner'
import { Button } from './Button'

const meta = {
  title: 'Components/Banner',
  component: Banner,
  args: {
    label: 'Enrollment',
    title: 'Enroll in 2 credits before you spend',
    body: 'Amex pays these only after you enroll in the Amex app. Mark each one here once you have.',
  },
  parameters: { docs: { description: { component: 'For something that blocks a payout and needs action outside the app. One per screen, above what it affects. The title says what to do.' } } },
} satisfies Meta<typeof Banner>

export default meta
type Story = StoryObj<typeof meta>

export const TextOnly: Story = {}
export const WithRows: Story = {
  args: {
    children: (
      <>
        {['Airline fee credit', 'Uber One membership'].map((name) => (
          <div key={name} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0' }}>
            <span className="ds-body-medium">{name}</span>
            <Button variant="outlined" size="small" tone="neutral">I’ve enrolled</Button>
          </div>
        ))}
      </>
    ),
  },
}
