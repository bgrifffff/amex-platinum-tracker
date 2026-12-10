import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { SegmentedButton, SegmentedButtonItem } from '../ui/segmented'
import { SectionHeader } from './SectionHeader'

const meta = {
  title: 'Components/SectionHeader',
  component: SectionHeader,
  args: { title: 'Your credits' },
} satisfies Meta<typeof SectionHeader>

export default meta
type Story = StoryObj<typeof meta>

export const TitleOnly: Story = {}
function Grouping() {
  const [value, setValue] = useState('deadline')
  return (
    <SegmentedButton value={value} onValueChange={setValue} aria-label="Group credits">
      <SegmentedButtonItem value="deadline">By deadline</SegmentedButtonItem>
      <SegmentedButtonItem value="category">By category</SegmentedButtonItem>
    </SegmentedButton>
  )
}

export const WithAction: Story = { args: { action: <Grouping /> } }
