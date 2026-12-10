import type { Meta, StoryObj } from '@storybook/react-vite'
import { SegmentedControl } from '@radix-ui/themes'
import { SectionHeader } from './SectionHeader'

const meta = {
  title: 'Components/SectionHeader',
  component: SectionHeader,
  args: { title: 'Your credits' },
} satisfies Meta<typeof SectionHeader>

export default meta
type Story = StoryObj<typeof meta>

export const TitleOnly: Story = {}
export const WithAction: Story = {
  args: {
    action: (
      <SegmentedControl.Root defaultValue="deadline" size="1">
        <SegmentedControl.Item value="deadline">By deadline</SegmentedControl.Item>
        <SegmentedControl.Item value="category">By category</SegmentedControl.Item>
      </SegmentedControl.Root>
    ),
  },
}
