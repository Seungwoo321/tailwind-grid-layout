import { ref, onUnmounted, type Ref } from 'vue'
import {
  ResizeController,
  initialResizeState,
  type ResizeControllerCallbacks,
  type ResizeMoveConfig,
  type ResizeHandleDir,
  type GridItem,
  type ResizeState
} from '@tailwind-grid-layout/core'

export interface UseResizeHost {
  getLayout: () => GridItem[]
  getConfig: () => ResizeMoveConfig
  getContainer: () => HTMLElement | null
  setLayout: (preview: GridItem[]) => void
  commitLayout: (finalLayout: GridItem[]) => void
  getCallbacks: () => ResizeControllerCallbacks
}

export interface UseResizeReturn {
  resizeState: Ref<ResizeState>
  handleResizeStart: (
    itemId: string,
    handle: ResizeHandleDir | null,
    e: MouseEvent | TouchEvent | PointerEvent,
    itemEl: HTMLElement
  ) => void
}

export function useResize(host: UseResizeHost): UseResizeReturn {
  const resizeState = ref<ResizeState>(initialResizeState) as Ref<ResizeState>

  const controller = new ResizeController({
    getLayout: host.getLayout,
    getConfig: host.getConfig,
    getContainerElement: host.getContainer,
    setLayout: host.setLayout,
    commitLayout: host.commitLayout,
    getCallbacks: host.getCallbacks,
    onStateChange: (state) => {
      resizeState.value = state
    }
  })

  onUnmounted(() => {
    if (controller.getState().isResizing) controller.destroy()
  })

  const handleResizeStart = (
    itemId: string,
    handle: ResizeHandleDir | null,
    e: MouseEvent | TouchEvent | PointerEvent,
    itemEl: HTMLElement
  ) => {
    controller.start(itemId, handle, e, itemEl)
  }

  return { resizeState, handleResizeStart }
}
