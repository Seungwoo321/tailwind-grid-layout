import React, { useState, useRef } from 'react'
import { GridContainer } from './GridContainer'
import type { GridItem, GridContainerProps } from '../types'
import { checkCollision, cn, getGridUnits, type GridPosition } from '@tailwind-grid-layout/core'

export interface DroppableGridContainerProps extends Omit<GridContainerProps, 'onDrop'> {
  onDrop?: (item: GridItem) => void
  droppingItem?: Partial<GridItem>
}

export function DroppableGridContainer({
  onDrop,
  droppingItem = { w: 2, h: 2 },
  className,
  ...props
}: DroppableGridContainerProps) {
  const [isDraggingOver, setIsDraggingOver] = useState(false)
  const [previewPosition, setPreviewPosition] = useState<GridPosition | null>(null)
  const previewAllowed = !previewPosition || (
    previewPosition.y + previewPosition.h <= (props.maxRows ?? Infinity) &&
    (props.allowOverlap || !props.items.some(item =>
      (props.preventCollision || item.static) && checkCollision(item, previewPosition)
    ))
  )
  const containerRef = useRef<HTMLDivElement>(null)

  const positionFor = (e: React.DragEvent, rect: DOMRect) => {
    const { cols = 12, rowHeight = 60, gap = 16, margin, containerPadding = [16, 16] } = props
    const { gridUnitW, gridUnitH } = getGridUnits({
      cols, rowHeight, gap, margin, containerPadding, containerWidth: rect.width
    })
    const w = Math.min(cols, droppingItem.w || 2)
    const h = droppingItem.h || 2
    const col = Math.floor((e.clientX - rect.left - containerPadding[0]) / gridUnitW)
    const row = Math.floor((e.clientY - rect.top - containerPadding[1]) / gridUnitH)
    return {
      x: Number.isFinite(col) ? Math.max(0, Math.min(col, cols - w)) : 0,
      y: Number.isFinite(row) ? Math.max(0, row) : 0,
      w,
      h
    }
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'copy'
    setIsDraggingOver(true)

    const rect = containerRef.current?.getBoundingClientRect()
    if (!rect) return

    const position = positionFor(e, rect)
    setPreviewPosition(position)
  }

  const handleDragLeave = (e: React.DragEvent) => {
    const rect = containerRef.current?.getBoundingClientRect()
    if (rect) {
      const { clientX, clientY } = e
      const isOutsideBounds =
        clientX < rect.left ||
        clientX > rect.right ||
        clientY < rect.top ||
        clientY > rect.bottom

      if (isOutsideBounds) {
        setIsDraggingOver(false)
        setPreviewPosition(null)
      }
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDraggingOver(false)
    setPreviewPosition(null)

    const data = e.dataTransfer.getData('application/json')
    if (!data) return

    let droppedData
    try {
      droppedData = JSON.parse(data)
    } catch (error) {
      console.error('Failed to parse dropped data:', error)
      return
    }
    const rect = containerRef.current?.getBoundingClientRect()
    if (!rect || !droppedData || typeof droppedData !== 'object' || Array.isArray(droppedData)) return
    const position = positionFor(e, rect)
    onDrop?.({
      ...droppedData,
      id: droppedData.id || `dropped-${Date.now()}`,
      ...position,
    })
  }

  return (
    <div
      ref={containerRef}
      className={cn(
        'relative',
        isDraggingOver && 'ring-2 ring-blue-500 ring-offset-2 rounded-lg',
        className
      )}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <GridContainer
        {...props}
        droppingItem={isDraggingOver && previewPosition ? {
          ...droppingItem,
          w: previewPosition.w,
          h: previewPosition.h,
          previewX: previewPosition.x,
          previewY: previewPosition.y,
          isValidPosition: previewAllowed
        } : undefined}
        isExternalDragging={isDraggingOver}
      />
      {isDraggingOver && (
        <div className="absolute inset-0 bg-blue-500/10 rounded-lg pointer-events-none" />
      )}
    </div>
  )
}
