import type { CompactType, GridItem } from '../types'
import { placeBelowCollisions } from '../utils/placement'
import { compactLayout } from '../utils/grid'

interface Placement {
  cols: number
  maxRows?: number
  compactType?: CompactType
  allowOverlap?: boolean
}

export function settleLayout(items: GridItem[], activeId: string, config: Placement): GridItem[] | null {
  const { cols, maxRows = Infinity, compactType = null, allowOverlap } = config
  const layout = allowOverlap ? items : compactLayout(items, cols, compactType)
  if (layout.some(tile => tile.x < 0 || tile.x + tile.w > cols || tile.y + tile.h > maxRows)) return null
  if (allowOverlap) return layout

  const fixed = (tile: GridItem) => tile.static || tile.id === activeId
  const placed = layout.filter(fixed)
  const resolved = new Map<string, GridItem>()
  for (const tile of layout) {
    if (fixed(tile)) continue
    const candidate = placeBelowCollisions(tile, placed)
    if (candidate.y + tile.h > maxRows) return null
    placed.push(candidate)
    resolved.set(tile.id, candidate)
  }
  return layout.map(tile => resolved.get(tile.id) ?? tile)
}
