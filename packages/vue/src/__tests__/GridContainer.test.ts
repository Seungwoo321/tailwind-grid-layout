import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest'
import { mount, type VueWrapper } from '@vue/test-utils'
import { h, nextTick } from 'vue'
import { GridContainer } from '../components/GridContainer'
import type { GridItem } from '@tailwind-grid-layout/core'

const baseItems: GridItem[] = [
  { id: 'a', x: 0, y: 0, w: 2, h: 2 },
  { id: 'b', x: 4, y: 0, w: 2, h: 2 }
]

function mountGrid(props: Record<string, unknown> = {}) {
  return mount(GridContainer, {
    attachTo: document.body,
    props: { items: baseItems, ...props },
    slots: {
      default: (sp: { item: GridItem }) => h('div', { class: 'cell' }, sp.item.id)
    }
  })
}

function dispatchMouse(type: string, clientX: number, clientY: number) {
  document.dispatchEvent(new MouseEvent(type, { clientX, clientY, bubbles: true, cancelable: true }))
}

let wrapper: VueWrapper | null = null

afterEach(() => {
  wrapper?.unmount()
  wrapper = null
  vi.restoreAllMocks()
  document.body.innerHTML = ''
})

describe('Vue GridContainer', () => {
  it('keeps committed geometry through configuration updates and accepts new item props', async () => {
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(1200)
    const items = [{ id: 'a', x: 0, y: 0, w: 2, h: 2 }]
    const props = { items, gap: 0, containerPadding: [0, 0], rowHeight: 60 }
    wrapper = mountGrid(props)
    const tile = wrapper.get<HTMLElement>('[data-grid-id="a"]')
    await tile.trigger('mousedown', { clientX: 0, clientY: 0 })
    dispatchMouse('mousemove', 200, 0)
    await nextTick()
    expect(wrapper.get<HTMLElement>('.pointer-events-none').element.style.left).toBe('200px')
    expect(wrapper.get<HTMLElement>('.pointer-events-none').element.style.zIndex).toBe('9')
    dispatchMouse('mouseup', 200, 0)
    await nextTick()
    expect(tile.element.style.left).toBe('200px')
    await tile.get('[data-testid="resize-handle-se"]').trigger('mousedown', { clientX: 400, clientY: 120 })
    dispatchMouse('mousemove', 500, 180)
    await nextTick()
    expect(wrapper.get<HTMLElement>('.pointer-events-none').element.style.width).toBe('300px')
    expect(wrapper.get<HTMLElement>('.pointer-events-none').element.style.zIndex).toBe('8')
    dispatchMouse('mouseup', 500, 180)
    await nextTick()
    expect(tile.element.style.width).toBe('300px')
    expect(tile.element.style.height).toBe('180px')
    expect(wrapper.emitted('layoutChange')).toEqual([
      [[{ id: 'a', x: 2, y: 0, w: 2, h: 2 }]],
      [[{ id: 'a', x: 2, y: 0, w: 3, h: 3 }]]
    ])
    await wrapper.setProps({ cols: 6 })
    expect(tile.element.style.left).toBe('400px')
    expect(tile.element.style.width).toBe('600px')
    await wrapper.setProps({ items: [{ id: 'a', x: 1, y: 0, w: 1, h: 2, static: true }] })
    expect(tile.element.style.left).toBe('200px')
    expect(tile.element.querySelector('[data-testid]')).toBeNull()
  })

  it.each(['[data-grid-id="a"]', '[data-testid="resize-handle-se"]'])(
    'detaches an active interaction on unmount from %s',
    async selector => {
      const onLayoutChange = vi.fn()
      wrapper = mountGrid({ onLayoutChange })
      await wrapper.get(selector).trigger('mousedown', { clientX: 0, clientY: 0 })
      expect(document.body.style.userSelect).toBe('none')
      wrapper.unmount()
      wrapper = null
      dispatchMouse('mousemove', 200, 120)
      dispatchMouse('mouseup', 200, 120)
      expect(onLayoutChange).not.toHaveBeenCalled()
      expect(document.body.style.userSelect).toBe('')
      expect(document.body.classList.contains('grid-dragging')).toBe(false)
    }
  )

  it('renders items through the scoped slot', () => {
    wrapper = mountGrid()
    expect(wrapper.findAll('[data-grid-id]')).toHaveLength(2)
    expect(wrapper.find('[data-grid-id="a"]').text()).toContain('a')
  })

  it('runs a full drag cycle and emits drag + layout events', async () => {
    wrapper = mountGrid()
    await wrapper.find('[data-grid-id="a"]').trigger('mousedown', { clientX: 0, clientY: 0 })
    dispatchMouse('mousemove', 200, 120)
    await nextTick()
    dispatchMouse('mouseup', 200, 120)
    await nextTick()
    expect(wrapper.emitted('dragStart')).toBeTruthy()
    expect(wrapper.emitted('drag')).toBeTruthy()
    expect(wrapper.emitted('dragStop')).toBeTruthy()
    expect(wrapper.emitted('layoutChange')).toBeTruthy()
  })

  it('shows a drag placeholder while dragging', async () => {
    wrapper = mountGrid()
    await wrapper.find('[data-grid-id="a"]').trigger('mousedown', { clientX: 0, clientY: 0 })
    dispatchMouse('mousemove', 150, 80)
    await nextTick()
    expect(wrapper.html()).toContain('rgba(59, 130, 246, 0.15)')
    dispatchMouse('mouseup', 150, 80)
    await nextTick()
  })

  it('runs a resize cycle and emits resize + layout events', async () => {
    wrapper = mountGrid()
    await wrapper.find('[data-testid="resize-handle-se"]').trigger('mousedown', { clientX: 0, clientY: 0 })
    dispatchMouse('mousemove', 300, 200)
    await nextTick()
    expect(wrapper.html()).toContain('rgba(59, 130, 246, 0.1)')
    dispatchMouse('mouseup', 300, 200)
    await nextTick()
    expect(wrapper.emitted('resizeStart')).toBeTruthy()
    expect(wrapper.emitted('resize')).toBeTruthy()
    expect(wrapper.emitted('resizeStop')).toBeTruthy()
    expect(wrapper.emitted('layoutChange')).toBeTruthy()
  })

  it('does not start a drag on a static item', async () => {
    wrapper = mountGrid({ items: [{ id: 'a', x: 0, y: 0, w: 2, h: 2, static: true }] })
    await wrapper.find('[data-grid-id="a"]').trigger('mousedown', { clientX: 0, clientY: 0 })
    dispatchMouse('mousemove', 200, 120)
    await nextTick()
    expect(wrapper.emitted('dragStart')).toBeFalsy()
  })

  it('does not start a drag when clicking a draggableCancel element', async () => {
    wrapper = mount(GridContainer, {
      attachTo: document.body,
      props: { items: baseItems, draggableCancel: '.no-drag' },
      slots: { default: (sp: { item: GridItem }) => h('div', { class: 'no-drag' }, sp.item.id) }
    })
    await wrapper.find('.no-drag').trigger('mousedown', { clientX: 0, clientY: 0 })
    expect(wrapper.emitted('dragStart')).toBeFalsy()
  })

  it('merges positions when items are added or removed', async () => {
    wrapper = mountGrid()
    await wrapper.setProps({ items: [...baseItems, { id: 'c', x: 0, y: 5, w: 2, h: 2 }] })
    await nextTick()
    expect(wrapper.findAll('[data-grid-id]')).toHaveLength(3)
    await wrapper.setProps({ items: [{ id: 'a', x: 0, y: 0, w: 2, h: 2 }] })
    await nextTick()
    expect(wrapper.findAll('[data-grid-id]')).toHaveLength(1)
  })

  it('adopts incoming positions when item ids are unchanged', async () => {
    wrapper = mountGrid()
    await wrapper.setProps({ items: [
      { id: 'a', x: 3, y: 3, w: 2, h: 2 },
      { id: 'b', x: 4, y: 0, w: 2, h: 2 }
    ] })
    await nextTick()
    expect(wrapper.findAll('[data-grid-id]')).toHaveLength(2)
  })

  it('renders edge resize handles when requested', () => {
    wrapper = mountGrid({ resizeHandles: ['n', 's', 'e', 'w'] })
    expect(wrapper.find('[data-testid="resize-handle-n"]').exists()).toBe(true)
    expect(wrapper.find('[data-testid="resize-handle-e"]').exists()).toBe(true)
  })

  it('applies a fixed height with preserveInitialHeight + autoSize=false', () => {
    wrapper = mountGrid({ preserveInitialHeight: true, autoSize: false })
    const style = wrapper.find('.tailwind-grid-layout').attributes('style') || ''
    expect(style).toContain('height')
  })

  it('uses min-height from both autoSize and preserveInitialHeight', () => {
    wrapper = mountGrid({ preserveInitialHeight: true, autoSize: true })
    const style = wrapper.find('.tailwind-grid-layout').attributes('style') || ''
    expect(style).toContain('min-height')
  })

  it('emits no minHeight when autoSize is off and preserveInitialHeight is off', () => {
    wrapper = mountGrid({ autoSize: false })
    const style = wrapper.find('.tailwind-grid-layout').attributes('style') || ''
    expect(style).not.toContain('min-height')
  })

  it('handles an empty grid with margin and preserveInitialHeight', () => {
    wrapper = mountGrid({ items: [], margin: [10, 20], preserveInitialHeight: true, autoSize: false })
    expect(wrapper.findAll('[data-grid-id]')).toHaveLength(0)
    expect(wrapper.find('.tailwind-grid-layout').exists()).toBe(true)
  })

  it('honours an explicit margin for layout sizing', () => {
    wrapper = mountGrid({ margin: [10, 20] })
    const style = wrapper.find('.tailwind-grid-layout').attributes('style') || ''
    expect(style).toContain('min-height')
  })

  it('renders items even without a default slot', () => {
    wrapper = mount(GridContainer, { attachTo: document.body, props: { items: baseItems } })
    expect(wrapper.findAll('[data-grid-id]')).toHaveLength(2)
  })
})

describe('Vue GridContainer with ResizeObserver', () => {
  beforeEach(() => {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      }
    )
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('observes the container with ResizeObserver when available', () => {
    wrapper = mountGrid()
    expect(wrapper.find('.tailwind-grid-layout').exists()).toBe(true)
    wrapper.unmount()
    wrapper = null
  })
})
