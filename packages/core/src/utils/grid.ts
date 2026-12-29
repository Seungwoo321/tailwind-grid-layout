import { GridItem, GridPosition } from '../types'

export function calculateGridPosition(
  x: number,
  y: number,
  cols: number,
  rowHeight: number,
  gap: number,
  containerWidth: number,
  margin?: [number, number],
  containerPadding: [number, number] = [0, 0]
): { col: number; row: number } {
  const verticalMargin = margin ? margin[1] : gap

  const columnPitch = (containerWidth - 2 * containerPadding[0] + (margin?.[0] ?? gap)) / cols
  const rowPitch = rowHeight + verticalMargin
  const snapBias = 0.3
  const snap = (units: number) => Math.max(0, Math.floor(units + snapBias))

  return { col: columnPitch > 0 ? snap(x / columnPitch) : 0, row: snap(y / rowPitch) }
}

export function getPixelPosition(
  item: GridPosition,
  cols: number,
  rowHeight: number,
  gap: number,
  containerWidth: number,
  margin?: [number, number],
  containerPadding?: [number, number]
): { left: number; top: number; width: number; height: number } {
  const horizontalMargin = margin ? margin[0] : gap
  const verticalMargin = margin ? margin[1] : gap
  const leftPadding = containerPadding ? containerPadding[0] : 0
  const topPadding = containerPadding ? containerPadding[1] : 0

  const widthInsidePadding = containerWidth - (leftPadding * 2)
  const totalMarginWidth = (cols - 1) * horizontalMargin
  const availableWidth = widthInsidePadding - totalMarginWidth
  const unitWidth = availableWidth / cols

  const left = leftPadding + item.x * (unitWidth + horizontalMargin)
  const width = item.w * unitWidth + (item.w - 1) * horizontalMargin

  return {
    left: Math.round(left),
    top: topPadding + item.y * (rowHeight + verticalMargin),
    width: Math.round(width),
    height: item.h * rowHeight + (item.h - 1) * verticalMargin
  }
}

export function checkCollision(
  item1: GridPosition,
  item2: GridPosition
): boolean {
  return !(
    item1.x + item1.w <= item2.x ||
    item2.x + item2.w <= item1.x ||
    item1.y + item1.h <= item2.y ||
    item2.y + item2.h <= item1.y
  )
}

export function findFreeSpace(
  items: GridItem[],
  itemToPlace: GridPosition,
  cols: number,
  excludeId?: string
): GridPosition {
  if (itemToPlace.w > cols) throw new RangeError('Tile width exceeds the column count')
  const itemsToCheck = excludeId
    ? items.filter(item => item.id !== excludeId)
    : items

  const requestedSpaceOccupied = itemsToCheck.some(item =>
    checkCollision(itemToPlace, item)
  )

  if (!requestedSpaceOccupied) {
    return itemToPlace
  }

  let y = itemToPlace.y

  while (true) {
    for (let x = 0; x <= cols - itemToPlace.w; x++) {
      const testPosition = { ...itemToPlace, x, y }
      const hasCollision = itemsToCheck.some(item =>
        checkCollision(testPosition, item)
      )

      if (!hasCollision) {
        return testPosition
      }
    }
    y++
  }
}

export function compactLayout(
  items: GridItem[],
  cols: number,
  compactType: 'vertical' | 'horizontal' | null = 'vertical'
): GridItem[] {
  if (!compactType) return items

  const staticItems = items.filter(item => item.static)
  const movableItems = items.filter(item => !item.static)

  const sorted = movableItems.sort((a, b) => compactType === 'horizontal'
    ? a.x - b.x || a.y - b.y
    : a.y - b.y || a.x - b.x)

  const compacted: GridItem[] = [...staticItems]

  sorted.forEach(item => {
    if (compactType === 'vertical') {
      let firstFreeRow = 0
      let found = false

      for (let y = 0; !found; y++) {
        const testItem = { ...item, y, x: item.x }
        const hasCollision = compacted.some(placed =>
          checkCollision(testItem, placed)
        )

        if (!hasCollision) {
          firstFreeRow = y
          found = true
        }
      }

      compacted.push({ ...item, y: firstFreeRow })
    } else {
      const position = findFreeSpace(compacted, { ...item, x: 0 }, cols)
      compacted.push({ ...item, ...position })
    }
  })

  return compacted
}

export function shouldSwapItems(
  draggingItem: GridPosition,
  targetItem: GridPosition,
  originalItem: GridPosition
): boolean {
  const draggingCenterX = draggingItem.x + draggingItem.w / 2
  const draggingCenterY = draggingItem.y + draggingItem.h / 2
  const targetCenterX = targetItem.x + targetItem.w / 2
  const targetCenterY = targetItem.y + targetItem.h / 2

  const isMovingDown = draggingItem.y > originalItem.y
  const isMovingUp = draggingItem.y < originalItem.y
  const isMovingRight = draggingItem.x > originalItem.x
  const isMovingLeft = draggingItem.x < originalItem.x

  if (isMovingDown && draggingCenterY > targetCenterY) return true
  if (isMovingUp && draggingCenterY < targetCenterY) return true
  if (isMovingRight && draggingCenterX > targetCenterX) return true
  if (isMovingLeft && draggingCenterX < targetCenterX) return true

  return false
}

export function moveItems(
  layout: GridItem[],
  item: GridItem,
  _cols: number,
  originalItem?: GridItem
): GridItem[] {
  if (!originalItem) return layout

  const collisions = getAllCollisions(layout, item)
  if (collisions.some(other => other.static)) return layout

  const movedLayout = [...layout]
  const itemIndex = movedLayout.findIndex(l => l.id === item.id)
  if (itemIndex !== -1) {
    movedLayout[itemIndex] = { ...item }
  }

  const isMovingUp = item.y < originalItem.y
  const isMovingDown = item.y > originalItem.y

  for (const collision of collisions) {
    const collisionIndex = movedLayout.findIndex(l => l.id === collision.id)
    if (collisionIndex !== -1) {
      if (isMovingUp) {
        movedLayout[collisionIndex] = {
          ...collision,
          y: item.y + item.h
        }
      } else if (isMovingDown) {
        movedLayout[collisionIndex] = {
          ...collision,
          y: Math.max(0, item.y - collision.h)
        }
      } else {
        if (shouldSwapItems(item, collision, originalItem)) {
          movedLayout[collisionIndex] = {
            ...collision,
            x: originalItem.x,
            y: originalItem.y
          }
        }
      }
    }
  }

  return movedLayout
}

export function getAllCollisions(
  layout: GridItem[],
  item: GridItem
): GridItem[] {
  return layout.filter(l => l.id !== item.id && checkCollision(l, item))
}
