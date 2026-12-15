import * as React from 'react'
import { Switch as SwitchPrimitive } from 'radix-ui'
import { cn } from '@/design-system/lib/utils'

/** Switch, 52 by 32: a glass track off, the gem gradient on, a pearl knob either way. */
function Switch({ className, ...props }: React.ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn(
        'switch-gem peer group/switch inline-flex h-8 w-[52px] shrink-0 items-center rounded-full transition-colors duration-medium outline-none',
        'data-[state=unchecked]:bg-surface-high data-[state=unchecked]:shadow-[inset_0_0_8px_var(--ds-color-glass-glow)]',
        
        'focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface',
        'disabled:pointer-events-none disabled:opacity-40',
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className={cn(
          'pointer-events-none block rounded-full transition-all duration-medium ease-standard',
          'data-[state=unchecked]:size-6 data-[state=unchecked]:translate-x-1 data-[state=unchecked]:bg-knob data-[state=unchecked]:shadow-elevation-1',
          'data-[state=checked]:size-6 data-[state=checked]:translate-x-[24px] data-[state=checked]:bg-knob data-[state=checked]:shadow-elevation-1',
        )}
      />
    </SwitchPrimitive.Root>
  )
}

export { Switch }
