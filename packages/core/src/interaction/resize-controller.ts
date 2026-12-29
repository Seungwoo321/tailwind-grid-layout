import { tileElement } from './tile-element'
import type { GridItem, ResizeState } from '../types'
import { getControlPosition, preventDefaultTouchEvent, touchEventOptions } from '../utils/touch'
import { computeResizeMove, getGridUnits, type ResizeMoveConfig, type ResizeHandleDir } from './resize'

export const initialResizeState: ResizeState = {
  isResizing: false,
  resizedItem: null,
  resizeHandle: null,
  startSize: { w: 0, h: 0 },
  startPos: { x: 0, y: 0 },
  currentPixelSize: { w: 0, h: 0 },
  currentPixelPos: { x: 0, y: 0 }
}

type GridCallback = (
  layout: GridItem[],
  oldItem: GridItem,
  newItem: GridItem,
  placeholder: GridItem,
  e: MouseEvent | TouchEvent | PointerEvent,
  element: HTMLElement
) => void

export interface ResizeControllerCallbacks {
  onResizeStart?: GridCallback
  onResize?: GridCallback
  onResizeStop?: GridCallback
}

export interface ResizeControllerHost {
  getLayout(): GridItem[]
  getConfig(): ResizeMoveConfig
  getContainerElement(): HTMLElement | null
  setLayout(preview: GridItem[]): void
  commitLayout(finalLayout: GridItem[]): void
  getCallbacks(): ResizeControllerCallbacks
  onStateChange(state: ResizeState): void
}

export class ResizeController {
  private state: ResizeState = initialResizeState
  private readonly host: ResizeControllerHost

  constructor(host: ResizeControllerHost) {
    this.host = host
  }

  getState(): ResizeState {
    return this.state
  }

  private setState(next: ResizeState): void {
    this.state = next
    this.host.onStateChange(next)
  }

  start(
    itemId: string,
    handle: ResizeHandleDir | null,
    nativeEvent: MouseEvent | TouchEvent | PointerEvent,
    itemElement: HTMLElement
  ): void {
    const item = this.host.getLayout().find(i => i.id === itemId)
    if (!item) return

    const pos = getControlPosition(nativeEvent)
    if (!pos) return

    const config = this.host.getConfig()
    const { horizontalMargin, verticalMargin, colWidth, gridUnitW, gridUnitH } = getGridUnits(config)

    this.setState({
      isResizing: true,
      resizedItem: itemId,
      resizeHandle: handle,
      startSize: { w: item.w, h: item.h },
      startPos: { x: pos.x, y: pos.y },
      originalPos: { x: item.x, y: item.y },
      currentPixelSize: {
        w: item.w * colWidth + (item.w - 1) * horizontalMargin,
        h: item.h * config.rowHeight + (item.h - 1) * verticalMargin
      },
      currentPixelPos: {
        x: item.x * gridUnitW,
        y: item.y * gridUnitH
      }
    })

    const { onResizeStart } = this.host.getCallbacks()
    if (onResizeStart) {
      onResizeStart(this.host.getLayout(), item, item, { ...item }, nativeEvent, itemElement)
    }

    nativeEvent.stopPropagation()
    if ('touches' in nativeEvent) {
      if (!nativeEvent.defaultPrevented) preventDefaultTouchEvent(nativeEvent)
    } else {
      nativeEvent.preventDefault()
    }

    this.attachListeners()
  }

  private handleMove = (e: MouseEvent | TouchEvent | PointerEvent): void => {
    const pos = getControlPosition(e)
    if (!pos) return

    const result = computeResizeMove({
      pointer: pos,
      startPos: this.state.startPos,
      startSize: this.state.startSize,
      originalPos: this.state.originalPos!,
      resizedItemId: this.state.resizedItem!,
      resizeHandle: this.state.resizeHandle as ResizeHandleDir | null,
      layout: this.host.getLayout(),
      config: this.host.getConfig()
    })

    if (!result) return

    this.setState({ ...this.state, isColliding: result.isColliding })
    this.host.setLayout(result.layout)
    this.setState({
      ...this.state,
      currentPixelSize: result.pixel.size,
      currentPixelPos: result.pixel.pos
    })

    const { onResize } = this.host.getCallbacks()
    if (onResize && this.state.originalPos) {
      const item = this.host.getLayout().find(i => i.id === this.state.resizedItem)
      const element = tileElement(this.host.getContainerElement(), this.state.resizedItem)
      if (item && element) {
        const originalItem = {
          ...item,
          x: this.state.originalPos.x,
          y: this.state.originalPos.y,
          w: this.state.startSize.w,
          h: this.state.startSize.h
        }
        const newItem = { ...item, ...result.geometry }
        onResize(result.layout, originalItem, newItem, newItem, e, element)
      }
    }

    if ('touches' in e) {
      e.preventDefault()
    }
  }

  private handleEnd = (e: MouseEvent | TouchEvent | PointerEvent): void => {
    const resizedItem = this.host.getLayout().find(i => i.id === this.state.resizedItem)
    const { onResizeStop } = this.host.getCallbacks()
    if (resizedItem && onResizeStop && this.state.originalPos) {
      const element = tileElement(this.host.getContainerElement(), this.state.resizedItem)
      if (element) {
        const originalItem = {
          ...resizedItem,
          x: this.state.originalPos.x,
          y: this.state.originalPos.y,
          w: this.state.startSize.w,
          h: this.state.startSize.h
        }
        onResizeStop(this.host.getLayout(), originalItem, resizedItem, resizedItem, e, element)
      }
    }

    this.host.commitLayout(this.host.getLayout())
    this.setState(initialResizeState)
    this.detachListeners()
  }

  private attachListeners(): void {
    document.addEventListener('mousemove', this.handleMove)
    document.addEventListener('mouseup', this.handleEnd)
    document.addEventListener('touchmove', this.handleMove, touchEventOptions)
    document.addEventListener('touchend', this.handleEnd, touchEventOptions)
    document.addEventListener('touchcancel', this.handleEnd, touchEventOptions)
    document.addEventListener('pointermove', this.handleMove)
    document.addEventListener('pointerup', this.handleEnd)
    document.addEventListener('pointercancel', this.handleEnd)

    document.body.style.userSelect = 'none'
  }

  private detachListeners(): void {
    document.removeEventListener('mousemove', this.handleMove)
    document.removeEventListener('mouseup', this.handleEnd)
    document.removeEventListener('touchmove', this.handleMove, touchEventOptions)
    document.removeEventListener('touchend', this.handleEnd, touchEventOptions)
    document.removeEventListener('touchcancel', this.handleEnd, touchEventOptions)
    document.removeEventListener('pointermove', this.handleMove)
    document.removeEventListener('pointerup', this.handleEnd)
    document.removeEventListener('pointercancel', this.handleEnd)

    document.body.style.userSelect = ''
  }

  destroy(): void {
    this.detachListeners()
  }
}
