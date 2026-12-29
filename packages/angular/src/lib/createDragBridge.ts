import { signal, type WritableSignal } from '@angular/core'
import {
  DragController,
  initialDragState,
  type DragControllerCallbacks,
  type DragMoveConfig,
  type GridItem,
  type DragState
} from '@tailwind-grid-layout/core'

export interface DragBridgeHost {
  getLayout: () => GridItem[]
  getConfig: () => DragMoveConfig
  getContainer: () => HTMLElement | null
  setLayout: (preview: GridItem[]) => void
  commitLayout: (finalLayout: GridItem[]) => void
  getCallbacks: () => DragControllerCallbacks
}

export interface DragBridge {
  dragState: WritableSignal<DragState>
  handleDragStart: (
    itemId: string,
    e: MouseEvent | TouchEvent | PointerEvent,
    itemEl: HTMLElement
  ) => void
  destroy: () => void
}

export function createDragBridge(host: DragBridgeHost): DragBridge {
  const dragState = signal<DragState>(initialDragState)

  const controller = new DragController({
    getLayout: host.getLayout,
    getConfig: host.getConfig,
    getContainerRect: () => {
      const el = host.getContainer()
      return el ? el.getBoundingClientRect() : null
    },
    getContainerElement: host.getContainer,
    setLayout: host.setLayout,
    commitLayout: host.commitLayout,
    getCallbacks: host.getCallbacks,
    onStateChange: (state) => dragState.set(state)
  })

  return {
    dragState,
    handleDragStart: (itemId, e, itemEl) => controller.start(itemId, e, itemEl),
    destroy: () => controller.destroy()
  }
}
