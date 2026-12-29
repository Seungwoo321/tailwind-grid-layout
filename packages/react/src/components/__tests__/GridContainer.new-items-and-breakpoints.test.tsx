import { describe, it, expect, vi } from 'vitest'
import { render } from '@testing-library/react'
import { GridContainer } from '../GridContainer'
import { ResponsiveGridContainer } from '../ResponsiveGridContainer'
import type { GridItem, BreakpointLayouts } from '../../types'

describe('GridContainer / new-items-and-breakpoints', () => {
  it('should render a newly inserted tile', () => {
    const initialItems: GridItem[] = [
      { id: 'existing', x: 1, y: 1, w: 2, h: 2 }
    ]

    const { rerender } = render(
      <GridContainer
        items={initialItems}
        cols={12}
        rowHeight={100}
        gap={10}
      >
        {(item) => <div key={item.id}>{item.id}</div>}
      </GridContainer>
    )

    const itemsWithNewItem: GridItem[] = [
      { id: 'existing', x: 1, y: 1, w: 2, h: 2 },
      { id: 'totally-new-item', x: 5, y: 5, w: 1, h: 1 }
    ]

    rerender(
      <GridContainer
        items={itemsWithNewItem}
        cols={12}
        rowHeight={100}
        gap={10}
      >
        {(item) => <div key={item.id}>{item.id}</div>}
      </GridContainer>
    )

    expect(document.body.textContent).toContain('totally-new-item')
  })

  it('should report 12 columns for a custom breakpoint', () => {
    const layouts: BreakpointLayouts = {
      'super-custom': [{ id: '1', x: 0, y: 0, w: 3, h: 2 }]
    }

    const customBreakpoints = {
      'super-custom': 2000
    }

    const limitedCols = {
      lg: 10
    }

    const onBreakpointChange = vi.fn()

    render(
      <ResponsiveGridContainer
        layouts={layouts}
        breakpoints={customBreakpoints}
        cols={limitedCols}
        onBreakpointChange={onBreakpointChange}
        rowHeight={100}
        width={2100}
      >
        {(item) => <div key={item.id}>{item.id}</div>}
      </ResponsiveGridContainer>
    )

    expect(onBreakpointChange).toHaveBeenCalledWith('super-custom', 12)
  })

  it('should test both edge cases together', () => {
    const { rerender: rerenderGrid } = render(
      <GridContainer
        items={[{ id: 'old', x: 0, y: 0, w: 1, h: 1 }]}
        cols={6}
        rowHeight={50}
      >
        {(item) => <div key={item.id}>Grid-{item.id}</div>}
      </GridContainer>
    )

    rerenderGrid(
      <GridContainer
        items={[
          { id: 'old', x: 0, y: 0, w: 1, h: 1 },
          { id: 'new', x: 2, y: 2, w: 1, h: 1 }
        ]}
        cols={6}
        rowHeight={50}
      >
        {(item) => <div key={item.id}>Grid-{item.id}</div>}
      </GridContainer>
    )

    const onBreakpointChange = vi.fn()
    render(
      <ResponsiveGridContainer
        layouts={{
          'unique-bp': [{ id: '2', x: 0, y: 0, w: 2, h: 2 }]
        }}
        breakpoints={{ 'unique-bp': 1800 }}
        cols={{}}
        onBreakpointChange={onBreakpointChange}
        rowHeight={80}
        width={1900}
      >
        {(item) => <div key={item.id}>Resp-{item.id}</div>}
      </ResponsiveGridContainer>
    )

    expect(document.body.textContent).toContain('Grid-new')
    expect(document.body.textContent).toContain('Resp-2')
    expect(onBreakpointChange).toHaveBeenCalledWith('unique-bp', 12)
  })
})
