import { useState } from 'react'
import light from '../tokens/light.tokens.json'
import primitives from '../tokens/primitives.tokens.json'
import { ThemeProvider } from '../components/ThemeProvider'

type Token = { $value: unknown; $description?: string }

function entries(group: Record<string, unknown>): [string, Token][] {
  return Object.entries(group).filter(([k]) => !k.startsWith('$')) as [string, Token][]
}

function Swatch({ name, description }: { name: string; description?: string }) {
  return (
    <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', padding: '8px 0' }}>
      <div style={{
        width: 48, height: 48, flexShrink: 0, borderRadius: 12,
        background: `var(--ds-color-${name})`,
        boxShadow: 'inset 0 0 0 1px var(--ds-color-outline-variant)',
      }} />
      <div>
        <code style={{ fontSize: 13 }}>--ds-color-{name}</code>
        <div className="text-body-sm text-text-secondary" style={{ marginTop: 2 }}>{description}</div>
      </div>
    </div>
  )
}

function Column({ appearance }: { appearance: 'light' | 'dark' }) {
  return (
    <ThemeProvider appearance={appearance} root={false}>
      <div style={{ padding: 20, borderRadius: 16, background: 'var(--ds-color-surface)', color: 'var(--ds-color-text)' }}>
        <div className="text-title-md font-medium" style={{ marginBottom: 8 }}>{appearance === 'light' ? 'Light' : 'Dark'}</div>
        {entries(light.color).map(([name, t]) => <Swatch key={name} name={name} description={t.$description} />)}
      </div>
    </ThemeProvider>
  )
}

/** Every semantic color, in both modes, with its usage note from the token file. */
export function ColorTokens() {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 16 }}>
      <Column appearance="light" />
      <Column appearance="dark" />
    </div>
  )
}

const ROLE_SAMPLE: Record<string, string> = {
  display: '$880',
  'title-large': 'Platinum Benefits',
  'title-medium': 'Lodging credit',
  'body-medium': 'Amex pays these only after you enroll in the Amex app.',
  'body-small': 'Every six months, Jul to Dec 2026',
  'label-medium': '21 days left',
  'label-small': 'Q4',
}

/** The type scale, rendered from the token file. */
export function TypeScale() {
  const weightFor = (role: string) => (role.startsWith('title') || role.startsWith('label') || role === 'display' ? 500 : 400)
  return (
    <>
      <div style={{ padding: 8 }}>
        {entries(primitives.type).map(([role, t]) => {
          const g = t as unknown as Record<string, Token>
          return (
            <div key={role} style={{ display: 'flex', gap: 24, alignItems: 'baseline', padding: '12px 0', borderBottom: '1px solid var(--ds-color-outline-variant)' }}>
              <div style={{ width: 160, flexShrink: 0 }}>
                <code style={{ fontSize: 13 }}>{role}</code>
                <div className="text-body-sm text-text-secondary">{String(g.size.$value)} / {String(g['line-height'].$value)}</div>
              </div>
              <div>
                <div style={{
                  fontSize: `var(--ds-type-${role}-size)`, lineHeight: `var(--ds-type-${role}-line-height)`,
                  fontWeight: weightFor(role),
                }}>{ROLE_SAMPLE[role] ?? role}</div>
                <div className="text-body-sm text-text-secondary" style={{ marginTop: 4 }}>{g.size.$description}</div>
              </div>
            </div>
          )
        })}
      </div>
    </>
  )
}

/** Spacing steps and corner radii. */
export function SpaceAndRadius() {
  return (
    <>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 32, padding: 8 }}>
        <div>
          <div className="text-title-md font-medium" style={{ marginBottom: 12 }}>Space</div>
          {entries(primitives.space).map(([step, t]) => (
            <div key={step} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '6px 0' }}>
              <code style={{ width: 120, fontSize: 13 }}>--ds-space-{step}</code>
              <div style={{ width: `var(--ds-space-${step})`, height: 16, borderRadius: 4, background: 'var(--ds-color-brand)' }} />
              <span className="text-body-sm text-text-secondary">{String(t.$value)}</span>
            </div>
          ))}
        </div>
        <div>
          <div className="text-title-md font-medium" style={{ marginBottom: 12 }}>Radius</div>
          {entries(primitives.radius).map(([name, t]) => (
            <div key={name} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '6px 0' }}>
              <div style={{ width: 56, height: 40, borderRadius: `var(--ds-radius-${name})`, background: 'var(--ds-color-primary-container)', flexShrink: 0 }} />
              <div>
                <code style={{ fontSize: 13 }}>--ds-radius-{name}</code> <span className="text-body-sm text-text-secondary">{String(t.$value)}</span>
                <div className="text-body-sm text-text-secondary">{t.$description}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  )
}

const PLAY = 'inline-flex h-9 items-center rounded-full bg-surface-high px-4 text-label font-medium text-text hover:bg-surface-hover'

/** One rail the dot crosses, so a duration or an easing can be watched rather than read. */
function Track({ on, duration, easing }: { on: boolean; duration: string; easing: string }) {
  return (
    <div style={{
      position: 'relative', height: 24, flex: 1, minWidth: 160,
      borderRadius: 999, background: 'var(--ds-color-surface-high)',
    }}>
      <div style={{
        position: 'absolute', top: 4, width: 16, height: 16, borderRadius: 999,
        background: 'var(--ds-color-brand)',
        left: on ? 'calc(100% - 20px)' : '4px',
        transition: `left ${duration} ${easing}`,
      }} />
    </div>
  )
}

/**
 * The motion scale, played rather than listed: press Play and every duration runs at once,
 * so the steps are a comparison instead of five numbers. The easings run at the same length
 * as each other, which is the only way to see what separates them.
 */
export function MotionScale() {
  const [on, setOn] = useState(false)
  const durations = entries(primitives.motion.duration as unknown as Record<string, unknown>)
  const easings = entries(primitives.motion.easing as unknown as Record<string, unknown>)
  const row = { display: 'flex', alignItems: 'center', gap: 16, padding: '10px 0' } as const
  const meta = { width: 230, flexShrink: 0 } as const

  return (
    <div style={{ padding: 8 }}>
      <button type="button" className={PLAY} onClick={() => setOn((v) => !v)}>
        {on ? 'Send them back' : 'Play'}
      </button>

      <div className="text-title-md font-medium" style={{ margin: '28px 0 4px' }}>Duration</div>
      {durations.map(([name, t]) => (
        <div key={name} style={row}>
          <div style={meta}>
            <code style={{ fontSize: 13 }}>duration-{name}</code>{' '}
            <span className="text-body-sm text-text-secondary">{String(t.$value)}</span>
            <div className="text-body-sm text-text-secondary">{t.$description}</div>
          </div>
          <Track on={on} duration={`var(--ds-motion-duration-${name})`}
            easing="var(--ds-motion-easing-standard)" />
        </div>
      ))}

      <div className="text-title-md font-medium" style={{ margin: '28px 0 4px' }}>Easing</div>
      {easings.map(([name, t]) => (
        <div key={name} style={row}>
          <div style={meta}>
            <code style={{ fontSize: 13 }}>ease-{name}</code>
            <div className="text-body-sm text-text-secondary" style={{ marginTop: 2 }}>
              cubic-bezier({(t.$value as number[]).join(', ')})
            </div>
            <div className="text-body-sm text-text-secondary">{t.$description}</div>
          </div>
          <Track on={on} duration="var(--ds-motion-duration-emphasis)"
            easing={`var(--ds-motion-easing-${name})`} />
        </div>
      ))}

      <p className="text-body-sm text-text-secondary" style={{ marginTop: 24 }}>
        Nothing moves here if your system asks for reduced motion: one global rule cuts every
        animation and transition to 0.01ms. That is the reason motion can emphasize a change
        but can never be the only thing that reports one.
      </p>
    </div>
  )
}
