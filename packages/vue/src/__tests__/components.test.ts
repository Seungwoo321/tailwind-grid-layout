import { describe, it, expect, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h } from 'vue'
import { ResizeHandle } from '../components/ResizeHandle'
import { GridItemComponent } from '../components/GridItem'
import { useDrag } from '../composables/useDrag'
import type { GridItem, ResizeHandleDir } from '@tailwind-grid-layout/core'

afterEach(() => {
  document.body.innerHTML = ''
})

describe('ResizeHandle', () => {
  it('emits resizestart from an active corner handle and prevents dblclick', async () => {
    const w = mount(ResizeHandle, { props: { position: 'se' as ResizeHandleDir } })
    expect((w.element as HTMLElement).style.backgroundImage).toContain('data:image/svg+xml')
    await w.trigger('mousedown')
    await w.trigger('touchstart')
    await w.trigger('dblclick')
    expect(w.emitted('resizestart')?.length).toBe(2)
  })

  it('renders nothing for an invisible corner handle', () => {
    const w = mount(ResizeHandle, { props: { position: 'se' as ResizeHandleDir, isVisible: false } })
    expect(w.find('[data-testid]').exists()).toBe(false)
  })

  it('disables handlers on an inactive corner handle', async () => {
    const w = mount(ResizeHandle, { props: { position: 'nw' as ResizeHandleDir, isActive: false } })
    await w.trigger('mousedown')
    expect(w.emitted('resizestart')).toBeFalsy()
  })

  it('emits resizestart from an active edge handle', async () => {
    const w = mount(ResizeHandle, { props: { position: 'e' as ResizeHandleDir } })
    await w.trigger('mousedown')
    await w.trigger('touchstart')
    await w.trigger('dblclick')
    expect(w.emitted('resizestart')?.length).toBe(2)
  })

  it('disables handlers on an inactive edge handle', async () => {
    const w = mount(ResizeHandle, { props: { position: 's' as ResizeHandleDir, isActive: false } })
    await w.trigger('mousedown')
    expect(w.emitted('resizestart')).toBeFalsy()
  })

  it('renders nothing for an unknown position', () => {
    const w = mount(ResizeHandle, { props: { position: 'x' as ResizeHandleDir } })
    expect(w.find('[data-testid]').exists()).toBe(false)
  })
})

describe('GridItemComponent', () => {
  const item: GridItem = { id: 'a', x: 0, y: 0, w: 2, h: 2 }
  const position = { left: 0, top: 0, width: 100, height: 100 }

  function mountItem(props: Record<string, unknown> = {}, slot = true) {
    const dragStarts: unknown[] = []
    const resizeStarts: unknown[] = []
    const w = mount(GridItemComponent, {
      attachTo: document.body,
      props: {
        item,
        position,
        onDragStart: (...a: unknown[]) => dragStarts.push(a),
        onResizeStart: (...a: unknown[]) => resizeStarts.push(a),
        ...props
      },
      slots: slot ? { default: (sp: { item: GridItem }) => h('div', { class: 'content' }, sp.item.id) } : {}
    })
    return { w, dragStarts, resizeStarts }
  }

  it('starts a drag on mousedown and prevents dblclick', async () => {
    const { w, dragStarts } = mountItem()
    await w.trigger('mousedown')
    await w.trigger('dblclick')
    expect(dragStarts).toHaveLength(1)
  })

  it('starts a drag on touchstart', async () => {
    const { w, dragStarts } = mountItem()
    await w.trigger('touchstart')
    expect(dragStarts).toHaveLength(1)
  })

  it('does not start a drag on a static item', async () => {
    const { w, dragStarts } = mountItem({ item: { ...item, static: true } })
    expect(w.find('[data-testid]').exists()).toBe(false)
    await w.trigger('mousedown')
    expect(dragStarts).toHaveLength(0)
  })

  it('forwards a resize start from a handle', async () => {
    const { w, resizeStarts } = mountItem()
    await w.find('[data-testid="resize-handle-se"]').trigger('mousedown')
    expect(resizeStarts).toHaveLength(1)
  })

  it('does not render handles when not resizable', () => {
    const { w } = mountItem({ isResizable: false })
    expect(w.find('[data-testid="resize-handle-se"]').exists()).toBe(false)
  })

  it('renders without a default slot', () => {
    const { w } = mountItem({}, false)
    expect(w.find('[data-grid-id="a"]').exists()).toBe(true)
  })

  it('drags when a drag handle is present', async () => {
    const w = mount(GridItemComponent, {
      attachTo: document.body,
      props: {
        item,
        position,
        onDragStart: () => {}
      },
      slots: { default: () => h('div', { class: 'grid-drag-handle' }, 'handle') }
    })
    await w.find('.grid-drag-handle').trigger('mousedown')
    expect(w.find('[data-grid-id="a"]').exists()).toBe(true)
  })

  it('treats a data-testid resize handle (no class) as a resize, not a drag', async () => {
    const dragStarts: unknown[] = []
    const w = mount(GridItemComponent, {
      attachTo: document.body,
      props: { item, position, onDragStart: (...a: unknown[]) => dragStarts.push(a) },
      slots: { default: () => h('div', { 'data-testid': 'resize-handle-x' }, 'x') }
    })
    await w.find('[data-testid="resize-handle-x"]').trigger('mousedown')
    expect(dragStarts).toHaveLength(0)
  })

  it('applies dragging classes when isDragging is true', () => {
    const { w } = mountItem({ isDragging: true })
    expect(w.find('[data-grid-id="a"]').classes()).toContain('cursor-grabbing')
  })

  it('applies resizing and colliding classes', () => {
    const { w } = mountItem({ isResizing: true, isColliding: true })
    const classes = w.find('[data-grid-id="a"]').classes()
    expect(classes).toContain('z-40')
    expect(classes).toContain('ring-1')
  })

  it('uses the default cursor when not draggable', () => {
    const { w } = mountItem({ isDraggable: false })
    expect(w.find('[data-grid-id="a"]').classes()).toContain('cursor-default')
  })
})

describe('useDrag composable', () => {
  it('ignores a move when the container is null', async () => {
    const setLayoutCalls: unknown[] = []
    const Harness = defineComponent({
      setup() {
        const { handleDragStart } = useDrag({
          getLayout: () => [{ id: 'a', x: 0, y: 0, w: 2, h: 2 }],
          getConfig: () => ({
            cols: 12, rowHeight: 60, gap: 16, containerPadding: [0, 0], containerWidth: 1200,
            preventCollision: false, allowOverlap: false, isBounded: false, compactType: 'vertical'
          }),
          getContainer: () => null,
          setLayout: (l) => setLayoutCalls.push(l),
          commitLayout: () => {},
          getCallbacks: () => ({})
        })
        return { handleDragStart }
      },
      render() {
        return h('div')
      }
    })
    const w = mount(Harness, { attachTo: document.body })
    const el = document.createElement('div')
    ;(w.vm as unknown as { handleDragStart: (id: string, e: MouseEvent, el: HTMLElement) => void })
      .handleDragStart('a', new MouseEvent('mousedown', { clientX: 0, clientY: 0 }), el)
    document.dispatchEvent(new MouseEvent('mousemove', { clientX: 100, clientY: 100 }))
    expect(setLayoutCalls).toHaveLength(0)
    w.unmount()
  })
})
