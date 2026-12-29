import { defineComponent, h, ref, type PropType } from 'vue'
import { isVisibleHandle, itemClass, shouldStartDrag, type ItemBox, type GridItem, type ResizeHandleDir } from '@tailwind-grid-layout/core'
import { ResizeHandle } from './ResizeHandle'

export type GridItemPosition = ItemBox

export const GridItemComponent = defineComponent({
  name: 'GridItemComponent',
  props: {
    item: { type: Object as PropType<GridItem>, required: true },
    position: { type: Object as PropType<GridItemPosition>, required: true },
    isDragging: { type: Boolean, default: false },
    isResizing: { type: Boolean, default: false },
    isColliding: { type: Boolean, default: false },
    isDraggable: { type: Boolean, default: true },
    isResizable: { type: Boolean, default: true },
    resizeHandles: { type: Array as PropType<ResizeHandleDir[]>, default: () => ['se'] },
    draggableCancel: { type: String, default: undefined },
    onDragStart: {
      type: Function as PropType<(id: string, e: MouseEvent | TouchEvent | PointerEvent, el: HTMLElement) => void>,
      default: undefined
    },
    onResizeStart: {
      type: Function as PropType<(id: string, handle: ResizeHandleDir, e: MouseEvent | TouchEvent | PointerEvent, el: HTMLElement) => void>,
      default: undefined
    }
  },
  setup(props, { slots }) {
    const rootRef = ref<HTMLElement | null>(null)

    const canDrag = () => props.isDraggable && props.item.isDraggable !== false
    const handleMouseDown = (e: MouseEvent | TouchEvent | PointerEvent) => {
      if (shouldStartDrag(e.target as HTMLElement, props.item, canDrag(), props.draggableCancel)) {
        if ('touches' in e) e.preventDefault()
        if (rootRef.value) props.onDragStart?.(props.item.id, e, rootRef.value)
      }
    }

    return () => {
      const { item, position } = props
      const children: ReturnType<typeof h>[] = [
        h('div', { class: 'relative z-0 h-full w-full' }, slots.default ? slots.default({ item }) : [])
      ]

      if (props.isResizable && !item.static && item.isResizable !== false) {
        for (const handle of props.resizeHandles) {
          children.push(
            h(ResizeHandle, {
              key: handle,
              position: handle,
              isActive: true,
              isVisible: isVisibleHandle(handle),
              onResizestart: (e: MouseEvent | TouchEvent | PointerEvent) => {
                if (rootRef.value) props.onResizeStart?.(item.id, handle, e, rootRef.value)
              }
            })
          )
        }
      }

      return h(
        'div',
        {
          ref: rootRef,
          'data-grid-id': item.id,
          class: itemClass(item, {
            isDragging: props.isDragging,
            isResizing: props.isResizing,
            isColliding: props.isColliding,
            isDraggable: canDrag()
          }),
          style: {
            left: `${position.left}px`,
            top: `${position.top}px`,
            width: `${position.width}px`,
            height: `${position.height}px`,
            transform: props.isDragging ? 'scale(1.02)' : 'scale(1)'
          },
          onMousedown: handleMouseDown,
          onTouchstart: (e: TouchEvent) => {
            handleMouseDown(e)
            e.stopPropagation()
          },
          onDblclick: (e: MouseEvent) => e.preventDefault()
        },
        children
      )
    }
  }
})
