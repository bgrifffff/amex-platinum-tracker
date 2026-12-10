import type { ReactNode } from 'react'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from '../ui/dialog'

export interface SheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  /** One or two sentences under the title. */
  description?: ReactNode
  children?: ReactNode
  /** The main action, usually a filled "Done". Sits on the right. */
  primaryAction: ReactNode
  /** An optional text button on the left, like "Reset to default". */
  secondaryAction?: ReactNode
  /** Where focus goes when the sheet closes. Pass the element that opened it. */
  returnFocusTo?: HTMLElement | null
}

/**
 * A dialog for editing one thing. Centered on wide screens, docked to the bottom on
 * phones. Edits apply as you make them and the caller offers Undo after it closes,
 * so a sheet never has a Cancel button.
 */
export function Sheet({
  open, onOpenChange, title, description, children, primaryAction, secondaryAction, returnFocusTo,
}: SheetProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        // Radix warns about a missing description unless told there is none on purpose.
        {...(description ? {} : { 'aria-describedby': undefined })}
        onCloseAutoFocus={(e) => {
          if (returnFocusTo) { e.preventDefault(); returnFocusTo.focus() }
        }}
      >
        <DialogTitle>{title}</DialogTitle>
        {description ? <DialogDescription>{description}</DialogDescription> : null}
        {children}
        <DialogFooter>
          {secondaryAction && <span className="mr-auto">{secondaryAction}</span>}
          {primaryAction}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
