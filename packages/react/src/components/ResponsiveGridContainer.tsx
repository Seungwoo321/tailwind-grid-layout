import { useState, useEffect, useRef } from 'react'
import { GridContainer } from './GridContainer'
import type { GridItem, GridContainerProps, BreakpointLayouts } from '../types'

export interface ResponsiveGridContainerProps extends Omit<GridContainerProps, 'items' | 'cols' | 'onLayoutChange'> {
  layouts: BreakpointLayouts
  breakpoints?: { [breakpoint: string]: number }
  cols?: { [breakpoint: string]: number }
  onLayoutChange?: (layout: GridItem[], layouts: BreakpointLayouts) => void
  onBreakpointChange?: (newBreakpoint: string, cols: number) => void
  width?: number
}

const defaultBreakpoints = {
  lg: 1200,
  md: 996,
  sm: 768,
  xs: 480,
  xxs: 0,
}

const defaultCols: Record<string, number> = {
  lg: 12,
  md: 10,
  sm: 6,
  xs: 4,
  xxs: 2,
}

export function ResponsiveGridContainer({
  layouts,
  breakpoints = defaultBreakpoints,
  cols = defaultCols,
  onLayoutChange,
  onBreakpointChange,
  width,
  ...props
}: ResponsiveGridContainerProps) {
  const [viewportWidth, setViewportWidth] = useState(() => width ?? (typeof window === "undefined" ? defaultBreakpoints.lg : window.innerWidth))
  useEffect(() => {
    if (width !== undefined) return
    const measureViewport = () => setViewportWidth(window.innerWidth)
    let pending: ReturnType<typeof setTimeout>
    const debouncedHandleResize = () => {
      clearTimeout(pending)
      pending = setTimeout(measureViewport, 150)
    }
    measureViewport()
    window.addEventListener('resize', debouncedHandleResize)
    return () => {
      window.removeEventListener('resize', debouncedHandleResize)
      clearTimeout(pending)
    }
  }, [width])

  const availableWidth = width ?? viewportWidth
  const descending = Object.entries(breakpoints).sort((a, b) => b[1] - a[1])
  const currentBreakpoint = descending.find(([, min]) => availableWidth >= min)?.[0]
    ?? descending[descending.length - 1]?.[0] ?? 'lg'
  const currentCols = cols[currentBreakpoint] || defaultCols[currentBreakpoint] || 12
  const currentLayout = layouts[currentBreakpoint] || []
  const lastNotification = useRef<{ breakpoint: string; cols: number } | null>(null)

  useEffect(() => {
    const last = lastNotification.current
    if (last?.breakpoint === currentBreakpoint && last.cols === currentCols) return
    lastNotification.current = { breakpoint: currentBreakpoint, cols: currentCols }
    onBreakpointChange?.(currentBreakpoint, currentCols)
  }, [currentBreakpoint, currentCols, onBreakpointChange])
  const handleLayoutChange = (newLayout: GridItem[]) => {
    const newLayouts = {
      ...layouts,
      [currentBreakpoint]: newLayout,
    }
    onLayoutChange?.(newLayout, newLayouts)
  }

  return (
    <GridContainer
      key={currentBreakpoint}
      {...props}
      items={currentLayout}
      cols={currentCols}
      onLayoutChange={handleLayoutChange}
    />
  )
}
