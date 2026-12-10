import * as React from 'react'
import { Switch as SwitchPrimitive } from 'radix-ui'
import { cn } from '@/design-system/lib/utils'

/** Material 3 switch: 52 by 32, the thumb grows when on. */
function Switch({ className, ...props }: React.ComponentProps<typeof SwitchPrimitive.Root>) {
  return (
    <SwitchPrimitive.Root
      data-slot="switch"
      className={cn(
        'peer group/switch inline-flex h-8 w-[52px] shrink-0 items-center rounded-full border-2 transition-colors duration-200 outline-none',
        'data-[state=unchecked]:border-outline data-[state=unchecked]:bg-surface-high',
        'data-[state=checked]:border-primary data-[state=checked]:bg-primary',
        'focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface',
        'disabled:pointer-events-none disabled:opacity-40',
        className,
      )}
      {...props}
    >
      <SwitchPrimitive.Thumb
        data-slot="switch-thumb"
        className={cn(
          'pointer-events-none block rounded-full transition-all duration-200 ease-standard',
          'data-[state=unchecked]:size-4 data-[state=unchecked]:translate-x-[6px] data-[state=unchecked]:bg-outline',
          'data-[state=checked]:size-6 data-[state=checked]:translate-x-[22px] data-[state=checked]:bg-on-primary',
        )}
      />
    </SwitchPrimitive.Root>
  )
}

export { Switch }
