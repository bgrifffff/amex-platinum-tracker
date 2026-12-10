import { useState } from 'react'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { Switch } from '../ui/switch'
import { InputWithPrefix } from '../ui/input'
import { Sheet } from './Sheet'
import { Button } from './Button'
import { Field } from './Field'
import { List, ListRow } from './List'

const meta = {
  title: 'Components/Sheet',
  component: Sheet,
  parameters: { docs: { description: { component: 'Edit one thing. Docks to the bottom on phones. Changes apply as they are made and the screen offers Undo after it closes, so there is a Done button and no Cancel.' } } },
} satisfies Meta<typeof Sheet>

export default meta
type Story = StoryObj<typeof meta>

function Demo() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button variant="tonal" onClick={() => setOpen(true)}>Edit Uber Cash</Button>
      <Sheet
        open={open}
        onOpenChange={setOpen}
        title="Uber Cash"
        description="$200 a year. You can undo any change after you close this."
        secondaryAction={<Button variant="text" size="large">Reset to default</Button>}
        primaryAction={<Button size="large" onClick={() => setOpen(false)}>Done</Button>}
      >
        <List>
          <ListRow title="Track this credit" subtitle="Turned off, it’s hidden everywhere." trailing={<Switch defaultChecked />} asLabel />
        </List>
        <div className="mt-4">
          <Field label="Amount" htmlFor="amt">
            <InputWithPrefix prefix="$" id="amt" defaultValue="15" />
          </Field>
        </div>
      </Sheet>
    </>
  )
}

export const EditSheet: Story = {
  args: { open: false, onOpenChange: () => {}, title: 'Uber Cash', primaryAction: null },
  render: () => <Demo />,
}
