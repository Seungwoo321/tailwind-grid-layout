import { writable, type Writable } from 'svelte/store'
import {
  ResizeController,
  initialResizeState,
  type ResizeControllerCallbacks,
  type ResizeMoveConfig,
  type ResizeHandleDir,
  type GridItem,
  type ResizeState
} from '@tailwind-grid-layout/core'

export interface ResizeBindingHost {
  getLayout: () => GridItem[]
  getConfig: () => ResizeMoveConfig
  getContainer: () => HTMLElement | null
  setLayout: (preview: GridItem[]) => void
  commitLayout: (finalLayout: GridItem[]) => void
  getCallbacks: () => ResizeControllerCallbacks
}

export interface ResizeBinding {
  resizeState: Writable<ResizeState>
  handleResizeStart: (
    itemId: string,
    handle: ResizeHandleDir | null,
    e: MouseEvent | TouchEvent | PointerEvent,
    itemEl: HTMLElement
  ) => void
  destroy: () => void
}

export function createResizeBinding(host: ResizeBindingHost): ResizeBinding {
  const resizeState = writable<ResizeState>(initialResizeState)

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
    destroy: () => {
      if (controller.getState().isResizing) controller.destroy()
    }
  }
}
