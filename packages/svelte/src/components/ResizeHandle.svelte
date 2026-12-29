<script lang="ts">
  import type { ResizeHandleDir } from '@tailwind-grid-layout/core'
  import { resizeHandleView } from '../resizeHandleView'

  interface Props {
    position: ResizeHandleDir
    isActive?: boolean
    isVisible?: boolean
    onresizestart?: (e: MouseEvent | TouchEvent) => void
  }

  let { position, isActive = true, isVisible = true, onresizestart }: Props = $props()

  const view = $derived(resizeHandleView(position, isActive, isVisible))

  function handle(e: MouseEvent | TouchEvent) {
    if (!isActive) return
    e.stopPropagation()
    onresizestart?.(e)
  }
  function bindTouchResize(node: HTMLButtonElement) {
    node.addEventListener('touchstart', handle, { passive: false })
    return {
      destroy() {
        node.removeEventListener('touchstart', handle)
      }
    }
  }

  function noDbl(e: MouseEvent) {
    e.preventDefault()
  }
</script>

{#if view.kind !== 'none'}
  <button
    type="button"
    aria-label={`Resize ${position}`}
    disabled={!isActive}
    data-testid={view.testid}
    class={view.class}
    style={view.style}
    onmousedown={handle}
    use:bindTouchResize
    ondblclick={noDbl}
  ></button>
{/if}
