import * as React from 'react'
import { ToggleGroup as ToggleGroupPrimitive } from 'radix-ui'
import { Check } from 'lucide-react'
import { cn } from '@/design-system/lib/utils'

/**
 * Material 3 segmented button: an outlined pill split into options, the selected one
 * tonal with a check. For switching views of the same content, two to four options.
 */
function SegmentedButton({ className, value, onValueChange, children, ...props }:
  Omit<React.ComponentProps<typeof ToggleGroupPrimitive.Root>, 'type' | 'value' | 'onValueChange' | 'defaultValue'> & {
    value: string
    onValueChange: (value: string) => void
  }) {
  return (
    <ToggleGroupPrimitive.Root
      type="single"
      value={value}
      // A single toggle group lets you deselect; a segmented button always has one on.
      onValueChange={(v) => { if (v) onValueChange(v) }}
      className={cn('inline-flex h-9 items-stretch overflow-hidden rounded-full border border-outline pointer-coarse:h-10', className)}
      {...props}
    >
      {children}
    </ToggleGroupPrimitive.Root>
  )
}

function SegmentedButtonItem({ className, children, ...props }: React.ComponentProps<typeof ToggleGroupPrimitive.Item>) {
  return (
    <ToggleGroupPrimitive.Item
      className={cn(
        'group inline-flex items-center gap-1.5 px-3 text-label font-medium text-text outline-none transition-colors',
        'border-l border-outline first:border-l-0 hover:bg-text/8',
        'data-[state=on]:bg-primary-container data-[state=on]:text-on-primary-container',
        'focus-visible:bg-text/12',
        className,
      )}
      {...props}
    >
      <Check className="hidden size-4 group-data-[state=on]:block" aria-hidden />
      {children}
    </ToggleGroupPrimitive.Item>
  )
}

export { SegmentedButton, SegmentedButtonItem }
