import { it, expect } from 'vitest'
import { shouldSwapItems } from '../grid'

it.each([
  [0, 2, 2, 1, 2, 0, 2, true],
  [0, 1, 1, 2, 2, 0, 2, false],
  [3, 1, 2, 2, 2, 0, 2, true],
  [4, 3, 1, 1, 2, 0, 2, false],
  [0, 3, 1, 2, 3, 1, 1, false],
  [4, 1, 2, 3, 2, 2, 2, true]
] as const)('moving from row %i to %i with height %i swaps only after passing the target center at row %i plus half of %i',
  (startY, y, h, targetY, targetHeight, x, w, expected) => {
    const original = { x, y: startY, w, h }
    const target = { x, y: targetY, w, h: targetHeight }
    expect(shouldSwapItems({ ...original, y }, target, original)).toBe(expected)
  }
)
