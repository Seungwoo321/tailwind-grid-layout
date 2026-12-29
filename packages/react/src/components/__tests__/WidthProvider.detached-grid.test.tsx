import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, act } from '@testing-library/react'
import React from 'react'
import { WidthProvider } from '../WidthProvider'
import { GridContainer } from '../GridContainer'
import type { GridItem } from '../../types'

describe('WidthProvider / detached-grid', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('should handle null element in resize handler', async () => {
    const GridWithWidth = WidthProvider(GridContainer)
    const items: GridItem[] = [{ id: '1', x: 0, y: 0, w: 2, h: 2 }]

    let resizeHandler: (() => void) | null = null

    const originalAddEventListener = window.addEventListener
    window.addEventListener = vi.fn((event: string, handler: any) => {
      if (event === 'resize' && !resizeHandler) {
        resizeHandler = handler
      }
      return originalAddEventListener.call(window, event, handler)
    })

    const { unmount } = render(
      <GridWithWidth items={items} measureBeforeMount={false}>
        {(item) => <div>{item.id}</div>}
      </GridWithWidth>
    )

    expect(resizeHandler).toBeTruthy()

    unmount()

    act(() => {
      if (resizeHandler) {
        resizeHandler()
      }
    })

    expect(document.querySelector('[data-grid-id]')).toBeNull()

    window.addEventListener = originalAddEventListener
  })

  it('should handle resize with ResizeObserver when element becomes null', async () => {
    let resizeObserverCallback: ResizeObserverCallback | null = null
    const mockDisconnect = vi.fn()

    const MockResizeObserver = vi.fn((callback: ResizeObserverCallback) => {
      resizeObserverCallback = callback
      return {
        observe: vi.fn(),
        disconnect: mockDisconnect,
        unobserve: vi.fn()
      }
    })

    const originalResizeObserver = global.ResizeObserver
    global.ResizeObserver = MockResizeObserver as any

    const GridWithWidth = WidthProvider(GridContainer)
    const items: GridItem[] = [{ id: '1', x: 0, y: 0, w: 2, h: 2 }]

    const { unmount } = render(
      <GridWithWidth items={items}>
        {(item) => <div>{item.id}</div>}
      </GridWithWidth>
    )

    expect(MockResizeObserver).toHaveBeenCalled()
    expect(resizeObserverCallback).toBeTruthy()

    unmount()

    act(() => {
      if (resizeObserverCallback) {
        resizeObserverCallback([], {} as ResizeObserver)
      }
    })

    expect(mockDisconnect).toHaveBeenCalled()

    global.ResizeObserver = originalResizeObserver
  })
})
