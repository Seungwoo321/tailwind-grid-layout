import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { throttle } from '../throttle'

describe('throttle', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('should call function immediately on first call', () => {
    const fn = vi.fn()
    const throttled = throttle(fn, 100)

    throttled()

    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('should not call function again within wait time', () => {
    const fn = vi.fn()
    const throttled = throttle(fn, 100)

    throttled()
    throttled()
    throttled()

    expect(fn).toHaveBeenCalledTimes(1)
  })

  it('should call function after wait time via setTimeout', () => {
    const fn = vi.fn()
    const throttled = throttle(fn, 100)

    throttled()
    expect(fn).toHaveBeenCalledTimes(1)

    vi.advanceTimersByTime(50)
    throttled()
    expect(fn).toHaveBeenCalledTimes(1)

    vi.advanceTimersByTime(50)
    expect(fn).toHaveBeenCalledTimes(2)
  })

  it('cancels a pending timer if the clock advances beyond the deadline', () => {
    vi.setSystemTime(1000)
    const callback = vi.fn()
    const invoke = throttle(callback, 100)
    invoke('first')
    vi.setSystemTime(1050)
    invoke('pending')
    expect(vi.getTimerCount()).toBe(1)
    vi.setSystemTime(1200)
    invoke('after deadline')
    expect(vi.getTimerCount()).toBe(0)
    expect(callback.mock.calls).toEqual([['first'], ['after deadline']])
  })

  it('runs immediately when the clock moves backwards', () => {
    const callback = vi.fn()
    const invoke = throttle(callback, 100)
    invoke()
    vi.setSystemTime(1000)
    invoke()
    vi.setSystemTime(500)
    invoke()
    expect(callback).toHaveBeenCalledTimes(3)
  })

  it('should pass arguments to the throttled function', () => {
    const fn = vi.fn()
    const throttled = throttle(fn, 100)

    throttled('arg1', 'arg2')

    expect(fn).toHaveBeenCalledWith('arg1', 'arg2')
  })

  it('should pass arguments via setTimeout callback', () => {
    const fn = vi.fn()
    const throttled = throttle(fn, 100)

    throttled('first')
    vi.advanceTimersByTime(50)
    throttled('second')

    expect(fn).toHaveBeenCalledTimes(1)
    expect(fn).toHaveBeenLastCalledWith('first')

    vi.advanceTimersByTime(50)
    expect(fn).toHaveBeenCalledTimes(2)
    expect(fn).toHaveBeenLastCalledWith('second')
  })
})
