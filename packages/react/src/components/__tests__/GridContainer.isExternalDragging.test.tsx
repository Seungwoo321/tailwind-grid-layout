import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { GridContainer } from '../GridContainer'
import type { GridItem } from '../../types'

describe('GridContainer - isExternalDragging prop', () => {
  const existingTiles: GridItem[] = [
    { id: '1', x: 0, y: 0, w: 2, h: 2 },
    { id: '2', x: 2, y: 0, w: 2, h: 2 }
  ]

  const droppingItem = { w: 3, h: 2, previewX: 0, previewY: 0, isValidPosition: true }

  beforeEach(() => {
    Object.defineProperty(HTMLElement.prototype, 'offsetWidth', {
      configurable: true,
      get: function() {
        return this.classList?.contains('tailwind-grid-layout') ? 800 : 100
      }
    })
  })

  it('should not show dropping preview when isExternalDragging is false', () => {
    render(
      <GridContainer
        items={existingTiles}
        droppingItem={droppingItem}
        isExternalDragging={false}
      >
        {(item) => <div>{item.id}</div>}
      </GridContainer>
    )

    expect(screen.queryByText('Drop here')).not.toBeInTheDocument()
  })

  it('should show dropping preview when isExternalDragging is true', () => {
    render(
      <GridContainer
        items={existingTiles}
        droppingItem={droppingItem}
        isExternalDragging={true}
      >
        {(item) => <div>{item.id}</div>}
      </GridContainer>
    )

    expect(screen.getByText('Drop here')).toBeInTheDocument()
  })

  it('should not show dropping preview without droppingItem even if isExternalDragging is true', () => {
    render(
      <GridContainer
        items={existingTiles}
        droppingItem={undefined}
        isExternalDragging={true}
      >
        {(item) => <div>{item.id}</div>}
      </GridContainer>
    )

    expect(screen.queryByText('Drop here')).not.toBeInTheDocument()
  })

  it('should not show dropping preview when only droppingItem is provided (backward compatibility)', () => {
    render(
      <GridContainer
        items={existingTiles}
        droppingItem={droppingItem}
      >
        {(item) => <div>{item.id}</div>}
      </GridContainer>
    )

    expect(screen.queryByText('Drop here')).not.toBeInTheDocument()
  })

  it('should apply correct styles to dropping preview', () => {
    const { container } = render(
      <GridContainer
        items={existingTiles}
        droppingItem={droppingItem}
        isExternalDragging={true}
        containerPadding={[20, 20]}
        rowHeight={60}
        gap={10}
      >
        {(item) => <div>{item.id}</div>}
      </GridContainer>
    )

    const dropPreview = screen.getByText('Drop here').parentElement
    expect(dropPreview).toHaveClass('absolute', 'bg-green-200', 'border-2', 'border-dashed', 'border-green-400')
    expect(dropPreview).toHaveClass('rounded', 'opacity-75', 'pointer-events-none')
    expect(dropPreview).toHaveClass('flex', 'items-center', 'justify-center')
  })

  it('should work correctly with autoSize enabled', () => {
    render(
      <GridContainer
        items={existingTiles}
        droppingItem={droppingItem}
        isExternalDragging={true}
        autoSize={true}
      >
        {(item) => <div>{item.id}</div>}
      </GridContainer>
    )

    expect(screen.getByText('Drop here')).toBeInTheDocument()
  })

  it('should work correctly with autoSize disabled', () => {
    render(
      <GridContainer
        items={existingTiles}
        droppingItem={droppingItem}
        isExternalDragging={true}
        autoSize={false}
        style={{ height: '500px' }}
      >
        {(item) => <div>{item.id}</div>}
      </GridContainer>
    )

    expect(screen.getByText('Drop here')).toBeInTheDocument()
  })
})
