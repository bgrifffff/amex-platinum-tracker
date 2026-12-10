import * as React from 'react'
import { ToggleGroup as ToggleGroupPrimitive } from 'radix-ui'
import { cn } from '@/design-system/lib/utils'

/**
 * Sliding segmented control: a neutral track with a raised thumb that slides to the
 * selected option. For switching views of the same content, two to four options of
 * equal width. The track is neutral because a blue one competes with the hero below it
 * and makes the unselected half look chosen.
 */
function SegmentedButton({ className, value, onValueChange, children, ...props }:
  Omit<React.ComponentProps<typeof ToggleGroupPrimitive.Root>, 'type' | 'value' | 'onValueChange' | 'defaultValue'> & {
    value: string
    onValueChange: (value: string) => void
  }) {
  const values = React.Children.toArray(children)
    .map((c) => (React.isValidElement<{ value?: string }>(c) ? c.props.value : undefined))
  const count = Math.max(values.length, 1)
  const index = Math.max(values.indexOf(value), 0)
  return (
    <ToggleGroupPrimitive.Root
      type="single"
      value={value}
      // A single toggle group lets you deselect; a segmented control always has one on.
      onValueChange={(v) => { if (v) onValueChange(v) }}
      className={cn('relative inline-flex h-11 items-stretch rounded-full bg-surface-high p-1', className)}
      {...props}
    >
      <span
        aria-hidden
        className="pointer-events-none absolute inset-y-1 left-1 rounded-full bg-surface-lowest shadow-[0_1px_3px_rgb(0_0_0/0.14),0_1px_2px_rgb(0_0_0/0.08)] transition-transform duration-300 ease-[cubic-bezier(0.2,0,0,1)]"
        style={{ width: `calc((100% - 8px) / ${count})`, transform: `translateX(${index * 100}%)` }}
      />
      {children}
    </ToggleGroupPrimitive.Root>
  )
}

function SegmentedButtonItem({ className, children, ...props }: React.ComponentProps<typeof ToggleGroupPrimitive.Item>) {
  return (
    <ToggleGroupPrimitive.Item
      className={cn(
        'relative z-10 inline-flex flex-1 items-center justify-center rounded-full px-4 text-label font-medium outline-none',
        'text-text-secondary transition-colors duration-200',
        'hover:text-text data-[state=on]:text-text data-[state=on]:hover:bg-transparent',
        'focus-visible:ring-2 focus-visible:ring-ring',
        className,
      )}
      {...props}
    >
      {children}
    </ToggleGroupPrimitive.Item>
  )
}

export { SegmentedButton, SegmentedButtonItem }
