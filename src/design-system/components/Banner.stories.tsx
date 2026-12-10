import type { Meta, StoryObj } from '@storybook/react-vite'
import { Banner } from './Banner'
import { Button } from './Button'
import { BannerRow } from './Banner'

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
          <BannerRow key={name} action={<Button variant="outlined" size="small" tone="neutral">I’ve enrolled</Button>}>
            {name}
          </BannerRow>
        ))}
      </>
    ),
  },
}
