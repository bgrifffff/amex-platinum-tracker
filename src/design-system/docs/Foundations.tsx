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
  'title-medium': 'Hotel credit',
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
