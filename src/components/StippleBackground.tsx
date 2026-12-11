import { useEffect, useRef } from 'react'

/**
 * The page background, alive: the reference scene's magenta wash, lilac sphere, pearl sphere
 * and violet glow drift and fold slowly, as a smooth gradient with no grain.
 * Colors come from the theme tokens at runtime, so light and dark both work and no color is
 * written here. The CSS scene on body::before stays underneath as the fallback, and is what
 * shows with reduced motion or without WebGL.
 */

const TOKENS = [
  'scene-top', 'scene-mid', 'scene-bottom', 'orb-core', 'orb-edge', 'orb-rim', 'pearl-hi', 'pearl-body', 'glow-violet',
] as const

const VERT = `
attribute vec2 p;
void main() { gl_Position = vec4(p, 0.0, 1.0); }
`

const FRAG = `
precision highp float;
uniform vec2 res;
uniform float t;
uniform vec3 c[9];

float hash(vec2 q) { return fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453); }
float noise(vec2 q) {
  vec2 i = floor(q), f = fract(q);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 q) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { v += a * noise(q); q *= 2.03; a *= 0.5; }
  return v;
}
// A soft sphere: 1 at the center, fading to 0 past the radius.
float blob(vec2 uv, vec2 at, float r) { return smoothstep(r, r * 0.15, length(uv - at)); }

void main() {
  vec2 uv = gl_FragCoord.xy / res;           // 0..1, y up
  float aspect = res.x / res.y;
  vec2 q = vec2(uv.x * aspect, uv.y);

  // Fold the space slowly so the gradient bends like fabric.
  vec2 warp = vec2(fbm(q * 1.4 + vec2(t * 0.05, -t * 0.04)), fbm(q * 1.4 + vec2(-t * 0.03, t * 0.05) + 7.3));
  vec2 w = q + (warp - 0.5) * 0.45;

  // The wash, top to bottom, as in the reference.
  float y = clamp(1.0 - w.y, 0.0, 1.0);
  vec3 col = mix(c[0], c[1], smoothstep(0.0, 0.6, y));
  col = mix(col, c[2], smoothstep(0.55, 1.0, y));

  // The lilac sphere drifts around the top right, with its bright rim.
  vec2 orbAt = vec2(aspect * (0.82 + 0.04 * sin(t * 0.11)), 1.02 + 0.03 * cos(t * 0.09));
  float orbR = 0.5;
  float d = length(w - orbAt) / orbR;
  vec3 orb = mix(c[3], c[4], smoothstep(0.35, 0.85, d));
  orb = mix(orb, c[5], smoothstep(0.86, 0.97, d));
  col = mix(col, orb, smoothstep(1.0, 0.97, d));

  // The pearl sphere drifts at the bottom right.
  vec2 pearlAt = vec2(aspect * (1.02 + 0.03 * cos(t * 0.08)), 0.12 + 0.04 * sin(t * 0.1));
  float dp = length(w - pearlAt) / 0.36;
  vec3 pearl = mix(c[6], c[7], smoothstep(0.1, 0.9, dp));
  col = mix(col, pearl, smoothstep(1.0, 0.94, dp));

  // A violet glow wandering along the bottom.
  col = mix(col, c[8], 0.75 * blob(w, vec2(aspect * (0.6 + 0.12 * sin(t * 0.07)), -0.08), 0.55));

  // A dither too faint to see, so the soft gradient doesn't band into stripes.
  col += (hash(gl_FragCoord.xy) - 0.5) / 255.0;

  gl_FragColor = vec4(col, 1.0);
}
`

function readColors(): number[] {
  const probe = document.createElement('span')
  probe.style.display = 'none'
  document.body.appendChild(probe)
  const out: number[] = []
  for (const name of TOKENS) {
    probe.style.color = `var(--ds-color-${name})`
    const m = getComputedStyle(probe).color.match(/[\d.]+/g) ?? ['0', '0', '0']
    out.push(Number(m[0]) / 255, Number(m[1]) / 255, Number(m[2]) / 255)
  }
  probe.remove()
  return out
}

export function StippleBackground() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const gl = canvas.getContext('webgl', { antialias: false, premultipliedAlpha: false })
    if (!gl) return

    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)!
      gl.shaderSource(s, src)
      gl.compileShader(s)
      return s
    }
    const prog = gl.createProgram()!
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT))
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG))
    gl.linkProgram(prog)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return
    gl.useProgram(prog)

    const buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
    const loc = gl.getAttribLocation(prog, 'p')
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)

    const uRes = gl.getUniformLocation(prog, 'res')
    const uT = gl.getUniformLocation(prog, 't')
    const uC = gl.getUniformLocation(prog, 'c')

    const setColors = () => gl.uniform3fv(uC, new Float32Array(readColors()))
    setColors()
    // Light and dark swap the tokens; pick the new ones up.
    const themeWatch = new MutationObserver(setColors)
    themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })

    const resize = () => {
      // One canvas pixel per CSS pixel keeps the dots fine without costing retina resolution.
      canvas.width = window.innerWidth
      canvas.height = window.innerHeight
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.uniform2f(uRes, canvas.width, canvas.height)
    }
    resize()
    window.addEventListener('resize', resize)

    let raf = 0
    let last = 0
    const start = performance.now()
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      if (document.hidden || now - last < 1000 / 30) return  // 30fps is plenty for a slow drift
      last = now
      gl.uniform1f(uT, (now - start) / 1000)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    }
    raf = requestAnimationFrame(frame)
    canvas.dataset.live = 'true'

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      themeWatch.disconnect()
      delete canvas.dataset.live
    }
  }, [])

  return <canvas ref={ref} aria-hidden className="stipple-bg" />
}
