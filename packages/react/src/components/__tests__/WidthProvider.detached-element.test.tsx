import { render, act } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { WidthProvider } from '../WidthProvider'
import React from 'react'

const MockComponent = ({ width }: { width?: number }) => (
  <div data-testid="mock-component">Width: {width}</div>
)

describe('WidthProvider / detached-element', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.clearAllTimers()
  })

  it('should trigger early return when elementRef.current is null during resize', () => {
    const WrappedComponent = WidthProvider(MockComponent)

    let resizeCallback: Function | null = null
    const observeTargets: Element[] = []

    global.ResizeObserver = vi.fn().mockImplementation((callback) => {
      resizeCallback = callback
      return {
        observe: vi.fn((target) => {
          observeTargets.push(target)
        }),
        disconnect: vi.fn(),
        unobserve: vi.fn()
      }
    })

    const { container, unmount } = render(<WrappedComponent />)

    const observedElement = observeTargets[0]
    expect(observedElement).toBeDefined()

    const parent = observedElement.parentNode
    parent?.removeChild(observedElement)

    Object.defineProperty(observedElement, 'offsetWidth', {
      get: () => undefined,
      configurable: true
    })

    act(() => {
      if (resizeCallback) {
        resizeCallback([{ target: observedElement }])
      }
    })

    parent?.appendChild(observedElement)

    expect(container.querySelector('[data-testid="mock-component"]')).toBeInTheDocument()

    unmount()
  })

  it('should handle window resize with null ref (no ResizeObserver)', () => {
    const originalResizeObserver = global.ResizeObserver
    Reflect.deleteProperty(global, 'ResizeObserver')

    const WrappedComponent = WidthProvider(MockComponent)

    let windowResizeHandler: Function | null = null
    const addEventListenerSpy = vi.spyOn(window, 'addEventListener').mockImplementation((event, handler) => {
      if (event === 'resize' && typeof handler === 'function') {
        windowResizeHandler = handler
      }
    })

    const { container } = render(<WrappedComponent />)

    const wrapper = container.querySelector('div[style*="width: 100%"]') as HTMLElement
    expect(wrapper).toBeDefined()

    const parent = wrapper.parentNode
    parent?.removeChild(wrapper)

    act(() => {
      if (windowResizeHandler) {
        windowResizeHandler(new Event('resize'))
      }
    })

    parent?.appendChild(wrapper)

    expect(container.querySelector('[data-testid="mock-component"]')).toBeInTheDocument()

    global.ResizeObserver = originalResizeObserver
    addEventListenerSpy.mockRestore()
  })

  it('should handle ResizeObserver firing during unmount', () => {
    const WrappedComponent = WidthProvider(MockComponent)

    let resizeCallback: Function | null = null
    let disconnectCalled = false

    const mockObserver = {
      observe: vi.fn(),
      disconnect: vi.fn(() => { disconnectCalled = true }),
      unobserve: vi.fn()
    }

    global.ResizeObserver = vi.fn((callback) => {
      resizeCallback = callback
      return mockObserver
    })

    const { unmount } = render(<WrappedComponent />)

    setTimeout(() => {
      if (resizeCallback && !disconnectCalled) {
        resizeCallback([{ target: document.createElement('div') }])
      }
    }, 10)

    unmount()

    act(() => {
      vi.runAllTimers()
    })

    expect(mockObserver.disconnect).toHaveBeenCalled()
  })
})
