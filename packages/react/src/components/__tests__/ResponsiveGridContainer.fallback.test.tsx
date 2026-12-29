import { describe, it, expect, vi } from 'vitest'
import { render } from '@testing-library/react'
import { ResponsiveGridContainer } from '../ResponsiveGridContainer'
import type { BreakpointLayouts } from '../../types'

describe('ResponsiveGridContainer fallback functionality', () => {
  it('should fallback to default columns when breakpoint not found in cols', () => {
    const layouts: BreakpointLayouts = {
      xxl: [{ id: '1', x: 0, y: 0, w: 3, h: 2 }],
    }

    const customBreakpoints = {
      xxl: 1600,
    }

    render(
      <ResponsiveGridContainer
        layouts={layouts}
        breakpoints={customBreakpoints}
        rowHeight={100}
        width={1700}
      >
        {(item) => <div key={item.id}>Item {item.id}</div>}
      </ResponsiveGridContainer>
    )

    expect(document.body.textContent).toContain('Item 1')
  })

  it('should use default cols when cols object does not have the breakpoint', () => {
    const layouts: BreakpointLayouts = {
      custom: [{ id: '1', x: 0, y: 0, w: 3, h: 2 }],
    }

    const customBreakpoints = {
      custom: 1000,
    }

    const colsWithoutCustomBreakpoint = {
      lg: 12,
    }

    render(
      <ResponsiveGridContainer
        layouts={layouts}
        breakpoints={customBreakpoints}
        cols={colsWithoutCustomBreakpoint}
        rowHeight={100}
        width={1100}
      >
        {(item) => <div key={item.id}>Item {item.id}</div>}
      </ResponsiveGridContainer>
    )

    expect(document.body.textContent).toContain('Item 1')
  })

  it('should fallback to 12 columns when both cols object and default cols do not have breakpoint', () => {
    const layouts: BreakpointLayouts = {
      unknown: [{ id: '1', x: 0, y: 0, w: 3, h: 2 }],
      lg: [{ id: '1', x: 0, y: 0, w: 3, h: 2 }],
    }

    const customBreakpoints = {
      unknown: 500,
      lg: 1200,
    }

    const onBreakpointChange = vi.fn()

    const { rerender } = render(
      <ResponsiveGridContainer
        layouts={layouts}
        breakpoints={customBreakpoints}
        cols={{}}
        rowHeight={100}
        width={1300}
        onBreakpointChange={onBreakpointChange}
      >
        {(item) => <div key={item.id}>Item {item.id}</div>}
      </ResponsiveGridContainer>
    )

    onBreakpointChange.mockClear()

    rerender(
      <ResponsiveGridContainer
        layouts={layouts}
        breakpoints={customBreakpoints}
        cols={{}}
        rowHeight={100}
        width={600}
        onBreakpointChange={onBreakpointChange}
      >
        {(item) => <div key={item.id}>Item {item.id}</div>}
      </ResponsiveGridContainer>
    )

    expect(document.body.textContent).toContain('Item 1')
    expect(onBreakpointChange).toHaveBeenCalledWith('unknown', 12)
  })
})
