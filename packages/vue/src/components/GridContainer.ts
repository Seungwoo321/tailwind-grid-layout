import { defineComponent, h, ref, watch, onMounted, onUnmounted, type PropType, type VNode } from 'vue'
import {
  cn,
  computeContainerHeightStyle,
  computeInitialHeight,
  computeItemBox,
  mergeItems,
  pixelBoxFor,
  styleToString,
  type GridViewConfig,
  type GridItem,
  type CompactType,
  type ResizeHandleDir
} from '@tailwind-grid-layout/core'
import { GridItemComponent } from './GridItem'
import { useDrag } from '../composables/useDrag'
import { useResize } from '../composables/useResize'

export const GridContainer = defineComponent({
  name: 'GridContainer',
  props: {
    items: { type: Array as PropType<GridItem[]>, required: true },
    cols: { type: Number, default: 12 },
    rowHeight: { type: Number, default: 60 },
    gap: { type: Number, default: 16 },
    margin: { type: Array as unknown as PropType<[number, number]>, default: undefined },
    containerPadding: { type: Array as unknown as PropType<[number, number]>, default: () => [16, 16] },
    maxRows: { type: Number, default: undefined },
    isDraggable: { type: Boolean, default: true },
    isResizable: { type: Boolean, default: true },
    preventCollision: { type: Boolean, default: false },
    allowOverlap: { type: Boolean, default: false },
    isBounded: { type: Boolean, default: true },
    compactType: { type: [String, null] as PropType<CompactType>, default: 'vertical' },
    resizeHandles: { type: Array as PropType<ResizeHandleDir[]>, default: () => ['se'] },
    draggableCancel: { type: String, default: undefined },
    autoSize: { type: Boolean, default: true },
    preserveInitialHeight: { type: Boolean, default: false }
  },
  emits: {
    layoutChange: (_layout: GridItem[]) => true,
    dragStart: (..._args: unknown[]) => true,
    drag: (..._args: unknown[]) => true,
    dragStop: (..._args: unknown[]) => true,
    resizeStart: (..._args: unknown[]) => true,
    resize: (..._args: unknown[]) => true,
    resizeStop: (..._args: unknown[]) => true
  },
  setup(props, { slots, emit }) {
    const containerRef = ref<HTMLElement | null>(null)
    const containerWidth = ref(0)
    const layout = ref<GridItem[]>(props.items.map(i => ({ ...i })))

    const initialHeight = computeInitialHeight(props.items, props.rowHeight, props.gap, props.margin)
    const viewConfig = (): GridViewConfig => ({
      cols: props.cols,
      rowHeight: props.rowHeight,
      gap: props.gap,
      margin: props.margin,
      containerPadding: props.containerPadding,
      containerWidth: containerWidth.value
    })

    watch(
      () => props.items,
      items => {
        layout.value = mergeItems(layout.value, items, props.cols, props.compactType, props.allowOverlap)
      },
      { deep: true }
    )

    let resizeObserver: ResizeObserver | null = null
    const measureContainerWidth = () => {
      if (containerRef.value) containerWidth.value = containerRef.value.offsetWidth
    }
    onMounted(() => {
      measureContainerWidth()
      if (typeof ResizeObserver !== 'undefined' && containerRef.value) {
        resizeObserver = new ResizeObserver(measureContainerWidth)
        resizeObserver.observe(containerRef.value)
      } else {
        window.addEventListener('resize', measureContainerWidth)
      }
    })
    onUnmounted(() => {
      if (resizeObserver) resizeObserver.disconnect()
      else window.removeEventListener('resize', measureContainerWidth)
    })

    const updateLayout = (newLayout: GridItem[]) => {
      layout.value = newLayout
      emit('layoutChange', newLayout)
    }

    const interactionConfig = () => ({
      ...viewConfig(),
      maxRows: props.maxRows,
      preventCollision: props.preventCollision,
      allowOverlap: props.allowOverlap,
      isBounded: props.isBounded,
      compactType: props.compactType
    })

    const { dragState, handleDragStart } = useDrag({
      getLayout: () => layout.value,
      getConfig: interactionConfig,
      getContainer: () => containerRef.value,
      setLayout: (l) => { layout.value = l },
      commitLayout: updateLayout,
      getCallbacks: () => ({
        onDragStart: (...a) => emit('dragStart', ...a),
        onDrag: (...a) => emit('drag', ...a),
        onDragStop: (...a) => emit('dragStop', ...a)
      })
    })

    const { resizeState, handleResizeStart } = useResize({
      getLayout: () => layout.value,
      getConfig: interactionConfig,
      getContainer: () => containerRef.value,
      setLayout: (l) => { layout.value = l },
      commitLayout: updateLayout,
      getCallbacks: () => ({
        onResizeStart: (...a) => emit('resizeStart', ...a),
        onResize: (...a) => emit('resize', ...a),
        onResizeStop: (...a) => emit('resizeStop', ...a)
      })
    })

    return () => {
      const config = viewConfig()
      const rect = dragState.value.isDragging && containerRef.value
        ? containerRef.value.getBoundingClientRect()
        : null
      const children: VNode[] = []

      for (const item of layout.value) {
        const isDragging = dragState.value.draggedItem === item.id
        const isResizing = resizeState.value.resizedItem === item.id
        const position = computeItemBox(
          item, isDragging, isResizing, dragState.value, resizeState.value, config, rect
        )

        children.push(
          h(
            GridItemComponent,
            {
              key: item.id,
              item,
              position,
              isDragging,
              isResizing,
              isColliding: isResizing && !!resizeState.value.isColliding,
              isDraggable: props.isDraggable,
              isResizable: props.isResizable,
              resizeHandles: props.resizeHandles,
              draggableCancel: props.draggableCancel,
              onDragStart: handleDragStart,
              onResizeStart: handleResizeStart
            },
            { default: (sp: { item: GridItem }) => (slots.default ? slots.default(sp) : []) }
          )
        )
      }

      if (dragState.value.isDragging && dragState.value.placeholder) {
        children.push(
          h('div', {
            class: 'absolute rounded-lg transition-all duration-300 pointer-events-none',
            style: styleToString({
              ...pixelBoxFor(dragState.value.placeholder, config),
              'z-index': '9',
              background: 'rgba(59, 130, 246, 0.15)',
              border: '2px dashed rgb(59, 130, 246)',
              'box-sizing': 'border-box'
            })
          })
        )
      }

      if (resizeState.value.isResizing && resizeState.value.resizedItem) {
        const resizedItem = layout.value.find(i => i.id === resizeState.value.resizedItem)
        if (resizedItem) {
          children.push(
            h('div', {
              class: 'absolute rounded-lg transition-all duration-200 pointer-events-none',
              style: styleToString({
                ...pixelBoxFor(resizedItem, config),
                'z-index': '8',
                background: 'rgba(59, 130, 246, 0.1)',
                border: '2px dashed rgb(59, 130, 246)',
                'box-sizing': 'border-box'
              })
            })
          )
        }
      }

      return h(
        'div',
        {
          ref: containerRef,
          class: cn(
            'tailwind-grid-layout relative w-full overflow-auto',
            dragState.value.isDragging && 'dragging select-none',
            resizeState.value.isResizing && 'resizing'
          ),
          style: {
            ...computeContainerHeightStyle(layout.value, config, {
              autoSize: props.autoSize,
              preserveInitialHeight: props.preserveInitialHeight,
              initialHeight
            }),
            padding: `${props.containerPadding[1]}px ${props.containerPadding[0]}px`
          }
        },
        children
      )
    }
  }
})
