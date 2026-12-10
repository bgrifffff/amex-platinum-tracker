import * as React from 'react'
import { Select as SelectPrimitive } from 'radix-ui'
import { Check, ChevronDown } from 'lucide-react'
import { cn } from '@/design-system/lib/utils'

const Select = SelectPrimitive.Root
const SelectGroup = SelectPrimitive.Group
const SelectValue = SelectPrimitive.Value

/**
 * - `outlined`: inside forms and sheets, matching Input.
 * - `tonal`: a compact filter in a section header, like the year picker.
 */
function SelectTrigger({ className, children, variant = 'outlined', ...props }:
  React.ComponentProps<typeof SelectPrimitive.Trigger> & { variant?: 'outlined' | 'tonal' }) {
  return (
    <SelectPrimitive.Trigger
      data-slot="select-trigger"
      className={cn(
        'inline-flex items-center justify-between gap-2 text-body whitespace-nowrap outline-none transition-colors',
        'focus-visible:ring-2 focus-visible:ring-brand disabled:pointer-events-none disabled:opacity-40',
        'data-[placeholder]:text-text-secondary [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-text-secondary',
        variant === 'outlined'
          ? 'h-10 w-full rounded-md border border-outline bg-transparent px-3 text-text hover:border-text'
          : 'h-9 rounded-full bg-surface-high px-4 font-medium text-text hover:bg-surface-hover pointer-coarse:h-10',
        className,
      )}
      {...props}
    >
      {children}
      <SelectPrimitive.Icon asChild><ChevronDown /></SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  )
}

function SelectContent({ className, children, position = 'popper', ...props }: React.ComponentProps<typeof SelectPrimitive.Content>) {
  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Content
        data-slot="select-content"
        position={position}
        sideOffset={4}
        className={cn(
          'relative z-50 max-h-(--radix-select-content-available-height) min-w-[8rem] overflow-hidden rounded-md bg-surface-popover py-2 text-text shadow-elevation-3',
          position === 'popper' && 'w-full min-w-(--radix-select-trigger-width)',
          className,
        )}
        {...props}
      >
        <SelectPrimitive.Viewport>{children}</SelectPrimitive.Viewport>
      </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
  )
}

function SelectItem({ className, children, ...props }: React.ComponentProps<typeof SelectPrimitive.Item>) {
  return (
    <SelectPrimitive.Item
      data-slot="select-item"
      className={cn(
        'relative flex h-10 w-full cursor-default items-center gap-2 pr-10 pl-4 text-body outline-none select-none',
        'data-[highlighted]:bg-text/8 data-[state=checked]:bg-primary-container data-[state=checked]:text-on-primary-container',
        'data-[disabled]:pointer-events-none data-[disabled]:opacity-40',
        className,
      )}
      {...props}
    >
      <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
      <span className="absolute right-3 flex size-4 items-center justify-center">
        <SelectPrimitive.ItemIndicator><Check className="size-4" /></SelectPrimitive.ItemIndicator>
      </span>
    </SelectPrimitive.Item>
  )
}

export { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue }
