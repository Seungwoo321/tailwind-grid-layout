import type { CompactType, GridItem, GridPosition } from '../types'
import { checkCollision, getAllCollisions } from '../utils/grid'

export type ResizeHandleDir = 'se' | 'sw' | 'ne' | 'nw' | 'n' | 's' | 'e' | 'w'

import { settleLayout } from './settle'
import type { Position as ViewportPoint } from '../utils/touch'
export interface ResizeMoveConfig {
  cols: number
  rowHeight: number
  gap: number
  margin?: [number, number]
  containerPadding: [number, number]
  containerWidth: number
  maxRows?: number
  compactType?: CompactType
  preventCollision?: boolean
  allowOverlap?: boolean
}

export interface ResizeMoveInput {
  pointer: ViewportPoint
  startPos: ViewportPoint
  startSize: Pick<GridPosition, 'w' | 'h'>
  originalPos: Pick<GridPosition, 'x' | 'y'>
  resizedItemId: string
  resizeHandle: ResizeHandleDir | null
  layout: GridItem[]
  config: ResizeMoveConfig
}

export interface ResizeMoveResult {
  layout: GridItem[]
  geometry: GridPosition
  pixel: { size: { w: number; h: number }; pos: { x: number; y: number } }
  isColliding: boolean
}

export function getGridUnits(config: ResizeMoveConfig) {
  const { cols, rowHeight, gap, margin, containerPadding, containerWidth } = config
  const horizontalMargin = margin ? margin[0] : gap
  const verticalMargin = margin ? margin[1] : gap
  const gridWidth = containerWidth - containerPadding[0] * 2
  const colWidth = (gridWidth - horizontalMargin * (cols - 1)) / cols
  const gridUnitW = colWidth + horizontalMargin
  const gridUnitH = rowHeight + verticalMargin
  return { horizontalMargin, verticalMargin, colWidth, gridUnitW, gridUnitH }
}

export function computeResizeMove(input: ResizeMoveInput): ResizeMoveResult | null {
  const { pointer, startPos, startSize, originalPos, resizedItemId, resizeHandle, layout, config } = input
  const { cols, rowHeight } = config

  const item = layout.find(i => i.id === resizedItemId)
  if (!item) return null

  const { horizontalMargin, verticalMargin, colWidth, gridUnitW, gridUnitH } = getGridUnits(config)

  const pixelDeltaX = pointer.x - startPos.x
  const pixelDeltaY = pointer.y - startPos.y

  const gridDeltaX = pixelDeltaX / gridUnitW
  const gridDeltaY = pixelDeltaY / gridUnitH

  const handle = resizeHandle ?? ''
  const west = handle.includes('w')
  const north = handle.includes('n')
  const right = originalPos.x + startSize.w
  const bottom = originalPos.y + startSize.h
  const availableWidth = west ? right : cols - originalPos.x
  const availableHeight = north ? bottom : (config.maxRows ?? Infinity) - originalPos.y
  const minW = item.minW ?? 1
  const minH = item.minH ?? 1
  const maxW = Math.min(item.maxW ?? Infinity, availableWidth)
  const maxH = Math.min(item.maxH ?? Infinity, availableHeight)
  if (maxW < minW || maxH < minH) return null

  const deltaW = west ? -Math.round(gridDeltaX) : handle.includes('e') ? Math.round(gridDeltaX) : 0
  const deltaH = north ? -Math.round(gridDeltaY) : handle.includes('s') ? Math.round(gridDeltaY) : 0
  const constrainedW = Math.min(maxW, Math.max(minW, startSize.w + deltaW))
  const constrainedH = Math.min(maxH, Math.max(minH, startSize.h + deltaH))
  const constrainedX = west ? right - constrainedW : originalPos.x
  const constrainedY = north ? bottom - constrainedH : originalPos.y

  const staticItems = config.allowOverlap ? [] : layout.filter(i => i.static && i.id !== item.id)
  let finalX = constrainedX
  let finalY = constrainedY
  let finalW = constrainedW
  let finalH = constrainedH
  let hasCollision = false

  const proposed = { x: constrainedX, y: constrainedY, w: constrainedW, h: constrainedH }
  for (const obstacle of staticItems) {
    if (!checkCollision(proposed, obstacle)) continue
    hasCollision = true
    const obstacleRight = obstacle.x + obstacle.w
    const obstacleBottom = obstacle.y + obstacle.h
    const overlappedAtStart = checkCollision({ ...originalPos, ...startSize }, obstacle)
    if (west && obstacleRight <= originalPos.x) {
      finalX = Math.max(finalX, obstacleRight)
      finalW = right - finalX
    }
    if (north && obstacleBottom <= originalPos.y) {
      finalY = Math.max(finalY, obstacleBottom)
      finalH = bottom - finalY
    }
    if (handle.includes('e') && (obstacle.x >= right || overlappedAtStart)) {
      finalW = Math.min(finalW, obstacle.x - constrainedX)
    }
    if (handle.includes('s') && (obstacle.y >= bottom || overlappedAtStart)) {
      finalH = Math.min(finalH, obstacle.y - constrainedY)
    }
  }

  if (finalW < minW || finalH < minH) return null
  const geometry = { x: finalX, y: finalY, w: finalW, h: finalH }
  if (!config.allowOverlap && getAllCollisions(layout, { ...item, ...geometry }).some(other => config.preventCollision || other.static)) {
    return null
  }

  const newLayout = layout.map(i =>
    i.id === resizedItemId
      ? { ...i, ...geometry }
      : i
  )

  const settled = settleLayout(newLayout, resizedItemId, config)
  if (!settled) return null
  const position = settled.find(tile => tile.id === resizedItemId)!
  geometry.x = position.x
  geometry.y = position.y
  const finalPixelX = geometry.x * gridUnitW
  const finalPixelY = geometry.y * gridUnitH
  const finalPixelW = finalW * colWidth + (finalW - 1) * horizontalMargin
  const finalPixelH = finalH * rowHeight + (finalH - 1) * verticalMargin

  return {
    layout: settled,
    geometry,
    pixel: { size: { w: finalPixelW, h: finalPixelH }, pos: { x: finalPixelX, y: finalPixelY } },
    isColliding: hasCollision
  }
}
