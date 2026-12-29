import { useState, useEffect, useCallback, useRef } from 'react'
import { GridItem, DragState, CompactType } from '../types'
import { DragController, initialDragState } from '@tailwind-grid-layout/core'

export interface UseDragOptions {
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
  layout: GridItem[]
  setLayout: React.Dispatch<React.SetStateAction<GridItem[]>>
  updateLayout: (layout: GridItem[]) => void
  containerRef: React.RefObject<HTMLDivElement>
  onDragStart?: (layout: GridItem[], oldItem: GridItem, newItem: GridItem, placeholder: GridItem, e: MouseEvent | TouchEvent | PointerEvent, element: HTMLElement) => void
  onDrag?: (layout: GridItem[], oldItem: GridItem, newItem: GridItem, placeholder: GridItem, e: MouseEvent | TouchEvent | PointerEvent, element: HTMLElement) => void
  onDragStop?: (layout: GridItem[], oldItem: GridItem, newItem: GridItem, placeholder: GridItem, e: MouseEvent | TouchEvent | PointerEvent, element: HTMLElement) => void
}

export interface UseDragReturn {
  dragState: DragState
  handleDragStart: (
    itemId: string,
    e: React.MouseEvent | React.TouchEvent | React.PointerEvent
  ) => void
}

export function useDrag(options: UseDragOptions): UseDragReturn {
  const [dragState, setDragState] = useState<DragState>(initialDragState)

  const latestOptions = useRef(options)
  latestOptions.current = options

  const controllerRef = useRef<DragController | null>(null)
  if (controllerRef.current === null) {
    controllerRef.current = new DragController({
      getLayout: () => latestOptions.current.layout,
      getConfig: () => {
        const o = latestOptions.current
        return {
          cols: o.cols,
          rowHeight: o.rowHeight,
          gap: o.gap,
          margin: o.margin,
          containerPadding: o.containerPadding,
          containerWidth: o.containerWidth,
          maxRows: o.maxRows,
          preventCollision: o.preventCollision,
          allowOverlap: o.allowOverlap,
          isBounded: o.isBounded,
          compactType: o.compactType
        }
      },
      getContainerRect: () => {
        const el = latestOptions.current.containerRef.current
        return el ? el.getBoundingClientRect() : null
      },
      getContainerElement: () => latestOptions.current.containerRef.current,
      setLayout: (layout) => {
        latestOptions.current = { ...latestOptions.current, layout }
        latestOptions.current.setLayout(layout)
      },
      commitLayout: (layout) => latestOptions.current.updateLayout(layout),
      getCallbacks: () => ({
        onDragStart: latestOptions.current.onDragStart,
        onDrag: latestOptions.current.onDrag,
        onDragStop: latestOptions.current.onDragStop
      }),
      onStateChange: (state) => setDragState(state)
    })
  }

  useEffect(() => {
    const controller = controllerRef.current
    return () => controller?.destroy()
  }, [])

  const handleDragStart = useCallback((
    itemId: string,
    e: React.MouseEvent | React.TouchEvent | React.PointerEvent
  ) => {
    controllerRef.current!.start(
      itemId,
      e.nativeEvent as MouseEvent | TouchEvent | PointerEvent,
      e.currentTarget as HTMLElement
    )
  }, [])

  return {
    dragState,
    handleDragStart
  }
}
