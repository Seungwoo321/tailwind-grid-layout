<script lang="ts">
  import type { Snippet } from 'svelte'
  import type { GridItem as LayoutItem, ResizeHandleDir } from '@tailwind-grid-layout/core'
  import { shouldStartDrag, isVisibleHandle, itemClass } from '../itemInteraction'
  import { styleToString, type ItemBox } from '../gridView'
  import ResizeHandle from './ResizeHandle.svelte'

  interface Props {
    item: LayoutItem
    box: ItemBox
    isDragging?: boolean
    isResizing?: boolean
    isColliding?: boolean
    isDraggable?: boolean
    isResizable?: boolean
    resizeHandles?: ResizeHandleDir[]
    draggableCancel?: string
    ondragstart?: (id: string, e: MouseEvent | TouchEvent | PointerEvent, el: HTMLElement) => void
    onresizestart?: (id: string, handle: ResizeHandleDir, e: MouseEvent | TouchEvent | PointerEvent, el: HTMLElement) => void
    children?: Snippet<[{ item: LayoutItem }]>
  }

  let {
    item,
    box,
    isDragging = false,
    isResizing = false,
    isColliding = false,
    isDraggable = true,
    isResizable = true,
    resizeHandles = ['se'],
    draggableCancel,
    ondragstart,
    onresizestart,
    children
  }: Props = $props()

  const canDrag = $derived(isDraggable && item.isDraggable !== false)
  let rootEl: HTMLElement

  function onMouseDown(e: MouseEvent | TouchEvent | PointerEvent) {
    const target = e.target as HTMLElement
    if (shouldStartDrag(target, item, canDrag, draggableCancel)) {
      if ('touches' in e) e.preventDefault()
      ondragstart?.(item.id, e, rootEl)
    }
  }
  function onTouchStart(e: TouchEvent) {
    onMouseDown(e)
    e.stopPropagation()
  }
  function bindGestures(node: HTMLElement) {
    node.addEventListener('touchstart', onTouchStart, { passive: false })
    node.addEventListener('mousedown', onMouseDown)
    node.addEventListener('dblclick', onDbl)
    return {
      destroy() {
        node.removeEventListener('touchstart', onTouchStart)
        node.removeEventListener('mousedown', onMouseDown)
        node.removeEventListener('dblclick', onDbl)
      }
    }
  }

  function onDbl(e: MouseEvent) {
    e.preventDefault()
  }
</script>

<div
  role="group"
  aria-label={item.id}
  bind:this={rootEl}
  data-grid-id={item.id}
  class={itemClass(item, { isDragging, isResizing, isColliding, isDraggable: canDrag })}
  style={styleToString({
    left: box.left,
    top: box.top,
    width: box.width,
    height: box.height,
    transform: isDragging ? 'scale(1.02)' : 'scale(1)'
  })}
  use:bindGestures
>
  <div class="relative z-0 h-full w-full">
    {@render children?.({ item })}
  </div>
  {#if isResizable && !item.static && item.isResizable !== false}
    {#each resizeHandles as handle (handle)}
      <ResizeHandle
        position={handle}
        isActive={true}
        isVisible={isVisibleHandle(handle)}
        onresizestart={(e) => onresizestart?.(item.id, handle, e, rootEl)}
      />
    {/each}
  {/if}
</div>
