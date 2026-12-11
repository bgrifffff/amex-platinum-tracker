/**
 * Demo device frames only: scroll by pressing and dragging, as a finger does on a phone
 * or tablet, with a flick that keeps gliding after release. The mouse cursor becomes a
 * soft round dot, like a fingertip. A short press still clicks, and the scroll wheel and
 * trackpad keep working.
 */

/** How far the pointer moves before a press becomes a drag instead of a tap. */
const SLOP = 6
/** Momentum friction per 16ms frame: lower stops sooner. */
const FRICTION = 0.95

function scrollerFor(el: Element | null): HTMLElement {
  for (let n = el; n && n !== document.body; n = n.parentElement) {
    const { overflowY } = getComputedStyle(n)
    if ((overflowY === 'auto' || overflowY === 'scroll') && n.scrollHeight > n.clientHeight) return n as HTMLElement
  }
  return (document.scrollingElement ?? document.documentElement) as HTMLElement
}

function skips(el: Element | null): boolean {
  return Boolean(el?.closest('input, textarea, select, [contenteditable="true"], [role="slider"]'))
}

export function enableDragScroll() {
  document.documentElement.classList.add('drag-scroll')

  const dot = document.createElement('div')
  dot.className = 'finger-dot'
  dot.setAttribute('aria-hidden', 'true')
  document.body.appendChild(dot)

  let pressed = false
  let dragging = false
  let startY = 0
  let lastY = 0
  let lastT = 0
  let velocity = 0 // px per ms, positive scrolls down
  let scroller: HTMLElement | null = null
  let glide = 0

  const stopGlide = () => cancelAnimationFrame(glide)

  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return
    dot.style.transform = `translate(${e.clientX}px, ${e.clientY}px)`
    dot.dataset.visible = 'true'
    if (!pressed || !scroller) return
    if (!dragging && Math.abs(e.clientY - startY) < SLOP) return
    if (!dragging) {
      dragging = true
      document.documentElement.classList.add('drag-scrolling')
    }
    const now = performance.now()
    const dy = lastY - e.clientY
    scroller.scrollTop += dy
    const dt = Math.max(1, now - lastT)
    velocity = 0.8 * (dy / dt) + 0.2 * velocity
    lastY = e.clientY
    lastT = now
  })

  window.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return
    stopGlide()
    dot.dataset.pressed = 'true'
    if (skips(e.target as Element)) return
    pressed = true
    dragging = false
    startY = lastY = e.clientY
    lastT = performance.now()
    velocity = 0
    scroller = scrollerFor(e.target as Element)
  })

  const release = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return
    delete dot.dataset.pressed
    if (!pressed) return
    pressed = false
    if (!dragging || !scroller) return
    document.documentElement.classList.remove('drag-scrolling')
    // A drag is not a tap: swallow the click it would otherwise end in.
    window.addEventListener('click', (c) => { c.preventDefault(); c.stopPropagation() }, { capture: true, once: true })
    setTimeout(() => { dragging = false }, 0)
    // Ignore a flick if the pointer rested before letting go.
    if (performance.now() - lastT > 80) return
    const target = scroller
    let v = velocity * 16
    let prev = performance.now()
    const step = (now: number) => {
      const frames = (now - prev) / 16
      prev = now
      target.scrollTop += v * frames
      v *= FRICTION ** frames
      if (Math.abs(v) > 0.3) glide = requestAnimationFrame(step)
    }
    glide = requestAnimationFrame(step)
  }
  window.addEventListener('pointerup', release)
  window.addEventListener('pointercancel', release)
  window.addEventListener('wheel', stopGlide, { passive: true })
  document.addEventListener('mouseleave', () => { delete dot.dataset.visible })
}
