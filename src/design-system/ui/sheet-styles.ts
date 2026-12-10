/**
 * Shared by Dialog and AlertDialog: centered on wide screens, docked to the bottom with a
 * drag handle under 600px, as Material 3 bottom sheets are.
 */
export const overlayClass = 'fixed inset-0 z-50 bg-black/40 animate-fade-in'

export const sheetClass = [
  'fixed z-50 flex flex-col bg-surface-popover text-text outline-none',
  // phones: bottom sheet
  'inset-x-0 bottom-0 max-h-[90dvh] overflow-y-auto rounded-t-xl px-6 pt-3 pb-[calc(24px+env(safe-area-inset-bottom))] animate-sheet-up',
  "before:mx-auto before:mb-4 before:block before:h-1 before:w-8 before:rounded-full before:bg-outline/40 before:content-['']",
  // wider: centered dialog
  'min-[601px]:inset-auto min-[601px]:top-1/2 min-[601px]:left-1/2 min-[601px]:w-[calc(100%-48px)] min-[601px]:max-w-[440px]',
  'min-[601px]:-translate-x-1/2 min-[601px]:-translate-y-1/2 min-[601px]:rounded-xl min-[601px]:p-6 min-[601px]:animate-dialog-in',
  'min-[601px]:before:hidden',
].join(' ')

export const titleClass = 'm-0 mb-1 text-title-lg font-medium'
export const descriptionClass = 'm-0 mb-5 text-body text-text-secondary'
export const footerClass = 'mt-6 flex items-center justify-end gap-2'
