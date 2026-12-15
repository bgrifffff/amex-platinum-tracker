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
 * - `quiet`: the same job as `tonal` where the filter shouldn't pull the eye. No fill until
 *   you reach for it, so the heading beside it stays the loudest thing in the row. Pass the
 *   value as a short phrase ("By deadline") instead of a `SelectValue`, and name the control
 *   with a noun in `aria-label` ("Sort order"), which reads cleanly in front of that phrase.
 */
function SelectTrigger({ className, children, variant = 'outlined', ...props }:
  React.ComponentProps<typeof SelectPrimitive.Trigger> & { variant?: 'outlined' | 'tonal' | 'quiet' }) {
  return (
    <SelectPrimitive.Trigger
      data-slot="select-trigger"
      className={cn(
        'inline-flex items-center justify-between gap-2 whitespace-nowrap outline-none transition-colors duration-short',
        'focus-visible:ring-2 focus-visible:ring-brand disabled:pointer-events-none disabled:opacity-40',
        'data-[placeholder]:text-text-secondary [&_svg]:shrink-0 [&_svg]:text-text-secondary',
        variant === 'outlined' && 'h-10 w-full rounded-md bg-surface-high px-3 text-body text-text hover:bg-surface-hover [&_svg]:size-4',
        variant === 'tonal' && 'h-9 rounded-full bg-surface-high px-4 text-body font-medium text-text hover:bg-surface-hover pointer-coarse:h-10 [&_svg]:size-4',
        // Quiet: the gap closes to the chevron and the hover surface is the only chrome.
        variant === 'quiet' && 'h-9 gap-1 rounded-full px-2 text-label text-text-secondary hover:bg-surface-hover hover:text-text pointer-coarse:h-10 [&_svg]:size-3.5',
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
          'relative z-50 max-h-(--radix-select-content-available-height) min-w-[8rem] overflow-hidden glass-sheet rounded-lg py-2 text-text',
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
