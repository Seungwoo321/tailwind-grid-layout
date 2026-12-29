import { tileElement } from './tile-element'
import type { GridItem, DragState } from '../types'
import { getControlPosition, touchEventOptions } from '../utils/touch'
import { computeDragMove, type DragMoveConfig } from './drag'

export const initialDragState: DragState = {
  isDragging: false,
  draggedItem: null,
  dragOffset: { x: 0, y: 0 },
  placeholder: null,
  originalPosition: null,
  currentMousePos: undefined
}

type GridCallback = (
  layout: GridItem[],
  oldItem: GridItem,
  newItem: GridItem,
  placeholder: GridItem,
  e: MouseEvent | TouchEvent | PointerEvent,
  element: HTMLElement
) => void

export interface DragControllerCallbacks {
  onDragStart?: GridCallback
  onDrag?: GridCallback
  onDragStop?: GridCallback
}

export interface DragControllerHost {
  getLayout(): GridItem[]
  getConfig(): DragMoveConfig
  getContainerRect(): { left: number; top: number } | null
  getContainerElement(): HTMLElement | null
  setLayout(preview: GridItem[]): void
  commitLayout(finalLayout: GridItem[]): void
  getCallbacks(): DragControllerCallbacks
  onStateChange(state: DragState): void
}

export class DragController {
  private state: DragState = initialDragState
  private readonly host: DragControllerHost

  constructor(host: DragControllerHost) {
    this.host = host
  }

  getState(): DragState {
    return this.state
  }

  private setState(next: DragState): void {
    this.state = next
    this.host.onStateChange(next)
  }

  start(
    itemId: string,
    nativeEvent: MouseEvent | TouchEvent | PointerEvent,
    itemElement: HTMLElement
  ): void {
    const item = this.host.getLayout().find(i => i.id === itemId)
    if (!item) return

    const rect = itemElement.getBoundingClientRect()
    const pos = getControlPosition(nativeEvent)
    if (!pos) return

    this.setState({
      isDragging: true,
      draggedItem: itemId,
      dragOffset: { x: pos.x - rect.left, y: pos.y - rect.top },
      placeholder: { ...item },
      originalPosition: { ...item },
      currentMousePos: { x: pos.x, y: pos.y }
    })

    const { onDragStart } = this.host.getCallbacks()
    if (onDragStart) {
      onDragStart(this.host.getLayout(), item, item, { ...item }, nativeEvent, itemElement)
    }

    if (!('touches' in nativeEvent)) {
      nativeEvent.preventDefault()
    }

    this.attachListeners()
  }

  private handleMove = (e: MouseEvent | TouchEvent | PointerEvent): void => {
    const containerRect = this.host.getContainerRect()
    if (!containerRect) return

    const pos = getControlPosition(e)
    if (!pos) return

    const result = computeDragMove({
      pointer: pos,
      containerRect,
      dragOffset: this.state.dragOffset,
      draggedItemId: this.state.draggedItem!,
      originalPosition: this.state.originalPosition!,
      layout: this.host.getLayout(),
      config: this.host.getConfig()
    })

    if (!result) return

    this.host.setLayout(result.layout)

    this.setState({
      ...this.state,
      placeholder: result.placeholder,
      currentMousePos: pos
    })

    const { onDrag } = this.host.getCallbacks()
    if (onDrag && this.state.originalPosition) {
      const draggedItem = this.host.getLayout().find(i => i.id === this.state.draggedItem)
      const element = tileElement(this.host.getContainerElement(), this.state.draggedItem)
      if (draggedItem && element) {
        onDrag(
          result.layout,
          { ...draggedItem, ...this.state.originalPosition },
          { ...draggedItem, ...result.placeholder },
          { ...draggedItem, ...result.placeholder },
          e,
          element
        )
      }
    }

    if ('touches' in e) {
      e.preventDefault()
    }
  }

  private handleEnd = (e: MouseEvent | TouchEvent | PointerEvent): void => {
    const draggedItem = this.host.getLayout().find(i => i.id === this.state.draggedItem)
    const { onDragStop } = this.host.getCallbacks()
    if (draggedItem && onDragStop && this.state.originalPosition) {
      const element = tileElement(this.host.getContainerElement(), this.state.draggedItem)
      if (element) {
        onDragStop(
          this.host.getLayout(),
          { ...draggedItem, ...this.state.originalPosition },
          draggedItem,
          { ...draggedItem, ...this.state.placeholder },
          e,
          element
        )
      }
    }

    this.host.commitLayout(this.host.getLayout())
    this.setState(initialDragState)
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

    document.body.style.cursor = 'grabbing'
    document.body.style.userSelect = 'none'
    document.body.classList.add('grid-dragging')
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

    document.body.style.cursor = ''
    document.body.style.userSelect = ''
    document.body.classList.remove('grid-dragging')
  }

  destroy(): void {
    this.detachListeners()
  }
}
