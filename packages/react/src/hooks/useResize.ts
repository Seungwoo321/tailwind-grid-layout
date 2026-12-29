import { useState, useEffect, useCallback, useRef } from 'react'
import { GridItem, ResizeState, CompactType } from '../types'
import { ResizeController, initialResizeState } from '@tailwind-grid-layout/core'

export interface UseResizeOptions {
  cols: number
  rowHeight: number
  gap: number
  margin?: [number, number]
  containerPadding: [number, number]
  containerWidth: number
  maxRows?: number
  preventCollision?: boolean
  compactType?: CompactType
  allowOverlap?: boolean
  layout: GridItem[]
  setLayout: React.Dispatch<React.SetStateAction<GridItem[]>>
  updateLayout: (layout: GridItem[]) => void
  containerRef: React.RefObject<HTMLDivElement>
  onResizeStart?: (layout: GridItem[], oldItem: GridItem, newItem: GridItem, placeholder: GridItem, e: MouseEvent | TouchEvent | PointerEvent, element: HTMLElement) => void
  onResize?: (layout: GridItem[], oldItem: GridItem, newItem: GridItem, placeholder: GridItem, e: MouseEvent | TouchEvent | PointerEvent, element: HTMLElement) => void
  onResizeStop?: (layout: GridItem[], oldItem: GridItem, newItem: GridItem, placeholder: GridItem, e: MouseEvent | TouchEvent | PointerEvent, element: HTMLElement) => void
}

export interface UseResizeReturn {
  resizeState: ResizeState
  handleResizeStart: (
    itemId: string,
    handle: ResizeState['resizeHandle'],
    e: React.MouseEvent | React.TouchEvent | React.PointerEvent
  ) => void
}

export function useResize(options: UseResizeOptions): UseResizeReturn {
  const [resizeState, setResizeState] = useState<ResizeState>(initialResizeState)

  const latestOptions = useRef(options)
  latestOptions.current = options

  const controllerRef = useRef<ResizeController | null>(null)
  if (controllerRef.current === null) {
    controllerRef.current = new ResizeController({
      getLayout: () => latestOptions.current.layout,
      getConfig: () => {
        const o = latestOptions.current
        return {
          cols: o.cols,
          rowHeight: o.rowHeight,
          gap: o.gap,
          margin: o.margin,
          containerPadding: o.containerPadding,
          maxRows: o.maxRows,
          preventCollision: o.preventCollision,
          compactType: o.compactType,
          allowOverlap: o.allowOverlap,
          containerWidth: o.containerWidth
        }
      },
      getContainerElement: () => latestOptions.current.containerRef.current,
      setLayout: (layout) => {
        latestOptions.current = { ...latestOptions.current, layout }
        latestOptions.current.setLayout(layout)
      },
      commitLayout: (layout) => latestOptions.current.updateLayout(layout),
      getCallbacks: () => ({
        onResizeStart: latestOptions.current.onResizeStart,
        onResize: latestOptions.current.onResize,
        onResizeStop: latestOptions.current.onResizeStop
      }),
      onStateChange: (state) => setResizeState(state)
    })
  }

  useEffect(() => {
    const controller = controllerRef.current
    return () => controller?.destroy()
  }, [])

  const handleResizeStart = useCallback((
    itemId: string,
    handle: ResizeState['resizeHandle'],
    e: React.MouseEvent | React.TouchEvent | React.PointerEvent
  ) => {
    controllerRef.current!.start(
      itemId,
      handle,
      e.nativeEvent as MouseEvent | TouchEvent | PointerEvent,
      e.currentTarget as HTMLElement
    )
  }, [])

  return {
    resizeState,
    handleResizeStart
  }
}
