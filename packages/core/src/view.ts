import { getPixelPosition, compactLayout } from './utils/grid'
import { cn } from './utils/cn'
import type { ResizeHandleDir } from './interaction/resize'
import type {
  GridItem,
  GridPosition,
  CompactType,
  DragState,
  ResizeState
} from './types'

export interface GridViewConfig {
  cols: number
  rowHeight: number
  gap: number
  margin?: [number, number]
  containerPadding: [number, number]
  containerWidth: number
}

export interface ItemBox {
  left: number
  top: number
  width: number
  height: number
}

export function styleToString(style: Record<string, string | number>): string {
  return Object.entries(style)
    .map(([property, value]) => `${property.replace(/[A-Z]/g, letter => '-' + letter.toLowerCase())}:${typeof value === 'number' ? `${value}px` : value}`)
    .join(';')
}

export function mergeItems(
  prevLayout: GridItem[],
  items: GridItem[],
  cols: number,
  compactType: CompactType,
  allowOverlap = false
): GridItem[] {
  const prevIds = new Set(prevLayout.map(i => i.id))
  const newIds = new Set(items.map(i => i.id))
  const hasNewItems = items.some(i => !prevIds.has(i.id))
  const hasRemovedItems = prevLayout.some(i => !newIds.has(i.id))

  if (hasNewItems || hasRemovedItems) {
    const existing = new Map(prevLayout.map(i => [i.id, i]))
    const merged = items.map(i => {
      const live = existing.get(i.id)
      return live ? { ...i, x: live.x, y: live.y, w: live.w, h: live.h } : i
    })
    return allowOverlap ? merged : compactLayout(merged, cols, compactType)
  }

  return items.map(i => ({ ...i }))
}

export function computeItemBox(
  item: GridItem,
  isDragging: boolean,
  isResizing: boolean,
  dragState: DragState,
  resizeState: ResizeState,
  config: GridViewConfig,
  containerRect: { left: number; top: number } | null
): ItemBox {
  const { cols, rowHeight, gap, margin, containerPadding, containerWidth } = config
  let box: ItemBox = getPixelPosition(item, cols, rowHeight, gap, containerWidth, margin, containerPadding)

  if (isDragging && dragState.currentMousePos && containerRect) {
    box = {
      ...box,
      left: dragState.currentMousePos.x - containerRect.left - dragState.dragOffset.x,
      top: dragState.currentMousePos.y - containerRect.top - dragState.dragOffset.y
    }
  }

  if (isResizing && resizeState.currentPixelSize && resizeState.currentPixelPos) {
    box = {
      left: containerPadding[0] + resizeState.currentPixelPos.x,
      top: containerPadding[1] + resizeState.currentPixelPos.y,
      width: resizeState.currentPixelSize.w,
      height: resizeState.currentPixelSize.h
    }
  }

  return box
}

export function pixelBoxFor(item: GridPosition, config: GridViewConfig): ItemBox {
  return getPixelPosition(
    item,
    config.cols,
    config.rowHeight,
    config.gap,
    config.containerWidth,
    config.margin,
    config.containerPadding
  )
}

export function computeInitialHeight(
  items: GridItem[],
  rowHeight: number,
  gap: number,
  margin?: [number, number]
): number {
  const vertMargin = margin ? margin[1] : gap
  const heights = items.map(item => (item.y + item.h) * (rowHeight + vertMargin))
  return heights.length > 0 ? Math.max(...heights) : 0
}

export function computeContainerHeightStyle(
  layout: GridItem[],
  config: GridViewConfig,
  options: { autoSize: boolean; preserveInitialHeight: boolean; initialHeight: number | null }
): Record<string, string> {
  const { rowHeight, gap, margin, containerPadding } = config
  const verticalMargin = margin ? margin[1] : gap
  const heights = layout.map(item => (item.y + item.h) * (rowHeight + verticalMargin))
  const calculatedHeight = heights.length > 0 ? Math.max(...heights) : 0

  const autoSizeHeight = options.autoSize ? calculatedHeight + containerPadding[1] * 2 : undefined
  const preservedMinHeight =
    options.preserveInitialHeight && options.initialHeight !== null
      ? options.initialHeight + containerPadding[1] * 2
      : undefined

  if (options.preserveInitialHeight && !options.autoSize && preservedMinHeight !== undefined) {
    return { height: `${preservedMinHeight}px` }
  }
  if (autoSizeHeight !== undefined && preservedMinHeight !== undefined) {
    return { 'min-height': `${Math.max(autoSizeHeight, preservedMinHeight)}px` }
  }
  if (autoSizeHeight !== undefined) {
    return { 'min-height': `${autoSizeHeight}px` }
  }
  return {}
}

export function shouldStartDrag(
  target: HTMLElement,
  item: GridItem,
  isDraggable: boolean,
  draggableCancel?: string
): boolean {
  if (item.static) return false

  const isResizeHandle =
    target.closest('.react-grid-layout__resize-handle') ||
    target.closest('[data-testid^="resize-handle-"]')
  if (isResizeHandle) return false

  const isDragHandle = target.closest('.grid-drag-handle')
  const isActionButton = target.closest('.grid-actions, button, a')
  const isCancelled = draggableCancel ? !!target.closest(draggableCancel) : false

  return isDraggable && (!!isDragHandle || !target.closest('.grid-drag-handle')) && !isActionButton && !isCancelled
}

export function isVisibleHandle(handle: ResizeHandleDir): boolean {
  return ['se', 'sw', 'ne', 'nw'].includes(handle)
}

export function itemClass(
  item: GridItem,
  state: { isDragging: boolean; isResizing: boolean; isColliding: boolean; isDraggable: boolean }
): string {
  const cursor = item.static
    ? 'cursor-not-allowed'
    : state.isDraggable
      ? 'cursor-grab'
      : 'cursor-default'

  return cn(
    'absolute isolate',
    !state.isDragging && 'transition-all duration-200',
    state.isDragging && 'opacity-80 z-50 cursor-grabbing shadow-2xl',
    state.isResizing && 'z-40',
    state.isColliding && 'ring-1 ring-gray-400 shadow-inner',
    !state.isDragging && !state.isResizing && 'hover:z-30',
    !state.isDragging && cursor,
    item.className
  )
}

const CORNER_SVG =
  'url("data:image/svg+xml;base64,PD94bWwgdmVyc2lvbj0iMS4wIiBzdGFuZGFsb25lPSJubyI/Pg08IS0tIEdlbmVyYXRvcjogQWRvYmUgRmlyZXdvcmtzIENTNiwgRXhwb3J0IFNWRyBFeHRlbnNpb24gYnkgQWFyb24gQmVhbGwgKGh0dHA6Ly9maXJld29ya3MuYWJlYWxsLmNvbSkgLiBWZXJzaW9uOiAwLjYuMSAgLS0+DTwhRE9DVFlQRSBzdmcgUFVCTElDICItLy9XM0MvL0RURCBTVkcgMS4xLy9FTiIgImh0dHA6Ly93d3cudzMub3JnL0dyYXBoaWNzL1NWRy8xLjEvRFREL3N2ZzExLmR0ZCI+DTxzdmcgaWQ9IlVudGl0bGVkLVBhZ2UlMjAxIiB2aWV3Qm94PSIwIDAgNiA2IiBzdHlsZT0iYmFja2dyb3VuZC1jb2xvcjojZmZmZmZmMDAiIHZlcnNpb249IjEuMSINCXhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyIgeG1sbnM6eGxpbms9Imh0dHA6Ly93d3cudzMub3JnLzE5OTkveGxpbmsiIHhtbDpzcGFjZT0icHJlc2VydmUiDQl4PSIwcHgiIHk9IjBweCIgd2lkdGg9IjZweCIgaGVpZ2h0PSI2cHgiDT4NCTxnIG9wYWNpdHk9IjAuMzAyIj4NCQk8cGF0aCBkPSJNIDYgNiBMIDAgNiBMIDAgNC4yIEwgNCA0LjIgTCA0LjIgNC4yIEwgNC4yIDAgTCA2IDAgTCA2IDYgTCA2IDYgWiIgZmlsbD0iIzAwMDAwMCIvPg0JPC9nPg08L3N2Zz4=")'

const cornerPos: Record<string, Record<string, string>> = {
  se: { bottom: '0px', right: '0px', cursor: 'se-resize' },
  sw: { bottom: '0px', left: '0px', cursor: 'sw-resize' },
  ne: { top: '0px', right: '0px', cursor: 'ne-resize' },
  nw: { top: '0px', left: '0px', cursor: 'nw-resize' }
}
const cornerTransform: Record<string, string> = {
  sw: 'scaleX(-1)',
  ne: 'scaleY(-1)',
  nw: 'scale(-1, -1)'
}
const edgeClass: Record<string, string> = {
  n: 'top-0 left-1/2 -translate-x-1/2 w-16 h-4 cursor-n-resize',
  s: 'bottom-0 left-1/2 -translate-x-1/2 w-16 h-4 cursor-s-resize',
  e: 'right-0 top-1/2 -translate-y-1/2 w-4 h-16 cursor-e-resize',
  w: 'left-0 top-1/2 -translate-y-1/2 w-4 h-16 cursor-w-resize'
}

export interface HandleView {
  kind: 'corner' | 'edge' | 'none'
  testid: string
  class: string
  style: string
}

export function resizeHandleView(
  position: ResizeHandleDir,
  isActive: boolean,
  isVisible: boolean
): HandleView {
  const testid = `resize-handle-${position}`

  if (cornerPos[position] && isVisible) {
    return {
      kind: 'corner',
      testid,
      class: cn(
        'react-grid-layout__resize-handle',
        'absolute w-5 h-5',
        isActive ? '' : 'cursor-not-allowed opacity-50',
        'z-50',
        'touch-none'
      ),
      style: styleToString({
        ...cornerPos[position],
        backgroundImage: CORNER_SVG,
        backgroundPosition: 'bottom right',
        backgroundRepeat: 'no-repeat',
        backgroundOrigin: 'content-box',
        boxSizing: 'border-box',
        ...(cornerTransform[position] ? { transform: cornerTransform[position] } : {}),
        padding: '3px'
      })
    }
  }

  if (edgeClass[position]) {
    return {
      kind: 'edge',
      testid,
      class: cn('absolute', edgeClass[position], !isActive && 'pointer-events-none', 'z-20', 'touch-none'),
      style: styleToString({ cursor: isActive ? position + '-resize' : 'not-allowed' })
    }
  }

  return { kind: 'none', testid, class: '', style: '' }
}
