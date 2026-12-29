import type { ReactNode, CSSProperties } from 'react'
import type { GridItem, CompactType, ResizeHandle } from '@tailwind-grid-layout/core'

export * from '@tailwind-grid-layout/core'

export interface GridContainerProps {
  items: GridItem[]
  children: (item: GridItem) => ReactNode
  cols?: number
  rowHeight?: number
  gap?: number
  margin?: [number, number]
  containerPadding?: [number, number]
  maxRows?: number
  isDraggable?: boolean
  isResizable?: boolean
  preventCollision?: boolean
  allowOverlap?: boolean
  isBounded?: boolean
  compactType?: CompactType
  resizeHandles?: ResizeHandle[]
  draggableCancel?: string
  draggableHandle?: string
  className?: string
  style?: CSSProperties
  autoSize?: boolean
  preserveInitialHeight?: boolean
  verticalCompact?: boolean
  transformScale?: number
  droppingItem?: Partial<GridItem> & {
    previewX?: number
    previewY?: number
    isValidPosition?: boolean
  }
  isExternalDragging?: boolean
  onLayoutChange?: (layout: GridItem[]) => void
  onDragStart?: (layout: GridItem[], oldItem: GridItem, newItem: GridItem, placeholder: GridItem, e: MouseEvent | TouchEvent | PointerEvent, element: HTMLElement) => void
  onDrag?: (layout: GridItem[], oldItem: GridItem, newItem: GridItem, placeholder: GridItem, e: MouseEvent | TouchEvent | PointerEvent, element: HTMLElement) => void
  onDragStop?: (layout: GridItem[], oldItem: GridItem, newItem: GridItem, placeholder: GridItem, e: MouseEvent | TouchEvent | PointerEvent, element: HTMLElement) => void
  onResizeStart?: (layout: GridItem[], oldItem: GridItem, newItem: GridItem, placeholder: GridItem, e: MouseEvent | TouchEvent | PointerEvent, element: HTMLElement) => void
  onResize?: (layout: GridItem[], oldItem: GridItem, newItem: GridItem, placeholder: GridItem, e: MouseEvent | TouchEvent | PointerEvent, element: HTMLElement) => void
  onResizeStop?: (layout: GridItem[], oldItem: GridItem, newItem: GridItem, placeholder: GridItem, e: MouseEvent | TouchEvent | PointerEvent, element: HTMLElement) => void
  onDrop?: (e: DragEvent) => void
}
