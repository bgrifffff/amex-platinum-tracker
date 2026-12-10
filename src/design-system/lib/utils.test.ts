import { describe, expect, it } from 'vitest'
import { cn } from './utils'

describe('cn', () => {
  it('keeps a text color next to a type-scale size', () => {
    expect(cn('text-on-primary', 'text-body')).toBe('text-on-primary text-body')
    expect(cn('text-error', 'text-label-sm')).toBe('text-error text-label-sm')
  })
  it('still lets a later size or color win', () => {
    expect(cn('text-body', 'text-label')).toBe('text-label')
    expect(cn('text-text', 'text-error')).toBe('text-error')
  })
})
