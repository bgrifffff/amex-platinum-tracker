/// <reference types="vite/client" />
import { describe, expect, it } from 'vitest'

/**
 * Colors live in the token files only. A hex, rgb() or hsl() anywhere else skips dark
 * mode and the contrast checks, so this test fails on the first one it finds.
 */
const SOURCES = import.meta.glob<string>(
  ['/src/**/*.{ts,tsx,css}', '!/src/design-system/tokens.css', '!/src/**/*.test.ts'],
  { query: '?raw', import: 'default', eager: true },
)
const RAW = /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?)\(/

describe('raw colors', () => {
  it('appear only in the token files', () => {
    const found: string[] = []
    for (const [path, text] of Object.entries(SOURCES)) {
      text.split('\n').forEach((line, i) => {
        if (RAW.test(line)) found.push(`${path}:${i + 1}  ${line.trim()}`)
      })
    }
    expect(Object.keys(SOURCES).length).toBeGreaterThan(20)
    expect(found).toEqual([])
  })
})
