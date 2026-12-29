import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, act } from '@testing-library/react'
import { GridContainer } from '../GridContainer'
import { ResponsiveGridContainer } from '../ResponsiveGridContainer'
import type { GridItem, BreakpointLayouts } from '../../types'

vi.useFakeTimers()

describe('GridContainer / layout-fallbacks', () => {
  it('should render a new item alongside the existing tile', () => {
    const existingItems: GridItem[] = [
      { id: 'existing', x: 1, y: 1, w: 2, h: 2 }
    ]

    const onLayoutChange = vi.fn()

    const { rerender } = render(
      <GridContainer
        items={existingItems}
        cols={12}
        rowHeight={100}
        gap={10}
        onLayoutChange={onLayoutChange}
      >
        {(item) => <div key={item.id}>Item {item.id}</div>}
      </GridContainer>
    )

    const itemsWithNew: GridItem[] = [
      { id: 'existing', x: 1, y: 1, w: 2, h: 2 },
      { id: 'brand-new', x: 5, y: 5, w: 1, h: 1 }
    ]

    rerender(
      <GridContainer
        items={itemsWithNew}
        cols={12}
        rowHeight={100}
        gap={10}
        onLayoutChange={onLayoutChange}
      >
        {(item) => <div key={item.id}>Item {item.id}</div>}
      </GridContainer>
    )

    expect(document.body.textContent).toContain('Item brand-new')
  })

  it('should use 12 columns when a custom key is missing', () => {
    const layouts: BreakpointLayouts = {
      'custom-unknown': [{ id: '1', x: 0, y: 0, w: 3, h: 2 }]
    }

    const customBreakpoints = {
      'custom-unknown': 1500
    }

    const customCols = {
      lg: 12,
      md: 10
    }

    const onBreakpointChange = vi.fn()

    render(
      <ResponsiveGridContainer
        layouts={layouts}
        breakpoints={customBreakpoints}
        cols={customCols}
        onBreakpointChange={onBreakpointChange}
        rowHeight={100}
        width={1600}
      >
        {(item) => <div key={item.id}>Item {item.id}</div>}
      </ResponsiveGridContainer>
    )

    expect(onBreakpointChange).toHaveBeenCalledWith('custom-unknown', 12)
  })

  it('renders no tiles when no breakpoint layout is defined', () => {
    const { container } = render(
      <ResponsiveGridContainer layouts={{}} width={1250}>{item => item.id}</ResponsiveGridContainer>
    )
    expect(container.querySelectorAll('[data-grid-id]')).toHaveLength(0)
  })
})
