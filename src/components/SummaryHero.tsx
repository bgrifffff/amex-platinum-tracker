import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { fmtMoney } from '../periods'
import { motionDuration } from '../design-system/lib/utils'

const reduceMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Counts from the last shown value to `target`, easing out, over the reveal token: the same
 * span the ring takes to draw, so the number and the ring land together.
 */
function useCountUp(target: number) {
  const [ms] = useState(() => motionDuration('--ds-motion-duration-reveal', 1200))
  const [shown, setShown] = useState(reduceMotion() ? target : 0)
  const from = useRef(shown)
  useEffect(() => {
    if (reduceMotion()) { setShown(target); from.current = target; return }
    const start = performance.now()
    const a = from.current
    let raf = 0
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / ms)
      const v = a + (target - a) * (1 - Math.pow(1 - p, 3))
      setShown(v)
      from.current = v
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, ms])
  return shown
}

/**
 * A ring that fills lilac to lavender toward the fee, like the dial in the reference, with a
 * white knob at its end. It stays in the theme's pinks when full, and only gains a glow.
 */
function FeeRing({ pct, valueNow, size, stroke, label, boxStyle, className, children }:
  { pct: number; valueNow?: number; size: number; stroke: number; label?: string; boxStyle?: CSSProperties; className?: string; children?: ReactNode }) {
  const id = useId()
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  // `pct` already arrives animating, from the same count-up that drives the figure beside
  // this, so the arc takes no transition of its own: one clock moves the number, the
  // percentage and the arc together. `valueNow` is the settled value, so a screen reader is
  // told where the ring ends up rather than read a number mid-climb.
  const done = pct >= 100
  const a11y = label
    ? { role: 'progressbar', 'aria-valuenow': Math.round(valueNow ?? pct), 'aria-valuemin': 0, 'aria-valuemax': 100, 'aria-label': label }
    : { 'aria-hidden': true }
  return (
    <div className={`relative shrink-0${className ? ` ${className}` : ''}`}
      style={boxStyle ?? { width: size, height: size }} {...a11y}>
      <svg width="100%" height="100%" viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="var(--ds-color-ring-start)" />
            <stop offset="55%" stopColor="var(--ds-color-ring-mid)" />
            <stop offset="100%" stopColor="var(--ds-color-ring-end)" />
          </linearGradient>
        </defs>
        {/* A frosted disc inside the ring, like the dial's face. */}
        <circle cx={size / 2} cy={size / 2} r={r - stroke * 1.2} fill="var(--ds-color-surface-high)"
          style={{ opacity: 'calc(1 - var(--p, 0))' }} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke}
          stroke="var(--ds-color-surface-high)" />
        {/* Folded to 40px, the arc thickens to fill its track so the progress still reads. */}
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeLinecap="round"
          style={{ strokeWidth: `calc(${stroke}px * (0.5 + 0.5 * var(--p, 0)))` }}
          stroke={`url(#${id})`} strokeDasharray={c}
          strokeDashoffset={c * (1 - Math.min(100, pct) / 100)}
          className={done ? 'hero-ring-glow' : undefined} />
        {/* The knob rides the end of the arc: it starts at the top and turns with the fill. */}
        <g style={{ transformOrigin: 'center', transform: `rotate(${Math.min(100, pct) * 3.6}deg)` }}>
          <circle cx={size - stroke / 2} cy={size / 2} r={stroke * 0.55} fill="var(--ds-color-knob)"
            style={{ filter: 'drop-shadow(0 1px 3px var(--ds-color-glass-shadow))', opacity: 'clamp(0, 1 - var(--p, 0) * 2, 1)' }} />
        </g>
      </svg>
      {children && <div className="absolute inset-0 flex flex-col items-center justify-center">{children}</div>}
    </div>
  )
}

export interface SummaryHeroProps {
  openCount: number
  used: number
  fee: number
}

/** Height of the condensed pill, and how far from the top of the screen it pins. */
const PILL_H = 60
const PIN_TOP = 12

/** `var(--p)` eased between two lengths: `lerp('24px', '10px')`. */
const lerp = (a: string, b: string) => `calc(${a} + (${b} - ${a}) * var(--p))`
/** Visible only while the card is full: gone by the first third of the fold. */
const fadeOut = 'clamp(0, 1 - var(--p) * 3, 1)'
/** Appears over the last part of the fold. */
const fadeIn = 'clamp(0, (var(--p) - 0.55) * 2.5, 1)'

/**
 * The summary at the top of the Now view, a frosted glass card. It is one
 * card the whole way: as you scroll, its top pins near the top of the screen and its bottom
 * follows the page up, so the card itself squeezes into a pill that keeps the amount and
 * the fee ring. `--p` runs from 0 (full card) to 1 (pill) and drives every size in it.
 */
export function SummaryHero({ openCount, used, fee }: SummaryHeroProps) {
  const amount = useCountUp(used)
  // The ring and both percentages read off the counting figure, not the target, so nothing
  // in the card shows a number the others haven't reached yet. `settled` is where it lands.
  const pct = Math.min(100, (amount / Math.max(1, fee)) * 100)
  const settled = Math.min(100, (used / Math.max(1, fee)) * 100)
  const covered = used >= fee

  /**
   * The one moment this card gets: the half second the ring closes on itself. It fires on
   * the crossing only, so a visit that opens already covered is not met with a flourish for
   * something she did last week. The ring keeps its glow either way; this is the arrival.
   */
  const [sealing, setSealing] = useState(false)
  const wasCovered = useRef(covered)
  useEffect(() => {
    const crossed = covered && !wasCovered.current
    wasCovered.current = covered
    if (!crossed) return
    setSealing(true)
    const id = setTimeout(() => setSealing(false), motionDuration('--ds-motion-duration-emphasis', 500))
    return () => clearTimeout(id)
  }, [covered])
  const toGo = covered ? `Covered, ${fmtMoney(used - fee)} to spare` : `${fmtMoney(fee - used)} to go`

  const spacer = useRef<HTMLDivElement>(null)
  const card = useRef<HTMLElement>(null)
  const inner = useRef<HTMLDivElement>(null)
  const [fullH, setFullH] = useState(0)

  // The full card's natural height: the space it keeps in the page the whole time,
  // so the list below never jumps while the card folds.
  useLayoutEffect(() => {
    const el = inner.current
    if (!el) return
    const measure = () => { if ((card.current?.style.getPropertyValue('--p') ?? '0') === '0') setFullH(el.offsetHeight) }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  useEffect(() => {
    if (!fullH) return
    let raf = 0
    const update = () => {
      raf = 0
      const top = spacer.current?.getBoundingClientRect().top ?? 0
      const p = Math.min(1, Math.max(0, (PIN_TOP - top) / (fullH - PILL_H)))
      const c = card.current
      if (!c) return
      c.style.setProperty('--p', p === 0 ? '0' : p.toFixed(4))
      const h = fullH - (fullH - PILL_H) * p
      c.style.height = `${h}px`
      // Net zero space: whatever height the card gives up, its margin hands back, so the
      // list below stays exactly where the full card left it.
      c.style.marginBottom = `${fullH - h}px`
      // Pull the card up over its placeholder, including any flex gap the parent puts between them.
      // (No wrapper: a sticky element only sticks within its parent, and this one must stick all page.)
      const gap = parseFloat(getComputedStyle(c.parentElement ?? c).rowGap) || 0
      c.style.marginTop = `${-(fullH + gap)}px`
    }
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update) }
    update()
    addEventListener('scroll', onScroll, { passive: true })
    addEventListener('resize', onScroll)
    return () => { removeEventListener('scroll', onScroll); removeEventListener('resize', onScroll); cancelAnimationFrame(raf) }
  }, [fullH])

  const ringBox: CSSProperties = { width: 'var(--ring)', height: 'var(--ring)' }

  return (
    <>
      {/* Holds the full card's place in the page. It sits before the card so its position
          never depends on how far the card has folded. */}
      <div ref={spacer} aria-hidden style={{ height: fullH }} />
      <section ref={card} aria-label="Summary"
        className="glass hero-glass sticky z-30 mx-auto overflow-hidden"
        style={{
          '--p': 0,
          top: PIN_TOP,
          height: fullH || undefined,
          width: `calc(100% - max(0px, 100% - 600px) * var(--p))`,
          borderRadius: lerp('24px', `${PILL_H / 2}px`),
          // Glass while it's a card. As it folds over the list, it turns into an opaque
          // blush-to-lilac gradient, so the pill has color and rows can't show through it.
          // The gradient is the card's own background, so its rounded edge stays clean.
          '--fill': 'clamp(0%, (var(--p) - 0.2) * 125%, 100%)',
          background: 'linear-gradient(100deg, color-mix(in oklab, var(--ds-color-pill-start) var(--fill), var(--ds-color-surface-card)), color-mix(in oklab, var(--ds-color-pill-end) var(--fill), var(--ds-color-surface-card)))',
          // The white inner glow belongs to the glass card and fades out as it folds; a lilac
          // glow gathers under the pill instead.
          boxShadow: 'inset 0 0 18px color-mix(in oklab, var(--ds-color-glass-glow) calc(100% - var(--fill)), transparent), inset 0 1px 3px color-mix(in oklab, var(--ds-color-glass-glow-top) calc(100% - var(--fill)), transparent), 0 calc(16px - 6px * var(--p)) 36px -22px var(--ds-color-glass-shadow), 0 10px 28px -12px color-mix(in oklab, var(--ds-color-gear-glow) calc(100% * var(--p)), transparent)',
          '--ring': lerp('var(--ring-full)', '40px'),
        } as CSSProperties}>
        <div ref={inner} style={{ padding: `${lerp('24px', '10px')} ${lerp('24px', '12px')} ${lerp('24px', '10px')} ${lerp('24px', '22px')}` }}>
          <div className="relative flex items-center gap-4">
            <div className="min-w-0 flex-1">
              <div className="overflow-hidden text-body font-medium"
                style={{ opacity: fadeOut, maxHeight: lerp('44px', '0px') }}>Earned back this year</div>
              <div className="num flex items-baseline gap-1.5 whitespace-nowrap font-light tracking-[-0.02em]"
                style={{ fontSize: lerp('var(--ds-type-display-size)', '22px'), lineHeight: 1.15, marginTop: lerp('4px', '0px') }}>
                {fmtMoney(amount)}
                {/* No room for it beside "13% of your fee" on a phone. */}
                <span className="text-body font-normal tracking-normal text-text-secondary max-[520px]:hidden" aria-hidden
                  style={{ opacity: fadeIn }}>earned back</span>
              </div>
              {/* Its own line, so it never runs into the ring on a phone. */}
              <div className="overflow-hidden text-body text-text-secondary"
                style={{ opacity: fadeOut, maxHeight: lerp('44px', '0px') }}>of your {fmtMoney(fee)} fee</div>
              <div className="mt-2 overflow-hidden text-body text-text-secondary"
                style={{ opacity: fadeOut, maxHeight: lerp('120px', '0px'), marginTop: lerp('8px', '0px') }}>
                {openCount === 0 ? 'Every credit is used or skipped.' : null}
              </div>
            </div>
            <div className="text-right leading-tight whitespace-nowrap" aria-hidden
              style={{ opacity: fadeIn, maxWidth: lerp('0px', '160px') }}>
              <div className="num text-body font-medium">{Math.round(pct)}% of your fee</div>
              <div className="num text-label-sm text-text-secondary">{toGo}</div>
            </div>
            <FeeRing pct={pct} valueNow={settled} size={132} stroke={12} boxStyle={ringBox}
              className={sealing ? 'hero-ring-seal' : undefined}
              label={`${Math.round(settled)} percent of the annual fee earned back`}>
              <div className="flex flex-col items-center" style={{ opacity: 'clamp(0, 1 - var(--p) * 2, 1)' }}>
                <span className="num text-title-lg font-light leading-none">{Math.round(pct)}%</span>
              </div>
            </FeeRing>
          </div>

        </div>
      </section>
    </>
  )
}
