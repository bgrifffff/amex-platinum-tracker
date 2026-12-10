/**
 * The Platinum Benefits design system. Import from here, not from the files inside.
 * Rules for choosing between these live in DESIGN.md at the repo root.
 *
 * Built on shadcn/ui (Radix primitives plus Tailwind), restyled to Material 3, with every
 * value coming from the tokens in ./tokens. Import ./globals.css once at the app root.
 */
export { cn } from './lib/utils'

// Layout and display
export { ThemeProvider, type ThemeProviderProps } from './components/ThemeProvider'
export { Surface, type SurfaceProps } from './components/Surface'
export { SectionHeader, type SectionHeaderProps } from './components/SectionHeader'
export { Chip, type ChipProps, type ChipTone } from './components/Chip'
export { Count, type CountProps } from './components/Count'
export { Meter, type MeterProps } from './components/Meter'
export { StatTile, StatTiles, type StatTileProps, type StatTilesProps } from './components/StatTile'
export { List, ListRow, type ListProps, type ListRowProps } from './components/List'
export { Banner, BannerRow, type BannerProps } from './components/Banner'
export { Snackbar, type SnackbarProps } from './components/Snackbar'
export { Field, type FieldProps } from './components/Field'
export { Sheet, type SheetProps } from './components/Sheet'

// Controls (shadcn, restyled)
export { Button, buttonVariants, type ButtonProps } from './components/Button'
export { Input, InputWithPrefix } from './ui/input'
export { Switch } from './ui/switch'
export { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from './ui/select'
export { SegmentedButton, SegmentedButtonItem } from './ui/segmented'
export { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from './ui/dropdown-menu'
export { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle, DialogTrigger } from './ui/dialog'
export {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogTitle, AlertDialogTrigger,
} from './ui/alert-dialog'
export { NavList, NavTrigger, Tabs, TabsContent } from './ui/tabs'
