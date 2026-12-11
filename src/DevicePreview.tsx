import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowRight, FoldHorizontal, Shapes, UnfoldHorizontal } from 'lucide-react'
import { cn } from './design-system/lib/utils'
import { StippleBackground } from './components/StippleBackground'
import { SegmentedButton, SegmentedButtonItem } from './design-system/ui/segmented'

/**
 * Demo build only, on a desktop: shows the app inside a device frame at that device's
 * real screen size, with a switcher for the newest iPhone, the iPhone Duo (folded or
 * open) and an iPad. The app itself runs in an iframe of this same page, so it lays out
 * exactly as it would on that screen.
 *
 * Sizes are in CSS pixels (points), taken from Xcode's simulator device specs
 * (CoreSimulator DeviceTypes, capabilities.plist): pixel size divided by screen scale,
 * with each screen's corner radii.
 */

interface Screen {
  w: number
  h: number
  /** Corner radii: top left, top right, bottom right, bottom left. */
  r: [number, number, number, number]
  bezel: number
  /** A vertical fold down the middle of the screen. */
  fold?: boolean
}

const DEVICES = {
  iphone: { label: 'iPhone 18 Pro', screen: { w: 402, h: 874, r: [62, 62, 62, 62], bezel: 12 } },
  duo: { label: 'iPhone Duo', screen: { w: 466, h: 678, r: [8, 59, 59, 8], bezel: 12 } },
  ipad: { label: 'iPad Pro 11-inch', screen: { w: 834, h: 1210, r: [30, 30, 30, 30], bezel: 22 } },
} satisfies Record<string, { label: string; screen: Screen }>

/** The Duo's large inner screen, open: landscape, with the fold down the middle. */
const DUO_OPEN: Screen = { w: 951, h: 669, r: [55, 55, 55, 55], bezel: 12, fold: true }

type DeviceId = keyof typeof DEVICES
const KEY = 'amex-platinum-tracker.preview-device'

/** Remembers the device, not the Duo's posture: the Duo always starts closed. */
function saved(): DeviceId {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? '{}') as { device?: string }
    return v.device && v.device in DEVICES ? (v.device as DeviceId) : 'iphone'
  } catch {
    return 'iphone'
  }
}

function useWindowSize() {
  const [size, setSize] = useState({ w: window.innerWidth, h: window.innerHeight })
  useEffect(() => {
    const on = () => setSize({ w: window.innerWidth, h: window.innerHeight })
    window.addEventListener('resize', on)
    return () => window.removeEventListener('resize', on)
  }, [])
  return size
}

const TOOLBAR = 88
/** Room under the device for the Duo's open and close button. */
const BELOW = 72
const MARGIN = 32

export function DevicePreview() {
  const [device, setDevice] = useState(saved)
  const [open, setOpen] = useState(false)
  const win = useWindowSize()
  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify({ device })) } catch { /* storage blocked */ }
  }, [device])

  const screen: Screen = device === 'duo' && open ? DUO_OPEN : DEVICES[device].screen
  const outerW = screen.w + screen.bezel * 2
  const outerH = screen.h + screen.bezel * 2
  // Shrink the whole device to fit the window, never enlarge it.
  const scale = Math.min(1, (win.w - MARGIN * 2) / outerW, (win.h - TOOLBAR - (device === 'duo' ? BELOW : 0) - MARGIN * 2) / outerH)
  const radius = (r: number) => `${r + screen.bezel}px`
  const [tl, tr, br, bl] = screen.r

  return (
    <div className="fixed inset-0 flex flex-col items-center text-text">
      <StippleBackground />
      <DesignSystemLink />
      <div className="mt-6">
        <DevicePicker value={device} onChange={(v) => {
          if (v === 'full') location.href = '?frame=1'
          else { setDevice(v); setOpen(false) }
        }} />
      </div>

      <div className="flex flex-1 flex-col items-center justify-center gap-6">
        {/* Holds the scaled size in the layout, so the device stays centered. */}
        <div style={{ width: outerW * scale, height: outerH * scale }}>
          <div
            className="origin-top-left transition-[width,height,border-radius] duration-500 ease-[cubic-bezier(0.2,0,0,1)]"
            style={{
              width: outerW,
              height: outerH,
              transform: `scale(${scale})`,
              padding: screen.bezel,
              borderRadius: `${radius(tl)} ${radius(tr)} ${radius(br)} ${radius(bl)}`,
              background: 'var(--ds-palette-pink-navy)',
              boxShadow: '0 40px 80px -30px var(--ds-color-glass-shadow), inset 0 0 0 2px color-mix(in oklab, var(--ds-palette-pink-paper) 14%, transparent)',
            }}
          >
            <div className="relative h-full w-full overflow-hidden"
              style={{ borderRadius: `${tl}px ${tr}px ${br}px ${bl}px` }}>
              <iframe
                title={`Platinum Benefits on ${DEVICES[device].label}${device === 'duo' ? (open ? ', open' : ', folded') : ''}`}
                src="?frame=1"
                className="block h-full w-full border-0"
              />
              {screen.fold && (
                <div aria-hidden className="pointer-events-none absolute inset-y-0 left-1/2 w-6 -translate-x-1/2"
                  style={{ background: 'linear-gradient(90deg, transparent, color-mix(in oklab, var(--ds-palette-pink-navy) 12%, transparent), transparent)' }} />
              )}
            </div>
          </div>
        </div>
        {device === 'duo' && (
          <button type="button" onClick={() => setOpen((o) => !o)} aria-pressed={open}
            className={PILL}>
            {open ? <FoldHorizontal className="size-4" aria-hidden /> : <UnfoldHorizontal className="size-4" aria-hidden />}
            {open ? 'Close the Duo' : 'Open the Duo'}
          </button>
        )}
      </div>
    </div>
  )
}

/** The demo's glass pill, shared by the Duo button and the links in the corner. */
const PILL = 'glass inline-flex h-11 items-center gap-2 rounded-full px-5 text-label font-medium text-text hover:brightness-105 focus-visible:ring-2 focus-visible:ring-ring outline-none'

/** Opens the design system page: Storybook under a bar that leads back to the demo. */
function DesignSystemLink() {
  return (
    <a href="?design-system"
      className={cn(PILL, 'fixed right-6 top-6 z-50')}>
      <Shapes className="size-4" aria-hidden />
      Design system
      <ArrowRight className="size-4 text-text-secondary" aria-hidden />
    </a>
  )
}

/**
 * The device pill: the three devices plus Full screen, one choice always on. Wide enough
 * that the longest label, "iPad Pro 11-inch", fits its equal quarter.
 */
function DevicePicker({ value, onChange }: { value: DeviceId | 'full'; onChange: (v: DeviceId | 'full') => void }) {
  return (
    <div className="glass rounded-full p-2">
      <SegmentedButton aria-label="Preview device" value={value} className="w-[576px]"
        onValueChange={(v) => onChange(v as DeviceId | 'full')}>
        {(Object.keys(DEVICES) as DeviceId[]).map((id) => (
          <SegmentedButtonItem key={id} value={id} className="whitespace-nowrap">{DEVICES[id].label}</SegmentedButtonItem>
        ))}
        <SegmentedButtonItem value="full" className="whitespace-nowrap">Full screen</SegmentedButtonItem>
      </SegmentedButton>
    </div>
  )
}

/**
 * Full screen is the app alone in the tab, so the device pill stays pinned to the top:
 * picking a device goes back to the preview on that device.
 */
export function FullScreenBar() {
  useEffect(() => {
    document.documentElement.classList.add('has-device-bar')
    return () => document.documentElement.classList.remove('has-device-bar')
  }, [])
  return (
    <div className="fixed inset-x-0 top-4 z-50 flex justify-center">
      <DesignSystemLink />
      <DevicePicker value="full" onChange={(v) => {
        if (v === 'full') return
        try { localStorage.setItem(KEY, JSON.stringify({ device: v })) } catch { /* storage blocked */ }
        location.href = './'
      }} />
    </div>
  )
}

/**
 * The design system page: the app's Storybook, built into the demo at ./storybook/, under a
 * bar on the demo's own moving background with a button back to the devices.
 */
export function DesignSystemView() {
  return (
    <div className="fixed inset-0 flex flex-col text-text">
      <StippleBackground />
      <header className="flex h-[76px] shrink-0 items-center gap-4 px-6">
        <a href="./" className={PILL}>
          <ArrowLeft className="size-4" aria-hidden />
          Back to the demo
        </a>
        <h1 className="text-title-md font-medium">Platinum Benefits design system</h1>
      </header>
      <iframe title="Platinum Benefits design system" src="./storybook/" className="block w-full flex-1 border-0" />
    </div>
  )
}
