import React, { useRef, useState, useCallback, useEffect } from 'react'
import {
  cn, computeContainerHeightStyle, computeInitialHeight,
  computeItemBox, mergeItems, pixelBoxFor
} from '@tailwind-grid-layout/core'
import { GridItem, GridContainerProps } from '../types'
import { GridItemComponent } from './GridItem'
import { useResize } from '../hooks/useResize'
import { useDrag } from '../hooks/useDrag'

export const GridContainer: React.FC<GridContainerProps> = ({
  cols = 12,
  rowHeight = 60,
  gap = 16,
  margin,
  containerPadding = [16, 16],
  maxRows,
  isDraggable = true,
  isResizable = true,
  preventCollision = false,
  allowOverlap = false,
  isBounded = true,
  compactType = 'vertical',
  resizeHandles = ['se'],
  draggableCancel,
  draggableHandle,
  autoSize = true,
  preserveInitialHeight = false,
  verticalCompact: _verticalCompact = true,
  transformScale: _transformScale = 1,
  droppingItem,
  isExternalDragging = false,
  onLayoutChange,
  onDragStart,
  onDrag,
  onDragStop,
  onResizeStart,
  onResize,
  onResizeStop,
  onDrop: _onDrop,
  items,
  children,
  className,
  style
}) => {
  const containerRef = useRef<HTMLDivElement>(null)
  const [containerWidth, setContainerWidth] = useState(0)
  const [layout, setLayout] = useState<GridItem[]>(items)

  const viewConfig = { cols, rowHeight, gap, margin, containerPadding, containerWidth }
  const initialHeightRef = useRef<number | null>(null)
  if (preserveInitialHeight && initialHeightRef.current === null) {
    initialHeightRef.current = computeInitialHeight(items, rowHeight, gap, margin)
  }

  useEffect(() => {
    setLayout(prev => mergeItems(prev, items, cols, compactType, allowOverlap))
  }, [items, cols, compactType, allowOverlap])

  useEffect(() => {
    const updateContainerWidth = () => {
      if (containerRef.current) {
        setContainerWidth(containerRef.current.offsetWidth)
      }
    }

    updateContainerWidth()

    if (typeof ResizeObserver !== 'undefined' && containerRef.current) {
      const resizeObserver = new ResizeObserver(updateContainerWidth)
      resizeObserver.observe(containerRef.current)
      return () => resizeObserver.disconnect()
    } else {
      window.addEventListener('resize', updateContainerWidth)
      return () => window.removeEventListener('resize', updateContainerWidth)
    }
  }, [containerPadding])

  const commitLayout = useCallback((newLayout: GridItem[]) => {
    setLayout(newLayout)
    onLayoutChange?.(newLayout)
  }, [onLayoutChange])

  const { resizeState, handleResizeStart } = useResize({
    cols,
    rowHeight,
    gap,
    margin,
    containerPadding,
    containerWidth,
    maxRows,
    preventCollision,
    allowOverlap,
    compactType,
    layout,
    setLayout,
    updateLayout: commitLayout,
    containerRef: containerRef as React.RefObject<HTMLDivElement>,
    onResizeStart,
    onResize,
    onResizeStop
  })

  const { dragState, handleDragStart } = useDrag({
    cols,
    rowHeight,
    gap,
    margin,
    containerPadding,
    containerWidth,
    maxRows,
    preventCollision,
    allowOverlap,
    isBounded,
    compactType,
    layout,
    setLayout,
    updateLayout: commitLayout,
    containerRef: containerRef as React.RefObject<HTMLDivElement>,
    onDragStart,
    onDrag,
    onDragStop
  })

  const heightStyle = computeContainerHeightStyle(layout, viewConfig, {
    autoSize, preserveInitialHeight, initialHeight: initialHeightRef.current
  })

  return (
    <div
      ref={containerRef}
      className={cn(
        'tailwind-grid-layout relative w-full overflow-auto',
        dragState.isDragging && 'dragging select-none',
        resizeState.isResizing && 'resizing',
        className
      )}
      style={{
        height: heightStyle.height,
        minHeight: heightStyle['min-height'],
        padding: `${containerPadding[1]}px ${containerPadding[0]}px`,
        ...style
      }}
    >
      {layout.map(item => {
        const isDragging = dragState.draggedItem === item.id
        const isResizing = resizeState.resizedItem === item.id
        const position = computeItemBox(
          item, isDragging, isResizing, dragState, resizeState, viewConfig,
          isDragging && containerRef.current ? containerRef.current.getBoundingClientRect() : null
        )

        return (
          <GridItemComponent
            key={item.id}
            item={item}
            position={position}
            isDragging={isDragging}
            isResizing={isResizing}
            isColliding={isResizing && resizeState.isColliding}
            isDraggable={isDraggable && item.isDraggable !== false && !item.static}
            isResizable={isResizable && item.isResizable !== false && !item.static}
            resizeHandles={resizeHandles}
            draggableCancel={draggableCancel}
            draggableHandle={draggableHandle}
            onDragStart={handleDragStart}
            onResizeStart={handleResizeStart}
          >
            {children(item)}
          </GridItemComponent>
        )
      })}

      {dragState.isDragging && dragState.placeholder && (
        <div
          className="absolute rounded-lg transition-all duration-300 pointer-events-none"
          style={{
            ...pixelBoxFor(dragState.placeholder, viewConfig),
            zIndex: 9,
            background: 'rgba(59, 130, 246, 0.15)',
            border: '2px dashed rgb(59, 130, 246)',
            boxSizing: 'border-box'
          }}
        />
      )}

      {resizeState.isResizing && resizeState.resizedItem && (() => {
        const resizedItem = layout.find(i => i.id === resizeState.resizedItem)
        if (!resizedItem) return null

        return (
          <div
            className="absolute rounded-lg transition-all duration-200 pointer-events-none"
            style={{
              ...pixelBoxFor(resizedItem, viewConfig),
              zIndex: 8,
              background: 'rgba(59, 130, 246, 0.1)',
              border: '2px dashed rgb(59, 130, 246)',
              boxSizing: 'border-box'
            }}
          />
        )
      })()}

      {droppingItem && isExternalDragging && !dragState.isDragging && (() => {
        const previewX = droppingItem.previewX ?? 0
        const previewY = droppingItem.previewY ?? 0
        const previewW = droppingItem.w || 2
        const previewH = droppingItem.h || 2
        const isValidPosition = droppingItem.isValidPosition ?? true

        const dropPreview = { x: previewX, y: previewY, w: previewW, h: previewH }
        const position = containerWidth > 0
          ? pixelBoxFor(dropPreview, viewConfig)
          : { left: containerPadding[0], top: containerPadding[1], width: 0, height: 0 }

        return (
          <div
            className={cn(
              "absolute border-2 border-dashed rounded opacity-75 pointer-events-none flex items-center justify-center transition-all duration-150",
              isValidPosition
                ? "bg-green-200 border-green-400"
                : "bg-red-200 border-red-400"
            )}
            style={{
              width: position.width,
              height: position.height,
              left: position.left,
              top: position.top,
              transform: 'translate3d(0, 0, 0)'
            }}
          >
            <span className={cn(
              "font-medium",
              isValidPosition ? "text-green-600" : "text-red-600"
            )}>
              {isValidPosition ? 'Drop here' : 'Invalid position'}
            </span>
          </div>
        )
      })()}
    </div>
  )
}
