import React from 'react'
import { isVisibleHandle, itemClass, shouldStartDrag, preventDefaultTouchEvent } from '@tailwind-grid-layout/core'
import { GridItem, ResizeState } from '../types'
import { ResizeHandle } from './ResizeHandle'

interface GridItemComponentProps {
  item: GridItem
  position: { left: number; top: number; width: number; height: number }
  isDragging: boolean
  isResizing: boolean
  isColliding?: boolean
  isDraggable: boolean
  isResizable: boolean
  resizeHandles?: Array<'s' | 'w' | 'e' | 'n' | 'sw' | 'nw' | 'se' | 'ne'>
  draggableCancel?: string
  draggableHandle?: string
  onDragStart: (itemId: string, e: React.MouseEvent | React.TouchEvent | React.PointerEvent) => void
  onResizeStart: (itemId: string, handle: ResizeState['resizeHandle'], e: React.MouseEvent | React.TouchEvent | React.PointerEvent) => void
  children: React.ReactNode
}

export const GridItemComponent: React.FC<GridItemComponentProps> = ({
  item,
  position,
  isDragging,
  isResizing,
  isColliding = false,
  isDraggable,
  isResizable,
  resizeHandles = ['se'],
  draggableCancel,
  draggableHandle,
  onDragStart,
  onResizeStart,
  children
}) => {
  const canDrag = (root: Element, target: HTMLElement) =>
    (!draggableHandle || root.contains(target.closest(draggableHandle))) &&
    shouldStartDrag(target, item, isDraggable, draggableCancel)

  const reserveTouchDrag = (root: HTMLDivElement) => {
    const reserve = (event: TouchEvent) => {
      if (canDrag(root, event.target as HTMLElement)) preventDefaultTouchEvent(event)
    }
    root.addEventListener('touchstart', reserve, { passive: false })
    return () => root.removeEventListener('touchstart', reserve)
  }

  const startDragIfAllowed = (e: React.MouseEvent | React.TouchEvent | React.PointerEvent) => {
    if (canDrag(e.currentTarget, e.target as HTMLElement)) onDragStart(item.id, e)
  }

  return (
    <div
      ref={reserveTouchDrag}
      data-grid-id={item.id}
      className={itemClass(item, { isDragging, isResizing, isColliding, isDraggable })}
      style={{
        left: `${position.left}px`,
        top: `${position.top}px`,
        width: `${position.width}px`,
        height: `${position.height}px`,
        transform: isDragging ? 'scale(1.02)' : 'scale(1)'
      }}
      onMouseDown={startDragIfAllowed}
      onTouchStart={(e) => {
        startDragIfAllowed(e)
        e.stopPropagation()
      }}
      onDoubleClick={(e) => e.preventDefault()}
    >
      <div className="relative z-0 h-full w-full">
        {children}
      </div>

      {isResizable && (
        <>
          {resizeHandles.map(handle => (
            <ResizeHandle
              key={handle}
              position={handle}
              onMouseDown={(e) => onResizeStart(item.id, handle, e)}
              isActive={true}
              isVisible={isVisibleHandle(handle)}
            />
          ))}
        </>
      )}
    </div>
  )
}
