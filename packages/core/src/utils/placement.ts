import type { GridItem } from '../types'
import { checkCollision } from './grid'

export function placeBelowCollisions(tile: GridItem, placed: GridItem[]): GridItem {
  let candidate = tile
  for (;;) {
    const obstacle = placed.find(other => checkCollision(candidate, other))
    if (!obstacle) return candidate
    candidate = { ...candidate, y: obstacle.y + obstacle.h }
  }
}
