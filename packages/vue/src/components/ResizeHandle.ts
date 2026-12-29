import { defineComponent, h, type PropType } from 'vue'
import { resizeHandleView, type ResizeHandleDir } from '@tailwind-grid-layout/core'

export const ResizeHandle = defineComponent({
  name: 'ResizeHandle',
  props: {
    position: { type: String as PropType<ResizeHandleDir>, required: true },
    isActive: { type: Boolean, default: true },
    isVisible: { type: Boolean, default: true }
  },
  emits: {
    resizestart: (_e: MouseEvent | TouchEvent | PointerEvent) => true
  },
  setup(props, { emit }) {
    const handleEvent = (e: MouseEvent | TouchEvent | PointerEvent) => {
      e.stopPropagation()
      emit('resizestart', e)
    }

    return () => {
      const view = resizeHandleView(props.position, props.isActive, props.isVisible)
      if (view.kind === 'none') return null

      return h(view.kind === 'corner' ? 'span' : 'div', {
        'data-testid': view.testid,
        class: view.class,
        style: view.style,
        onMousedown: props.isActive ? handleEvent : undefined,
        onTouchstart: props.isActive ? handleEvent : undefined,
        onDblclick: (e: MouseEvent) => e.preventDefault()
      })
    }
  }
})
