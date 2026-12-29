import { ref, onUnmounted, type Ref } from 'vue'
import {
  DragController,
  initialDragState,
  type DragControllerCallbacks,
  type DragMoveConfig,
  type GridItem,
  type DragState
} from '@tailwind-grid-layout/core'

export interface UseDragHost {
  getLayout: () => GridItem[]
  getConfig: () => DragMoveConfig
  getContainer: () => HTMLElement | null
  setLayout: (preview: GridItem[]) => void
  commitLayout: (finalLayout: GridItem[]) => void
  getCallbacks: () => DragControllerCallbacks
}

export interface UseDragReturn {
  dragState: Ref<DragState>
  handleDragStart: (
    itemId: string,
    e: MouseEvent | TouchEvent | PointerEvent,
    itemEl: HTMLElement
  ) => void
}

export function useDrag(host: UseDragHost): UseDragReturn {
  const dragState = ref<DragState>(initialDragState) as Ref<DragState>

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
    onStateChange: (state) => {
      dragState.value = state
    }
  })

  onUnmounted(() => {
    if (controller.getState().isDragging) controller.destroy()
  })

  const handleDragStart = (
    itemId: string,
    e: MouseEvent | TouchEvent | PointerEvent,
    itemEl: HTMLElement
  ) => {
    controller.start(itemId, e, itemEl)
  }

  return { dragState, handleDragStart }
}
