import { signal, type WritableSignal } from '@angular/core'
import {
  ResizeController,
  initialResizeState,
  type ResizeControllerCallbacks,
  type ResizeMoveConfig,
  type ResizeHandleDir,
  type GridItem,
  type ResizeState
} from '@tailwind-grid-layout/core'

export interface ResizeBridgeHost {
  getLayout: () => GridItem[]
  getConfig: () => ResizeMoveConfig
  getContainer: () => HTMLElement | null
  setLayout: (preview: GridItem[]) => void
  commitLayout: (finalLayout: GridItem[]) => void
  getCallbacks: () => ResizeControllerCallbacks
}

export interface ResizeBridge {
  resizeState: WritableSignal<ResizeState>
  handleResizeStart: (
    itemId: string,
    handle: ResizeHandleDir | null,
    e: MouseEvent | TouchEvent | PointerEvent,
    itemEl: HTMLElement
  ) => void
  destroy: () => void
}

export function createResizeBridge(host: ResizeBridgeHost): ResizeBridge {
  const resizeState = signal<ResizeState>(initialResizeState)

  const controller = new ResizeController({
    getLayout: host.getLayout,
    getConfig: host.getConfig,
    getContainerElement: host.getContainer,
    setLayout: host.setLayout,
    commitLayout: host.commitLayout,
    getCallbacks: host.getCallbacks,
    onStateChange: (state) => resizeState.set(state)
  })

  return {
    resizeState,
    handleResizeStart: (itemId, handle, e, itemEl) => controller.start(itemId, handle, e, itemEl),
    destroy: () => controller.destroy()
  }
}
