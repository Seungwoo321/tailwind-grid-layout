<script lang="ts">
  import { onMount, onDestroy, untrack, type Snippet } from 'svelte'
  import {
    cn,
    type GridItem,
    type CompactType,
    type ResizeHandleDir
  } from '@tailwind-grid-layout/core'
  import { createDragBinding } from '../bindings/createDragBinding'
  import { createResizeBinding } from '../bindings/createResizeBinding'
  import {
    mergeItems,
    computeItemBox,
    pixelBoxFor,
    computeInitialHeight,
    computeContainerHeightStyle,
    styleToString,
    type GridViewConfig
  } from '../gridView'
  import GridItemComponent from './GridItem.svelte'

  interface Props {
    items: GridItem[]
    cols?: number
    rowHeight?: number
    gap?: number
    margin?: [number, number]
    containerPadding?: [number, number]
    maxRows?: number
    isDraggable?: boolean
    isResizable?: boolean
    preventCollision?: boolean
    allowOverlap?: boolean
    isBounded?: boolean
    compactType?: CompactType
    resizeHandles?: ResizeHandleDir[]
    draggableCancel?: string
    autoSize?: boolean
    preserveInitialHeight?: boolean
    onlayoutchange?: (layout: GridItem[]) => void
    ondragstart?: (...args: unknown[]) => void
    ondrag?: (...args: unknown[]) => void
    ondragstop?: (...args: unknown[]) => void
    onresizestart?: (...args: unknown[]) => void
    onresize?: (...args: unknown[]) => void
    onresizestop?: (...args: unknown[]) => void
    children?: Snippet<[{ item: GridItem }]>
  }

  let {
    items,
    cols = 12,
    rowHeight = 60,
    gap = 16,
    margin,
    containerPadding = [16, 16],
    maxRows,
    isDraggable = true,
    isResizable = true,
    preventCollision = false,
    allowOverlap = false,
    isBounded = true,
    compactType = 'vertical',
    resizeHandles = ['se'],
    draggableCancel,
    autoSize = true,
    preserveInitialHeight = false,
    onlayoutchange,
    ondragstart,
    ondrag,
    ondragstop,
    onresizestart,
    onresize,
    onresizestop,
    children: itemSnippet
  }: Props = $props()

  let containerEl = $state<HTMLElement | null>(null)
  let containerWidth = $state(0)
  let layout = $state<GridItem[]>(untrack(() => items.map(i => ({ ...i }))))

  const initialHeight = untrack(() =>
    computeInitialHeight(items, rowHeight, gap, margin)
  )

  const viewConfig = (): GridViewConfig => ({ cols, rowHeight, gap, margin, containerPadding, containerWidth })

  function updateLayout(newLayout: GridItem[]) {
    layout = newLayout
    onlayoutchange?.(layout)
  }

  const interactionConfig = () => ({
    ...viewConfig(),
    maxRows, preventCollision, allowOverlap, isBounded, compactType
  })

  const drag = createDragBinding({
    getLayout: () => layout,
    getConfig: interactionConfig,
    getContainer: () => containerEl,
    setLayout: (l) => { layout = l },
    commitLayout: updateLayout,
    getCallbacks: () => ({
      onDragStart: (...a) => ondragstart?.(...a),
      onDrag: (...a) => ondrag?.(...a),
      onDragStop: (...a) => ondragstop?.(...a)
    })
  })
  const dragState = drag.dragState

  const resize = createResizeBinding({
    getLayout: () => layout,
    getConfig: interactionConfig,
    getContainer: () => containerEl,
    setLayout: (l) => { layout = l },
    commitLayout: updateLayout,
    getCallbacks: () => ({
      onResizeStart: (...a) => onresizestart?.(...a),
      onResize: (...a) => onresize?.(...a),
      onResizeStop: (...a) => onresizestop?.(...a)
    })
  })
  const resizeState = resize.resizeState

  const itemsFromHost = $derived(items)
  $effect(() => {
    const next = itemsFromHost.map(item => ({ ...item }))
    layout = untrack(() => mergeItems(layout, next, cols, compactType, allowOverlap))
  })

  onMount(() => {
    const measure = () => {
      if (containerEl) containerWidth = containerEl.offsetWidth
    }
    measure()
    if (typeof ResizeObserver !== 'undefined' && containerEl) {
      const ro = new ResizeObserver(measure)
      ro.observe(containerEl)
      return () => ro.disconnect()
    }
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  })

  onDestroy(() => {
    drag.destroy()
    resize.destroy()
  })

  const heightStyle = $derived(
    computeContainerHeightStyle(layout, viewConfig(), { autoSize, preserveInitialHeight, initialHeight })
  )
</script>

<div
  bind:this={containerEl}
  class={cn(
    'tailwind-grid-layout relative w-full overflow-auto',
    $dragState.isDragging && 'dragging select-none',
    $resizeState.isResizing && 'resizing'
  )}
  style={styleToString({ ...heightStyle, padding: `${containerPadding[1]}px ${containerPadding[0]}px` })}
>
  {#each layout as item (item.id)}
    <GridItemComponent
      {item}
      box={computeItemBox(
        item,
        $dragState.draggedItem === item.id,
        $resizeState.resizedItem === item.id,
        $dragState,
        $resizeState,
        viewConfig(),
        containerEl ? containerEl.getBoundingClientRect() : null
      )}
      isDragging={$dragState.draggedItem === item.id}
      isResizing={$resizeState.resizedItem === item.id}
      isColliding={$resizeState.resizedItem === item.id && !!$resizeState.isColliding}
      {isDraggable}
      {isResizable}
      {resizeHandles}
      {draggableCancel}
      ondragstart={drag.handleDragStart}
      onresizestart={resize.handleResizeStart}
    >
      {#snippet children({ item: slotItem })}
        {@render itemSnippet?.({ item: slotItem })}
      {/snippet}
    </GridItemComponent>
  {/each}

  {#if $dragState.isDragging && $dragState.placeholder}
    <div
      class="absolute rounded-lg transition-all duration-300 pointer-events-none"
      style={styleToString({
        ...pixelBoxFor($dragState.placeholder, viewConfig()),
        'z-index': '9',
        background: 'rgba(59, 130, 246, 0.15)',
        border: '2px dashed rgb(59, 130, 246)',
        'box-sizing': 'border-box'
      })}
    ></div>
  {/if}

  {#if $resizeState.isResizing && $resizeState.resizedItem}
    {@const resizedItem = layout.find(i => i.id === $resizeState.resizedItem)}
    {#if resizedItem}
      <div
        class="absolute rounded-lg transition-all duration-200 pointer-events-none"
        style={styleToString({
          ...pixelBoxFor(resizedItem, viewConfig()),
          'z-index': '8',
          background: 'rgba(59, 130, 246, 0.1)',
          border: '2px dashed rgb(59, 130, 246)',
          'box-sizing': 'border-box'
        })}
      ></div>
    {/if}
  {/if}
</div>
