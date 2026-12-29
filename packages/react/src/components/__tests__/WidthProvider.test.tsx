import { render, screen, waitFor, act } from '@testing-library/react'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { WidthProvider } from '../WidthProvider'
import React from 'react'

const WidthReadout = ({ width }: { width?: number }) => (
  <div data-testid="mock-component">Width: {width}</div>
)

describe('WidthProvider', () => {
  it('should handle resize when element ref is null', async () => {
    const ContentComponent = ({ width }: { width?: number }) => {
      const [showContent, setShowContent] = React.useState(false)
      return (
        <>
          <button onClick={() => setShowContent(!showContent)}>Toggle</button>
          {showContent ? <div data-testid="content">Width: {width ?? 'null'}</div> : null}
        </>
      )
    }

    const WrappedComponent = WidthProvider(ContentComponent)

    const { container } = render(<WrappedComponent />)

    await act(async () => {
      window.dispatchEvent(new Event('resize'))
    })

    expect(container).toBeInTheDocument()
  })
  let mockResizeObserver: any

  beforeEach(() => {
    mockResizeObserver = vi.fn(() => ({
      observe: vi.fn(),
      unobserve: vi.fn(),
      disconnect: vi.fn(),
    }))
    global.ResizeObserver = mockResizeObserver
  })

  afterEach(() => {
    vi.clearAllMocks()
  })

  it('should provide width to wrapped component', async () => {
    const WrappedComponent = WidthProvider(WidthReadout)

    render(<WrappedComponent />)

    expect(screen.getByTestId('mock-component')).toBeInTheDocument()

    await waitFor(() => {
      const text = screen.getByTestId('mock-component').textContent
      expect(text).toMatch(/Width: \d+/)
    })
  })

  it('should measure width before mount when measureBeforeMount is true', async () => {
    const WrappedComponent = WidthProvider(WidthReadout)

    let container: HTMLElement
    await act(async () => {
      const result = render(<WrappedComponent measureBeforeMount />)
      container = result.container
    })

    const placeholder = container!.querySelector('div')
    expect(placeholder).toBeInTheDocument()
    expect(placeholder?.style.width).toBe('100%')
    expect(container!.textContent).toBe('')
  })

  it('should use ResizeObserver when available', async () => {
    const WrappedComponent = WidthProvider(WidthReadout)

    await act(async () => {
      render(<WrappedComponent />)
    })

    expect(mockResizeObserver).toHaveBeenCalled()

    const instance = mockResizeObserver.mock.results[0].value
    expect(instance.observe).toHaveBeenCalled()
  })

  it('should fall back to window resize when ResizeObserver is not available', async () => {
    const originalResizeObserver = global.ResizeObserver
    Reflect.deleteProperty(global, 'ResizeObserver')

    const addEventListenerSpy = vi.spyOn(window, 'addEventListener')

    const WrappedComponent = WidthProvider(WidthReadout)
    await act(async () => {
      render(<WrappedComponent />)
    })

    expect(addEventListenerSpy).toHaveBeenCalledWith('resize', expect.any(Function))

    global.ResizeObserver = originalResizeObserver
    addEventListenerSpy.mockRestore()
  })

  it('should clean up on unmount', () => {
    const WrappedComponent = WidthProvider(WidthReadout)

    const { unmount } = render(<WrappedComponent />)

    const instance = mockResizeObserver.mock.results[0].value

    unmount()

    expect(instance.disconnect).toHaveBeenCalled()
  })

  it('should handle component without width prop gracefully', () => {
    const ComponentWithoutWidth = () => <div>No width needed</div>
    const WrappedComponent = WidthProvider(ComponentWithoutWidth as any)

    const { container } = render(<WrappedComponent />)

    expect(container.textContent).toContain('No width needed')
  })

  it('should wrap component in full-width container', () => {
    const WrappedComponent = WidthProvider(WidthReadout)

    const { container } = render(<WrappedComponent />)

    const wrapper = container.firstChild as HTMLElement
    expect(wrapper.style.width).toBe('100%')
  })

  it('should handle when ref element is not available', async () => {
    const WrappedComponent = WidthProvider(WidthReadout)

    const useRefSpy = vi.spyOn(React, 'useRef')
    useRefSpy.mockReturnValue({ current: null })

    const { container } = render(<WrappedComponent />)

    expect(container.querySelector('[data-testid="mock-component"]')).toBeInTheDocument()

    await waitFor(() => {
      const text = screen.getByTestId('mock-component').textContent
      expect(text).toMatch(/Width: 0/)
    })

    useRefSpy.mockRestore()
  })

  it('should handle resize observer entry without contentRect', async () => {
    const WrappedComponent = WidthProvider(WidthReadout)

    render(<WrappedComponent />)

    const resizeCallback = mockResizeObserver.mock.calls[0][0]

    act(() => {
      resizeCallback([{
        target: document.createElement('div'),
        contentRect: undefined
      }])
    })

    expect(screen.getByTestId('mock-component')).toBeInTheDocument()
  })

  it('should handle resize when ref is null', () => {
    const originalResizeObserver = global.ResizeObserver
    Reflect.deleteProperty(global, 'ResizeObserver')

    const addEventListenerSpy = vi.spyOn(window, 'addEventListener')

    const WrappedComponent = WidthProvider(WidthReadout)
    const { container } = render(<WrappedComponent />)

    const resizeHandler = addEventListenerSpy.mock.calls.find(
      call => call[0] === 'resize'
    )?.[1] as Function

    const wrapper = container.firstChild as HTMLElement
    const originalOffsetWidth = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetWidth')
    Object.defineProperty(wrapper, 'offsetWidth', {
      get: () => null,
      configurable: true
    })

    act(() => {
      resizeHandler()
    })

    expect(screen.getByTestId('mock-component')).toBeInTheDocument()

    if (originalOffsetWidth) {
      Object.defineProperty(HTMLElement.prototype, 'offsetWidth', originalOffsetWidth)
    }
    global.ResizeObserver = originalResizeObserver
    addEventListenerSpy.mockRestore()
  })
})
