import { useEffect, useRef } from 'react'

/**
 * The page background, alive: the reference scene's magenta wash, with two lilac shapes (top
 * right and left), a pearl shape and a violet glow drifting over it. Each shape morphs
 * between a sphere and a kidney bean, but nothing warps: every outline stays smooth.
 * The shapes also lean away from the cursor (or a finger) and drift back when it leaves.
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
uniform vec3 mouse;   // cursor in scene units (x, y) and how present it is (z, 0 to 1)
uniform vec3 c[9];

float hash(vec2 q) { return fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453); }
// A soft sphere: 1 at the center, fading to 0 past the radius.
float blob(vec2 uv, vec2 at, float r) { return smoothstep(r, r * 0.15, length(uv - at)); }
// Smooth minimum: joins two shapes with a rounded waist instead of a crease.
float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}
// A shape that slowly morphs between a round sphere and a kidney bean: two circles that
// orbit each other (angle a) and drift apart and together (phase m), merged smoothly.
// Its outline is a signed distance, so the edge stays clean at every moment.
// Shapes lean barely away from the cursor: at most 8% of their size, with a wide soft
// falloff. The JS side eases the cursor over several seconds, so it reads as a slow drift,
// never a jump.
vec2 nudge(vec2 at, float r) {
  vec2 dv = at - mouse.xy;
  float dist = length(dv);
  float push = mouse.z * smoothstep(r * 2.2, 0.0, dist) * r * 0.08;
  return at + dv / max(dist, 1e-4) * push;
}
float bean(vec2 p, vec2 at, float r, float a, float m) {
  vec2 dir = vec2(cos(a), sin(a));
  float spread = r * (0.18 + 0.22 * (0.5 + 0.5 * sin(m)));
  float d1 = length(p - at + dir * spread * 0.55) - r * 0.82;
  float d2 = length(p - at - dir * spread) - r * 0.6;
  return smin(d1, d2, r * 0.3);
}

void main() {
  vec2 uv = gl_FragCoord.xy / res;           // 0..1, y up
  float aspect = res.x / res.y;
  vec2 q = vec2(uv.x * aspect, uv.y);

  // The wash, top to bottom, as in the reference. No warping anywhere: only the spheres
  // and the glow move, and every shape keeps a clean round outline.
  float y = clamp(1.0 - q.y, 0.0, 1.0);
  vec3 col = mix(c[0], c[1], smoothstep(0.0, 0.6, y));
  col = mix(col, c[2], smoothstep(0.55, 1.0, y));

  // One CSS pixel in scene units: each shape's edge fades over about two of them, so an
  // outline never stair-steps or shimmers while it moves.
  float px = 1.0 / res.y;

  // Shapes shrink with the screen: full size from about 1200 x 900 CSS pixels up, down to
  // 45% on a small phone, so they never swallow a narrow screen.
  float k = clamp(min(res.x / 1200.0, res.y / 900.0), 0.45, 1.0);
  float orbR = 0.5 * k, pearlR = 0.36 * k, leftR = 0.34 * k;

  // The lilac shape drifts around the top right, with its bright rim.
  vec2 orbAt = vec2(aspect - orbR * (0.3 - 0.22 * sin(t * 0.11)), 1.0 + orbR * (0.05 + 0.16 * cos(t * 0.09)));
  orbAt = nudge(orbAt, orbR);
  float sd = bean(q, orbAt, orbR, t * 0.13, t * 0.17);
  float d = 1.0 + sd / orbR;
  vec3 orb = mix(c[3], c[4], smoothstep(0.35, 0.85, d));
  orb = mix(orb, c[5], smoothstep(0.86, 0.97, d));
  col = mix(col, orb, smoothstep(px, -px, sd));

  // The pearl shape drifts at the bottom right.
  vec2 pearlAt = vec2(aspect + pearlR * (0.1 + 0.25 * cos(t * 0.08)), pearlR * (0.4 + 0.25 * sin(t * 0.1)));
  pearlAt = nudge(pearlAt, pearlR);
  float sp = bean(q, pearlAt, pearlR, -t * 0.11 + 1.7, t * 0.14 + 0.9);
  vec3 pearl = mix(c[6], c[7], smoothstep(0.1, 0.9, 1.0 + sp / pearlR));
  col = mix(col, pearl, smoothstep(px, -px, sp));

  // A smaller lilac shape at the left edge, below the middle, drifting the other way.
  vec2 leftAt = vec2(leftR * (-0.05 + 0.2 * sin(t * 0.09 + 2.0)), 0.42 + 0.08 * cos(t * 0.08));
  leftAt = nudge(leftAt, leftR);
  float sl = bean(q, leftAt, leftR, t * 0.12 + 3.1, -t * 0.15 + 2.2);
  float dl = 1.0 + sl / leftR;
  vec3 left = mix(c[3], c[4], smoothstep(0.35, 0.85, dl));
  left = mix(left, c[5], smoothstep(0.86, 0.97, dl));
  col = mix(col, left, smoothstep(px, -px, sl));

  // A violet glow wandering along the bottom.
  col = mix(col, c[8], 0.75 * blob(q, vec2(aspect * (0.6 + 0.12 * sin(t * 0.07)), -0.08), 0.55));

  // A dither too faint to see, so the soft gradient doesn't band into stripes.
  col += (hash(gl_FragCoord.xy) - 0.5) / 255.0;

  gl_FragColor = vec4(col, 1.0);
}
`

/**
 * The scene's nine colors, read off the theme at runtime.
 *
 * Returns null when a token doesn't resolve, which happens if this runs before the
 * stylesheet has applied. Falling back to black per channel, as this used to, paints an
 * opaque black scene over the whole page: the one failure that makes the app unreadable
 * rather than merely plain. The CSS scene underneath is the right answer instead.
 */
function readColors(): number[] | null {
  const probe = document.createElement('span')
  probe.style.display = 'none'
  document.body.appendChild(probe)
  const out: number[] = []
  for (const name of TOKENS) {
    probe.style.color = `var(--ds-color-${name})`
    const m = getComputedStyle(probe).color.match(/[\d.]+/g)
    if (!m || m.length < 3 || m.some((v) => !Number.isFinite(Number(v)))) {
      probe.remove()
      return null
    }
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
    const uMouse = gl.getUniformLocation(prog, 'mouse')

    // The cursor, in CSS pixels, and an eased copy that the shapes follow, so they glide
    // away from it and drift back when it leaves.
    const target = { x: 0, y: 0, on: 0 }
    const eased = { x: 0, y: 0, on: 0 }
    const onMove = (e: PointerEvent) => {
      if (!target.on) { eased.x = e.clientX; eased.y = e.clientY }
      target.x = e.clientX
      target.y = e.clientY
      target.on = 1
    }
    const onLeave = () => { target.on = 0 }
    window.addEventListener('pointermove', onMove, { passive: true })
    document.documentElement.addEventListener('pointerleave', onLeave)
    window.addEventListener('blur', onLeave)

    /** Keeps the last good set, so a theme swap that reads early doesn't black the scene. */
    const first = readColors()
    if (!first) return
    let colors: number[] = first
    const setColors = () => {
      const next = readColors()
      if (next) colors = next
      gl.uniform3fv(uC, new Float32Array(colors))
    }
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
    let prev = performance.now()
    const start = performance.now()
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      if (document.hidden || now - last < 1000 / 30) return  // 30fps is plenty for a slow drift
      last = now
      gl.uniform1f(uT, (now - start) / 1000)
      // Frame-rate independent easing: the shapes close most of the gap to the cursor in
      // about 4.5 seconds, and fade their reaction in and out over about 6.
      const dt = Math.min(0.1, (now - prev) / 1000)
      prev = now
      const follow = 1 - Math.exp(-dt / 1.5)
      const fade = 1 - Math.exp(-dt / 2.0)
      eased.x += (target.x - eased.x) * follow
      eased.y += (target.y - eased.y) * follow
      eased.on += (target.on - eased.on) * fade
      // Scene units: x across in screen heights, y up from the bottom, as in the shader.
      gl.uniform3f(uMouse, eased.x / canvas.height, 1 - eased.y / canvas.height, eased.on)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)

      /*
       * Look at what was actually drawn, once, before showing it.
       *
       * The program links and the colors read back fine, and in WKWebView this still
       * sometimes renders solid black. Covering the page in black is the one outcome that
       * makes the app unreadable rather than merely plain, and it is not worth chasing a
       * driver through a simulator to find out why: the CSS scene underneath is the same
       * artwork standing still, so where the canvas can't prove it drew the scene, it
       * stands aside for it.
       */
      if (!checked) {
        checked = true
        const px = new Uint8Array(4)
        gl.readPixels(canvas.width >> 1, canvas.height >> 1, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px)
        if (px[0] + px[1] + px[2] < 24) {
          cancelAnimationFrame(raf)
          return
        }
        canvas.dataset.live = 'true'
      }
    }
    let checked = false
    raf = requestAnimationFrame(frame)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onMove)
      document.documentElement.removeEventListener('pointerleave', onLeave)
      window.removeEventListener('blur', onLeave)
      themeWatch.disconnect()
      delete canvas.dataset.live
    }
  }, [])

  return <canvas ref={ref} aria-hidden className="stipple-bg" />
}
