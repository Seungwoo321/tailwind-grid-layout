import { describe, it, expect } from 'vitest'
import { cn } from '../cn'

describe('cn utility', () => {
  it('should merge class names', () => {
    expect(cn('foo', 'bar')).toBe('foo bar')
  })

  it.each([[false, 'foo baz'], [true, 'foo bar baz']] as const)(
    'includes optional classes when enabled=%s', (enabled, expected) => {
      expect(cn('foo', enabled && 'bar', 'baz')).toBe(expected)
    }
  )

  it('should merge tailwind classes correctly', () => {
    expect(cn('text-red-500', 'text-blue-500')).toBe('text-blue-500')
    expect(cn('p-4', 'p-2')).toBe('p-2')
  })

  it('should handle arrays', () => {
    expect(cn(['foo', 'bar'], 'baz')).toBe('foo bar baz')
  })

  it('should handle objects', () => {
    expect(cn({ foo: true, bar: false, baz: true })).toBe('foo baz')
  })

  it('should handle undefined and null', () => {
    expect(cn('foo', undefined, null, 'bar')).toBe('foo bar')
  })

  it('should handle empty strings', () => {
    expect(cn('', 'foo', '', 'bar', '')).toBe('foo bar')
  })

  it('should handle complex tailwind merging', () => {
    expect(cn(
      'px-2 py-1 text-blue-500',
      'p-3 text-red-500'
    )).toBe('p-3 text-red-500')
  })
})
