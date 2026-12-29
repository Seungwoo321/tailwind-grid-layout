import { placeBelowCollisions } from './placement'
import type { GridItem, BreakpointLayouts } from '../types'

const copyLayout = (items: GridItem[]) => items.map(item => ({ ...item }))
export function generateLayouts(
  layout: GridItem[],
  breakpoints: string[] = ['lg', 'md', 'sm', 'xs', 'xxs']
): BreakpointLayouts {
  return breakpoints.reduce((acc, bp) => {
    acc[bp] = copyLayout(layout)
    return acc
  }, {} as BreakpointLayouts)
}

export function generateResponsiveLayouts(
  items: GridItem[],
  colsMap: { [breakpoint: string]: number } = {
    lg: 12,
    md: 10,
    sm: 6,
    xs: 4,
    xxs: 2
  }
): BreakpointLayouts {
  const layouts: BreakpointLayouts = {}

  Object.entries(colsMap).forEach(([bp, cols]) => {
    const fitted: GridItem[] = []
    for (const item of items) {
      const fittedWidth = Math.min(item.w, cols)
      const fittedX = item.x + fittedWidth > cols ? cols - fittedWidth : item.x

      fitted.push(placeBelowCollisions({ ...item, w: fittedWidth, x: fittedX }, fitted))
    }
    layouts[bp] = fitted
  })

  return layouts
}
