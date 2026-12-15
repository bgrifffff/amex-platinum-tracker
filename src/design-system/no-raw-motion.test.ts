/// <reference types="vite/client" />
import { describe, expect, it } from 'vitest'

/**
 * Durations and easings live in the token files only, the way colors do. A hand-written
 * `300ms`, `cubic-bezier(...)`, `duration-300` or `ease-[...]` anywhere else drifts out of
 * the scale, so this test fails on the first one it finds.
 *
 * Components and stylesheets are covered. Plain `.ts` is not: timings there are physics
 * (dragScroll's per-frame friction), not motion design. Nor is `docs/`, whose whole job is
 * to print the tokens' own values on screen.
 */
const SOURCES = import.meta.glob<string>(
  ['/src/**/*.{tsx,css}', '!/src/design-system/tokens.css', '!/src/design-system/docs/**',
    '!/src/**/*.test.*'],
  { query: '?raw', import: 'default', eager: true },
)

const RAW = /\b\d+(\.\d+)?m?s\b|cubic-bezier\(|\bduration-(\[|\d)|\bease-\[/

/** The reduced-motion escape hatch cancels every animation at once and has to be literal. */
const ALLOWED = /0\.01ms/

/** A comment may name a timing while explaining one; only code is checked. */
const COMMENT = /^\s*(\/\/|\/\*|\*)/

describe('raw motion values', () => {
  it('appear only in the token files', () => {
    const found: string[] = []
    for (const [path, text] of Object.entries(SOURCES)) {
      text.split('\n').forEach((line, i) => {
        if (COMMENT.test(line) || ALLOWED.test(line)) return
        if (RAW.test(line)) found.push(`${path}:${i + 1}  ${line.trim()}`)
      })
    }
    expect(Object.keys(SOURCES).length).toBeGreaterThan(20)
    expect(found).toEqual([])
  })
})
