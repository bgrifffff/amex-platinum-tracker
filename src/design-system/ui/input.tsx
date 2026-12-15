import * as React from 'react'
import { cn } from '@/design-system/lib/utils'

/** Frosted text field body: a glass well that turns solid and rings lavender on focus. Pair it with Field for the label. */
const Input = React.forwardRef<HTMLInputElement, React.ComponentPropsWithoutRef<'input'>>(function Input(
  { className, type, ...props }, ref,
) {
  return (
    <input
      ref={ref}
      type={type}
      data-slot="input"
      className={cn(
        'h-10 w-full min-w-0 rounded-md bg-surface-high px-3 text-body text-text outline-none',
        'transition-[background-color,box-shadow] duration-short placeholder:text-text-secondary',
        'hover:bg-surface-hover focus-visible:bg-surface-lowest focus-visible:ring-2 focus-visible:ring-brand',
        'disabled:pointer-events-none disabled:opacity-40',
        'aria-invalid:ring-2 aria-invalid:ring-error',
        '[&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none [-moz-appearance:textfield]',
        className,
      )}
      {...props}
    />
  )
})

/** An Input with a fixed prefix such as "$". */
const InputWithPrefix = React.forwardRef<HTMLInputElement, React.ComponentPropsWithoutRef<'input'> & { prefix: string }>(function InputWithPrefix(
  { prefix, className, ...props }, ref,
) {
  return (
    <div className={cn('relative', className)}>
      <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-body text-text-secondary" aria-hidden>
        {prefix}
      </span>
      <Input ref={ref} className="pl-7" {...props} />
    </div>
  )
})

export { Input, InputWithPrefix }
