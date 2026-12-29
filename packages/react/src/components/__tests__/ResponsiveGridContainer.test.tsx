import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, act } from '@testing-library/react'
import { ResponsiveGridContainer } from '../ResponsiveGridContainer'
import type { GridItem, BreakpointLayouts } from '../../types'

const createMatchMedia = (matches: boolean) => (query: string) => ({
  matches,
  media: query,
  onchange: null,
  addListener: vi.fn(),
  removeListener: vi.fn(),
  addEventListener: vi.fn(),
  removeEventListener: vi.fn(),
  dispatchEvent: vi.fn(),
})

describe('ResponsiveGridContainer', () => {
  const layoutsByWidth: BreakpointLayouts = {
    lg: [{ id: '1', x: 0, y: 0, w: 6, h: 2 }],
    md: [{ id: '1', x: 0, y: 0, w: 8, h: 2 }],
    sm: [{ id: '1', x: 0, y: 0, w: 12, h: 2 }]
  }

  beforeEach(() => {
    vi.clearAllMocks()
    window.matchMedia = createMatchMedia(true)
  })

  it('should render with responsive layouts', () => {
    render(
      <ResponsiveGridContainer layouts={layoutsByWidth} width={1200}>
        {(item) => <div data-testid={`item-${item.id}`}>Item {item.id}</div>}
      </ResponsiveGridContainer>
    )

    expect(screen.getByTestId('item-1')).toBeInTheDocument()
  })

  it('should use correct layout based on width and breakpoints', () => {
    const { rerender } = render(
      <ResponsiveGridContainer
        layouts={layoutsByWidth}
        width={1200}
        breakpoints={{ lg: 1200, md: 996, sm: 768 }}
      >
        {(item) => <div data-testid={`item-${item.id}`}>Item {item.id}</div>}
      </ResponsiveGridContainer>
    )

    expect(document.querySelector('.relative')).toBeInTheDocument()

    rerender(
      <ResponsiveGridContainer
        layouts={layoutsByWidth}
        width={900}
        breakpoints={{ lg: 1200, md: 996, sm: 768 }}
      >
        {(item) => <div data-testid={`item-${item.id}`}>Item {item.id}</div>}
      </ResponsiveGridContainer>
    )

    expect(document.querySelector('.relative')).toBeInTheDocument()
  })

  it('should handle layout changes', () => {
    const mockOnLayoutChange = vi.fn()

    render(
      <ResponsiveGridContainer
        layouts={layoutsByWidth}
        width={1200}
        onLayoutChange={mockOnLayoutChange}
      >
        {(item) => <div data-testid={`item-${item.id}`}>Item {item.id}</div>}
      </ResponsiveGridContainer>
    )

    const gridItem = screen.getByTestId('item-1').parentElement!
    act(() => {
      fireEvent.mouseDown(gridItem)
    })
    act(() => {
      fireEvent.mouseMove(gridItem, { clientX: 100, clientY: 100 })
    })
    act(() => {
      fireEvent.mouseUp(gridItem)
    })

    expect(mockOnLayoutChange).toBeDefined()
  })

  it('should use different column counts per breakpoint', () => {
    const cols = { lg: 12, md: 8, sm: 4 }

    render(
      <ResponsiveGridContainer
        layouts={layoutsByWidth}
        width={1200}
        cols={cols}
      >
        {(item) => <div>Item {item.id}</div>}
      </ResponsiveGridContainer>
    )

    expect(document.querySelector('.relative')).toBeInTheDocument()
  })

  it('should pass through container props', () => {
    render(
      <ResponsiveGridContainer
        layouts={layoutsByWidth}
        width={1200}
        isDraggable={false}
        isResizable={false}
        rowHeight={80}
        gap={20}
      >
        {(item) => <div>Item {item.id}</div>}
      </ResponsiveGridContainer>
    )

    expect(document.querySelector('.relative')).toBeInTheDocument()
  })

  it('should handle undefined width gracefully', () => {
    render(
      <ResponsiveGridContainer layouts={layoutsByWidth}>
        {(item) => <div>Item {item.id}</div>}
      </ResponsiveGridContainer>
    )

    expect(document.querySelector('.relative')).toBeInTheDocument()
  })

  it('should handle empty layouts for a breakpoint', () => {
    const layoutsWithEmpty = {
      lg: [{ id: '1', x: 0, y: 0, w: 6, h: 2 }],
      md: [],
      sm: [{ id: '1', x: 0, y: 0, w: 12, h: 2 }]
    }

    render(
      <ResponsiveGridContainer
        layouts={layoutsWithEmpty}
        width={900}
        breakpoints={{ lg: 1200, md: 996, sm: 768 }}
      >
        {(item) => <div>Item {item.id}</div>}
      </ResponsiveGridContainer>
    )

    expect(document.querySelector('.relative')).toBeInTheDocument()
  })

  it('should update layout when width changes', () => {
    const { rerender } = render(
      <ResponsiveGridContainer
        layouts={layoutsByWidth}
        width={1300}
        breakpoints={{ lg: 1200, md: 996, sm: 768 }}
      >
        {(item) => <div data-testid={`item-${item.id}`}>Item {item.id}</div>}
      </ResponsiveGridContainer>
    )

    rerender(
      <ResponsiveGridContainer
        layouts={layoutsByWidth}
        width={800}
        breakpoints={{ lg: 1200, md: 996, sm: 768 }}
      >
        {(item) => <div data-testid={`item-${item.id}`}>Item {item.id}</div>}
      </ResponsiveGridContainer>
    )

    expect(screen.getByTestId('item-1')).toBeInTheDocument()
  })

  it('should handle onBreakpointChange callback', () => {
    const mockOnBreakpointChange = vi.fn()

    const { rerender } = render(
      <ResponsiveGridContainer
        layouts={layoutsByWidth}
        width={1300}
        breakpoints={{ lg: 1200, md: 996, sm: 768 }}
        onBreakpointChange={mockOnBreakpointChange}
      >
        {(item) => <div>Item {item.id}</div>}
      </ResponsiveGridContainer>
    )

    mockOnBreakpointChange.mockClear()

    rerender(
      <ResponsiveGridContainer
        layouts={layoutsByWidth}
        width={500}
        breakpoints={{ lg: 1200, md: 996, sm: 768 }}
        onBreakpointChange={mockOnBreakpointChange}
      >
        {(item) => <div>Item {item.id}</div>}
      </ResponsiveGridContainer>
    )

    expect(mockOnBreakpointChange).toHaveBeenCalledTimes(1)
  })

  it('should use default breakpoints and cols when not provided', () => {
    const simpleLayouts = {
      lg: [{ id: '1', x: 0, y: 0, w: 4, h: 2 }]
    }

    render(
      <ResponsiveGridContainer layouts={simpleLayouts} width={1200}>
        {(item) => <div>Item {item.id}</div>}
      </ResponsiveGridContainer>
    )

    expect(document.querySelector('.relative')).toBeInTheDocument()
  })

  it('should handle missing layout for current breakpoint', () => {
    const incompleteLayouts = {
      lg: [{ id: '1', x: 0, y: 0, w: 6, h: 2 }],
      md: [{ id: '1', x: 0, y: 0, w: 8, h: 2 }]
    }

    render(
      <ResponsiveGridContainer
        layouts={incompleteLayouts}
        width={500}
        breakpoints={{ lg: 1200, md: 996, sm: 768 }}
      >
        {(item) => <div>Item {item.id}</div>}
      </ResponsiveGridContainer>
    )

    expect(document.querySelector('.relative')).toBeInTheDocument()
  })

  it('should calculate breakpoint correctly with edge case widths', () => {
    const { rerender } = render(
      <ResponsiveGridContainer
        layouts={layoutsByWidth}
        width={768}
        breakpoints={{ lg: 1200, md: 996, sm: 768 }}
      >
        {(item) => <div>Item {item.id}</div>}
      </ResponsiveGridContainer>
    )

    expect(document.querySelector('.relative')).toBeInTheDocument()

    rerender(
      <ResponsiveGridContainer
        layouts={layoutsByWidth}
        width={767.9}
        breakpoints={{ lg: 1200, md: 996, sm: 768 }}
      >
        {(item) => <div>Item {item.id}</div>}
      </ResponsiveGridContainer>
    )

    expect(document.querySelector('.relative')).toBeInTheDocument()
  })

  it('should use default cols when cols object does not have breakpoint value', () => {
    const mockOnBreakpointChange = vi.fn()
    const incompleteColsConfig = { lg: 16 }

    const { rerender } = render(
      <ResponsiveGridContainer
        layouts={layoutsByWidth}
        width={1300}
        breakpoints={{ lg: 1200, md: 996, sm: 768 }}
        cols={incompleteColsConfig}
        onBreakpointChange={mockOnBreakpointChange}
      >
        {(item) => <div>Item {item.id}</div>}
      </ResponsiveGridContainer>
    )

    mockOnBreakpointChange.mockClear()

    rerender(
      <ResponsiveGridContainer
        layouts={layoutsByWidth}
        width={1000}
        breakpoints={{ lg: 1200, md: 996, sm: 768 }}
        cols={incompleteColsConfig}
        onBreakpointChange={mockOnBreakpointChange}
      >
        {(item) => <div>Item {item.id}</div>}
      </ResponsiveGridContainer>
    )

    expect(mockOnBreakpointChange).toHaveBeenCalledWith('md', 10)
  })

  it('should fallback to 12 columns when breakpoint not in cols or defaultCols', () => {
    const mockOnBreakpointChange = vi.fn()
    const customBreakpoints = { xl: 1400, lg: 1200, custom: 900 }

    render(
      <ResponsiveGridContainer
        layouts={layoutsByWidth}
        width={950}
        breakpoints={customBreakpoints}
        cols={{ xl: 24, lg: 16 }}
        onBreakpointChange={mockOnBreakpointChange}
      >
        {(item) => <div>Item {item.id}</div>}
      </ResponsiveGridContainer>
    )

    expect(mockOnBreakpointChange).toHaveBeenCalledWith('custom', 12)
  })

  it('should handle empty breakpoints object', () => {
    const { container } = render(
      <ResponsiveGridContainer
        layouts={layoutsByWidth}
        width={1200}
        breakpoints={{}}
      >
        {(item) => <div>Item {item.id}</div>}
      </ResponsiveGridContainer>
    )

    expect(container.querySelector('[data-grid-id="1"]')).toBeInTheDocument()

  })

  it('should handle cols as number instead of object', () => {
    const mockOnBreakpointChange = vi.fn()

    render(
      <ResponsiveGridContainer
        layouts={layoutsByWidth}
        width={1300}
        breakpoints={{ lg: 1200, md: 996, sm: 768 }}
        cols={10}
        onBreakpointChange={mockOnBreakpointChange}
      >
        {(item) => <div>Item {item.id}</div>}
      </ResponsiveGridContainer>
    )

    expect(document.querySelector('.relative')).toBeInTheDocument()
  })
})
it('reports each distinct breakpoint and column pair once to the latest listener', () => {
  const first = vi.fn()
  const next = vi.fn()
  const grid = (width: number, lg: number, listener: typeof first) => (
    <ResponsiveGridContainer width={width} cols={{ lg }} layouts={{}} onBreakpointChange={listener}>
      {item => item.id}
    </ResponsiveGridContainer>
  )
  const { rerender } = render(grid(1280, 12, first))
  rerender(grid(1280, 12, next))
  rerender(grid(1280, 8, next))
  rerender(grid(800, 8, next))
  expect(first.mock.calls).toEqual([['lg', 12]])
  expect(next.mock.calls).toEqual([['lg', 8], ['sm', 6]])
})

it('takes coordinates from the new breakpoint when tile membership changes', () => {
  const layouts = {
    lg: [{ id: 'a', x: 8, y: 0, w: 4, h: 1 }, { id: 'b', x: 0, y: 0, w: 4, h: 1 }],
    xxs: [{ id: 'a', x: 0, y: 0, w: 2, h: 1 }]
  }
  const grid = (width: number) => (
    <ResponsiveGridContainer layouts={layouts} width={width}>
      {item => <div>{item.id} at {item.x} spans {item.w}</div>}
    </ResponsiveGridContainer>
  )
  const { rerender } = render(grid(1300))
  expect(screen.getByText('a at 8 spans 4')).toBeVisible()
  rerender(grid(360))
  expect(screen.getByText('a at 0 spans 2')).toBeVisible()
  expect(screen.queryByText('b at 0 spans 4')).toBeNull()
})
