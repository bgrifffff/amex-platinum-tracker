import * as React from 'react'
import { Tabs as TabsPrimitive } from 'radix-ui'
import { cn } from '@/design-system/lib/utils'

const Tabs = TabsPrimitive.Root

function TabsContent({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.Content>) {
  return <TabsPrimitive.Content className={cn('outline-none', className)} {...props} />
}

/**
 * The app's top-level navigation. Pill tabs from 601px up; under that it becomes a
 * Material 3 navigation bar fixed to the bottom of the screen, with icons.
 */
function NavList({ className, ...props }: React.ComponentProps<typeof TabsPrimitive.List>) {
  return (
    <TabsPrimitive.List
      className={cn(
        'mb-5 flex gap-2 overflow-x-auto [scrollbar-width:none]',
        'max-[600px]:fixed max-[600px]:inset-x-0 max-[600px]:bottom-0 max-[600px]:z-40 max-[600px]:m-0 max-[600px]:gap-0',
        'max-[600px]:h-[calc(80px+env(safe-area-inset-bottom))] max-[600px]:px-2 max-[600px]:pt-3 max-[600px]:pb-[env(safe-area-inset-bottom)]',
        'max-[600px]:overflow-visible max-[600px]:bg-surface-mid max-[600px]:shadow-[0_-1px_0_var(--ds-color-outline-variant)] dark:max-[600px]:bg-surface-low',
        className,
      )}
      {...props}
    />
  )
}

function NavTrigger({ className, icon, label, badge, ...props }:
  Omit<React.ComponentProps<typeof TabsPrimitive.Trigger>, 'children'> & {
    /** 24px icon, shown only in the phone navigation bar. */
    icon: React.ReactNode
    label: string
    /** Usually a Count. */
    badge?: React.ReactNode
  }) {
  return (
    <TabsPrimitive.Trigger
      className={cn(
        'group relative inline-flex shrink-0 items-center rounded-full outline-none transition-colors',
        // desktop pill
        'h-10 px-[18px] text-body font-medium text-text-secondary shadow-[inset_0_0_0_1px_var(--ds-color-outline-variant)]',
        'hover:bg-surface-high hover:text-text',
        'data-[state=active]:bg-primary-container data-[state=active]:text-on-primary-container data-[state=active]:shadow-none',
        'focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface',
        // phone nav bar item
        'max-[600px]:h-auto max-[600px]:flex-1 max-[600px]:flex-col max-[600px]:items-center max-[600px]:gap-1 max-[600px]:self-start max-[600px]:p-0',
        'max-[600px]:text-label max-[600px]:shadow-none max-[600px]:hover:bg-transparent',
        'max-[600px]:data-[state=active]:bg-transparent max-[600px]:data-[state=active]:text-text',
        'max-[600px]:focus-visible:ring-0',
        className,
      )}
      {...props}
    >
      <span className={cn(
        'hidden max-[600px]:flex h-8 w-16 items-center justify-center rounded-full transition-colors duration-medium',
        'group-data-[state=active]:bg-primary-container group-data-[state=active]:text-on-primary-container',
        'group-focus-visible:ring-2 group-focus-visible:ring-brand',
      )}>{icon}</span>
      <span>{label}</span>
      {badge && <span className="ml-2 max-[600px]:absolute max-[600px]:-top-1 max-[600px]:left-[calc(50%+8px)] max-[600px]:ml-0">{badge}</span>}
    </TabsPrimitive.Trigger>
  )
}

export { NavList, NavTrigger, Tabs, TabsContent }
