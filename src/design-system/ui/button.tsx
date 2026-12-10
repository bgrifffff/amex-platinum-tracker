import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { Slot } from 'radix-ui'
import { cn } from '@/design-system/lib/utils'

/**
 * Material 3 pill buttons on shadcn's Button. Variants are named by emphasis:
 * filled > tonal > outlined > text. One filled button per card, sheet or dialog.
 */
const buttonVariants = cva(
  [
    'relative inline-flex shrink-0 items-center justify-center gap-2 rounded-full font-medium whitespace-nowrap select-none',
    'transition-[background-color,color,box-shadow] duration-150 ease-standard outline-none',
    'focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-surface',
    'disabled:pointer-events-none disabled:opacity-40',
    '[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*=size-])]:size-[18px]',
  ],
  {
    variants: {
      variant: {
        filled: 'bg-primary text-on-primary hover:bg-primary-hover hover:shadow-elevation-1',
        tonal: 'bg-primary-container text-on-primary-container hover:bg-primary-container-hover active:bg-primary-container-pressed',
        outlined: 'border border-outline bg-transparent text-primary-text hover:bg-primary-text/8',
        text: 'bg-transparent text-primary-text hover:bg-primary-text/8',
      },
      tone: {
        default: '',
        danger: '',
        neutral: '',
      },
      size: {
        small: 'h-8 px-3 text-label pointer-coarse:h-10',
        medium: 'h-9 px-4 text-body pointer-coarse:h-10',
        large: 'h-10 px-6 text-body',
        icon: 'size-10 p-0 [&_svg:not([class*=size-])]:size-5',
      },
    },
    compoundVariants: [
      { variant: 'filled', tone: 'danger', className: 'bg-error text-surface-lowest hover:bg-error/90' },
      { variant: ['text', 'outlined'], tone: 'danger', className: 'text-error hover:bg-error/8' },
      { variant: 'tonal', tone: 'danger', className: 'bg-error-container text-error hover:bg-error-container/80' },
      { variant: ['text', 'outlined'], tone: 'neutral', className: 'text-text-secondary hover:bg-text/8 hover:text-text' },
      { variant: 'tonal', tone: 'neutral', className: 'bg-surface-high text-text hover:bg-surface-hover' },
    ],
    defaultVariants: { variant: 'filled', tone: 'default', size: 'medium' },
  },
)

type ButtonProps = React.ComponentPropsWithoutRef<'button'> & VariantProps<typeof buttonVariants> & {
  asChild?: boolean
  /** Shows a spinner and disables the button while an action runs. */
  loading?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant, tone, size, asChild = false, loading, disabled, children, ...props }, ref,
) {
  const Comp = asChild ? Slot.Root : 'button'
  return (
    <Comp
      ref={ref}
      data-slot="button"
      className={cn(buttonVariants({ variant, tone, size }), className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading && !asChild ? (
        <>
          <span className="absolute inset-0 flex items-center justify-center" aria-hidden>
            <span className="size-4 animate-spin rounded-full border-2 border-current border-r-transparent" />
          </span>
          <span className="invisible contents">{children}</span>
        </>
      ) : children}
    </Comp>
  )
})

export { Button, buttonVariants, type ButtonProps }
