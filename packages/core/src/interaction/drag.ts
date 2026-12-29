import type { GridItem, GridPosition, CompactType } from '../types'
import {
  calculateGridPosition,
  moveItems,
  getAllCollisions
} from '../utils/grid'

import { settleLayout } from './settle'
import type { Position as ViewportPoint } from '../utils/touch'
export interface DragMoveConfig {
  cols: number
  rowHeight: number
  gap: number
  margin?: [number, number]
  containerPadding: [number, number]
  containerWidth: number
  maxRows?: number
  preventCollision: boolean
  allowOverlap: boolean
  isBounded: boolean
  compactType: CompactType
}

export interface DragMoveInput {
  pointer: ViewportPoint
  containerRect: Pick<DOMRect, 'left' | 'top'>
  dragOffset: { x: number; y: number }
  draggedItemId: string
  originalPosition: GridPosition
  layout: GridItem[]
  config: DragMoveConfig
}

export interface DragMoveResult {
  layout: GridItem[]
  placeholder: GridPosition
}

export function computeDragMove(input: DragMoveInput): DragMoveResult | null {
  const { pointer, containerRect, dragOffset, draggedItemId, originalPosition, layout, config } = input
  const {
    cols, rowHeight, gap, margin, containerPadding, containerWidth,
    maxRows, preventCollision, allowOverlap, isBounded
  } = config

  const contentX = pointer.x - containerRect.left - dragOffset.x - containerPadding[0]
  const contentY = pointer.y - containerRect.top - dragOffset.y - containerPadding[1]

  const { col, row } = calculateGridPosition(contentX, contentY, cols, rowHeight, gap, containerWidth, margin, containerPadding)

  const draggedItem = layout.find(i => i.id === draggedItemId)
  if (!draggedItem || draggedItem.static) return null

  const newPosition: GridPosition = {
    x: Math.max(0, Math.min(cols - draggedItem.w, col)),
    y: Math.max(0, row),
    w: draggedItem.w,
    h: draggedItem.h
  }

  if (maxRows && newPosition.y + newPosition.h > maxRows) {
    newPosition.y = Math.max(0, maxRows - newPosition.h)
  }

  if (isBounded) {
    newPosition.x = Math.max(0, Math.min(cols - newPosition.w, newPosition.x))
    newPosition.y = Math.max(0, newPosition.y)
  }

  const candidate = { ...draggedItem, ...newPosition }
  let finalLayout: GridItem[]
  if (allowOverlap || preventCollision) {
    if (!allowOverlap && getAllCollisions(layout, candidate).length) return null
    finalLayout = layout.map(item => item.id === draggedItemId ? candidate : item)
  } else {
    const originalWithId = { ...draggedItem, ...originalPosition }
    finalLayout = moveItems(layout, candidate, cols, originalWithId)
    if (finalLayout === layout) return null
  }

  const settled = settleLayout(finalLayout, draggedItemId, config)
  if (!settled) return null
  const { x, y, w, h } = settled.find(tile => tile.id === draggedItemId)!
  return { layout: settled, placeholder: { x, y, w, h } }
}
