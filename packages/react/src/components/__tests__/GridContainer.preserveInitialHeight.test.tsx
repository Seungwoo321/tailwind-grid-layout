import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { GridContainer } from '../GridContainer'
import { GridItem } from '../../types'

describe('GridContainer preserveInitialHeight', () => {
  const fourRowLayout: GridItem[] = [
    { id: 'item1', x: 0, y: 0, w: 3, h: 2 },
    { id: 'item2', x: 3, y: 0, w: 3, h: 3 },
    { id: 'item3', x: 0, y: 2, w: 3, h: 2 },
  ]

  const defaultProps = {
    items: fourRowLayout,
    cols: 12,
    rowHeight: 60,
    gap: 16,
    containerPadding: [16, 16] as [number, number],
    children: (item: GridItem) => <div data-testid={`item-${item.id}`}>{item.id}</div>,
  }

  it('should not set height/minHeight when preserveInitialHeight is false and autoSize is false', () => {
    const { container } = render(<GridContainer {...defaultProps} autoSize={false} />)
    const gridContainer = container.querySelector('.tailwind-grid-layout') as HTMLElement

    expect(gridContainer.style.height).toBe('')
    expect(gridContainer.style.minHeight).toBe('')
  })

  it('should use fixed height (not minHeight) when preserveInitialHeight is true and autoSize is false', () => {
    const { container } = render(
      <GridContainer {...defaultProps} preserveInitialHeight={true} autoSize={false} />
    )
    const gridContainer = container.querySelector('.tailwind-grid-layout') as HTMLElement

    const expectedHeight = 336

    expect(gridContainer.style.height).toBe(`${expectedHeight}px`)
    expect(gridContainer.style.minHeight).toBe('')
  })

  it('should preserve initial height even when layout changes', () => {
    const { container, rerender } = render(
      <GridContainer {...defaultProps} preserveInitialHeight={true} autoSize={false} />
    )
    const gridContainer = container.querySelector('.tailwind-grid-layout') as HTMLElement
    const initialHeight = gridContainer.style.height

    const smallerItems: GridItem[] = [
      { id: 'item1', x: 0, y: 0, w: 3, h: 1 },
    ]

    rerender(
      <GridContainer {...defaultProps} items={smallerItems} preserveInitialHeight={true} autoSize={false} />
    )

    expect(gridContainer.style.height).toBe(initialHeight)
  })

  it('should allow style prop to override height', () => {
    const { container } = render(
      <GridContainer
        {...defaultProps}
        preserveInitialHeight={true}
        autoSize={false}
        style={{ height: '500px' }}
      />
    )
    const gridContainer = container.querySelector('.tailwind-grid-layout') as HTMLElement

    expect(gridContainer.style.height).toBe('500px')
  })

  it('should use minHeight when both preserveInitialHeight and autoSize are enabled', () => {
    const tallItems: GridItem[] = [
      { id: 'item1', x: 0, y: 0, w: 3, h: 6 },
    ]

    const { container } = render(
      <GridContainer
        {...defaultProps}
        items={tallItems}
        preserveInitialHeight={true}
        autoSize={true}
      />
    )
    const gridContainer = container.querySelector('.tailwind-grid-layout') as HTMLElement

    const expectedHeight = 488

    expect(gridContainer.style.minHeight).toBe(`${expectedHeight}px`)
    expect(gridContainer.style.height).toBe('')
  })

  it('should work with different rowHeight and gap values', () => {
    const items: GridItem[] = [
      { id: 'item1', x: 0, y: 0, w: 3, h: 2 },
    ]

    const { container } = render(
      <GridContainer
        items={items}
        cols={12}
        rowHeight={100}
        gap={20}
        containerPadding={[10, 10] as [number, number]}
        preserveInitialHeight={true}
        autoSize={false}
        children={(item: GridItem) => <div>{item.id}</div>}
      />
    )
    const gridContainer = container.querySelector('.tailwind-grid-layout') as HTMLElement

    expect(gridContainer.style.height).toBe('260px')
  })

  it('should work with margin prop instead of gap', () => {
    const items: GridItem[] = [
      { id: 'item1', x: 0, y: 0, w: 3, h: 3 },
    ]

    const { container } = render(
      <GridContainer
        items={items}
        cols={12}
        rowHeight={60}
        gap={16}
        margin={[10, 20] as [number, number]}
        containerPadding={[16, 16] as [number, number]}
        preserveInitialHeight={true}
        autoSize={false}
        children={(item: GridItem) => <div>{item.id}</div>}
      />
    )
    const gridContainer = container.querySelector('.tailwind-grid-layout') as HTMLElement

    expect(gridContainer.style.height).toBe('272px')
  })

  it('should handle empty items array', () => {
    const { container } = render(
      <GridContainer
        items={[]}
        cols={12}
        rowHeight={60}
        gap={16}
        containerPadding={[16, 16] as [number, number]}
        preserveInitialHeight={true}
        autoSize={false}
        children={(item: GridItem) => <div>{item.id}</div>}
      />
    )
    const gridContainer = container.querySelector('.tailwind-grid-layout') as HTMLElement

    expect(gridContainer.style.height).toBe('32px')
  })

  it('should enable scroll when content exceeds fixed height', () => {
    const { container } = render(
      <GridContainer {...defaultProps} preserveInitialHeight={true} autoSize={false} />
    )
    const gridContainer = container.querySelector('.tailwind-grid-layout') as HTMLElement

    expect(gridContainer.classList.contains('overflow-auto')).toBe(true)

    expect(gridContainer.style.height).not.toBe('')
    expect(gridContainer.style.minHeight).toBe('')
  })
})
