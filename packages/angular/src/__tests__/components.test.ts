import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { Component, ViewChild } from '@angular/core'
import { TestBed, type ComponentFixture } from '@angular/core/testing'
import type { GridItem } from '@tailwind-grid-layout/core'
import { GridContainerComponent } from '../lib/grid-container.component'
import { GridItemComponent } from '../lib/grid-item.component'
import { ResizeHandleComponent } from '../lib/resize-handle.component'

function mouse(type: string, clientX: number, clientY: number) {
  return new MouseEvent(type, { clientX, clientY, bubbles: true, cancelable: true })
}

function touch(type: string, touches: Array<{ clientX: number; clientY: number }>) {
  const e = new Event(type, { bubbles: true, cancelable: true })
  Object.defineProperty(e, 'touches', { value: touches, configurable: true })
  Object.defineProperty(e, 'changedTouches', { value: touches, configurable: true })
  return e as unknown as TouchEvent
}

@Component({
  standalone: true,
  imports: [ResizeHandleComponent],
  template: `<tgl-resize-handle [position]="position" [isActive]="isActive" [isVisible]="isVisible" (resizestart)="events.push($event)" />`
})
class HandleHost {
  position: 'se' | 'sw' | 'ne' | 'nw' | 'n' | 's' | 'e' | 'w' = 'se'
  isActive = true
  isVisible = true
  events: unknown[] = []
}

describe('ResizeHandleComponent', () => {
  let fixture: ComponentFixture<HandleHost>

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [HandleHost] }).compileComponents()
    fixture = TestBed.createComponent(HandleHost)
    fixture.detectChanges()
  })

  afterEach(() => {
    fixture.destroy()
  })

  function el(testid: string): HTMLElement | null {
    return fixture.nativeElement.querySelector(`[data-testid="${testid}"]`)
  }

  it('emits resizestart from an active corner on mouse and touch', () => {
    const corner = el('resize-handle-se')!
    corner.dispatchEvent(mouse('mousedown', 0, 0))
    corner.dispatchEvent(touch('touchstart', [{ clientX: 0, clientY: 0 }]))
    expect(fixture.componentInstance.events).toHaveLength(2)
  })

  it('prevents default on double-click', () => {
    const corner = el('resize-handle-se')!
    const e = mouse('dblclick', 0, 0)
    corner.dispatchEvent(e)
    expect(e.defaultPrevented).toBe(true)
  })

  it('ignores events on an inactive handle', () => {
    fixture.componentInstance.isActive = false
    fixture.detectChanges()
    el('resize-handle-se')!.dispatchEvent(mouse('mousedown', 0, 0))
    expect(fixture.componentInstance.events).toHaveLength(0)
  })

  it('renders nothing for an invisible corner', () => {
    fixture.componentInstance.isVisible = false
    fixture.detectChanges()
    expect(el('resize-handle-se')).toBeNull()
  })

  it('renders an edge handle and emits from it', () => {
    fixture.componentInstance.position = 'e'
    fixture.detectChanges()
    const edge = el('resize-handle-e')!
    expect(edge.tagName).toBe('DIV')
    edge.dispatchEvent(mouse('mousedown', 0, 0))
    expect(fixture.componentInstance.events).toHaveLength(1)
  })
})

@Component({
  standalone: true,
  imports: [GridItemComponent],
  template: `
    <tgl-grid-item
      [item]="item"
      [box]="box"
      [isDragging]="isDragging"
      [isResizing]="isResizing"
      [isColliding]="isColliding"
      [isDraggable]="isDraggable"
      [isResizable]="isResizable"
      [draggableCancel]="draggableCancel"
      [template]="withTemplate ? tpl : undefined"
      (dragstart)="dragStarts.push($event)"
      (resizestart)="resizeStarts.push($event)"
    />
    <ng-template #tpl let-item>
      <div class="cell" [attr.data-cell]="item.id">{{ item.id }}</div>
    </ng-template>
  `
})
class ItemHost {
  item: GridItem = { id: 'a', x: 0, y: 0, w: 2, h: 2 }
  box = { left: 0, top: 0, width: 100, height: 100 }
  isDragging = false
  isResizing = false
  isColliding = false
  isDraggable = true
  isResizable = true
  draggableCancel?: string
  withTemplate = true
  dragStarts: unknown[] = []
  resizeStarts: unknown[] = []
}

describe('GridItemComponent', () => {
  let fixture: ComponentFixture<ItemHost>

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [ItemHost] }).compileComponents()
    fixture = TestBed.createComponent(ItemHost)
    fixture.detectChanges()
  })

  afterEach(() => {
    fixture.destroy()
  })

  function root(): HTMLElement {
    return fixture.nativeElement.querySelector('[data-grid-id="a"]')!
  }

  it('renders projected content through the template', () => {
    expect(root().querySelector('[data-cell="a"]')?.textContent).toContain('a')
  })

  it('renders without a template', () => {
    fixture.componentInstance.withTemplate = false
    fixture.detectChanges()
    expect(root()).toBeTruthy()
    expect(root().querySelector('[data-cell="a"]')).toBeNull()
  })

  it('emits dragstart on mousedown and prevents dblclick', () => {
    root().dispatchEvent(mouse('mousedown', 0, 0))
    const dbl = mouse('dblclick', 0, 0)
    root().dispatchEvent(dbl)
    expect(fixture.componentInstance.dragStarts).toHaveLength(1)
    expect(dbl.defaultPrevented).toBe(true)
  })

  it('emits dragstart on touchstart and prevents default', () => {
    const e = touch('touchstart', [{ clientX: 0, clientY: 0 }])
    let prevented = false
    e.preventDefault = () => { prevented = true }
    root().dispatchEvent(e)
    expect(fixture.componentInstance.dragStarts).toHaveLength(1)
    expect(prevented).toBe(true)
  })

  it('does not drag a static item', () => {
    fixture.componentInstance.item = { ...fixture.componentInstance.item, static: true }
    fixture.detectChanges()
    root().dispatchEvent(mouse('mousedown', 0, 0))
    expect(fixture.componentInstance.dragStarts).toHaveLength(0)
  })

  it('does not drag from a draggableCancel target', () => {
    fixture.componentInstance.draggableCancel = '[data-cell]'
    fixture.detectChanges()
    root().querySelector('[data-cell="a"]')!.dispatchEvent(mouse('mousedown', 0, 0))
    expect(fixture.componentInstance.dragStarts).toHaveLength(0)
  })

  it('forwards a resize start from the default se handle', () => {
    root().querySelector('[data-testid="resize-handle-se"]')!.dispatchEvent(mouse('mousedown', 0, 0))
    expect(fixture.componentInstance.resizeStarts).toHaveLength(1)
    expect(fixture.componentInstance.dragStarts).toHaveLength(0)
  })

  it('renders no handles when not resizable', () => {
    fixture.componentInstance.isResizable = false
    fixture.detectChanges()
    expect(root().querySelector('[data-testid="resize-handle-se"]')).toBeNull()
  })

  it('applies dragging / resizing / colliding classes', () => {
    fixture.componentInstance.isDragging = true
    fixture.detectChanges()
    expect(root().className).toContain('cursor-grabbing')
    expect(root().getAttribute('style')).toContain('scale(1.02)')

    fixture.componentInstance.isDragging = false
    fixture.componentInstance.isResizing = true
    fixture.componentInstance.isColliding = true
    fixture.detectChanges()
    expect(root().className).toContain('z-40')
    expect(root().className).toContain('ring-1')
  })

  it('uses the default cursor when not draggable', () => {
    fixture.componentInstance.isDraggable = false
    fixture.detectChanges()
    expect(root().className).toContain('cursor-default')
  })
})

@Component({
  standalone: true,
  imports: [GridContainerComponent],
  template: `
    <tgl-grid-container
      [items]="items"
      [resizeHandles]="resizeHandles"
      [preserveInitialHeight]="preserveInitialHeight"
      [autoSize]="autoSize"
      [itemTemplate]="tpl"
      (layoutChange)="layouts.push($event)"
      (dragStart)="dragStarts.push($event)"
      (drag)="drags.push($event)"
      (dragStop)="dragStops.push($event)"
      (resizeStart)="resizeStarts.push($event)"
      (resize)="resizes.push($event)"
      (resizeStop)="resizeStops.push($event)"
    />
    <ng-template #tpl let-item>
      <div class="cell" [attr.data-cell]="item.id">{{ item.id }}</div>
    </ng-template>
  `
})
class GridHost {
  @ViewChild(GridContainerComponent) grid!: GridContainerComponent
  items: GridItem[] = [
    { id: 'a', x: 0, y: 0, w: 2, h: 2 },
    { id: 'b', x: 4, y: 0, w: 2, h: 2 }
  ]
  resizeHandles: Array<'se' | 'n' | 'e'> = ['se']
  preserveInitialHeight = false
  autoSize = true
  layouts: unknown[] = []
  dragStarts: unknown[] = []
  drags: unknown[] = []
  dragStops: unknown[] = []
  resizeStarts: unknown[] = []
  resizes: unknown[] = []
  resizeStops: unknown[] = []
}

describe('GridContainerComponent', () => {
  let fixture: ComponentFixture<GridHost>

  function create(setup?: (host: GridHost) => void): ComponentFixture<GridHost> {
    const f = TestBed.createComponent(GridHost)
    if (setup) setup(f.componentInstance)
    f.detectChanges()
    return f
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [GridHost] }).compileComponents()
  })

  afterEach(() => {
    fixture?.destroy()
    document.body.innerHTML = ''
  })

  function item(id: string): HTMLElement {
    return fixture.nativeElement.querySelector(`[data-grid-id="${id}"]`)!
  }
  function gridEl(): HTMLElement {
    return fixture.nativeElement.querySelector('tgl-grid-container')!
  }

  it('renders items through the item template', () => {
    fixture = create()
    expect(fixture.nativeElement.querySelectorAll('[data-grid-id]')).toHaveLength(2)
    expect(item('a').textContent).toContain('a')
  })

  it('runs a full drag cycle and emits drag + layout events', () => {
    fixture = create()
    item('a').dispatchEvent(mouse('mousedown', 0, 0))
    document.dispatchEvent(mouse('mousemove', 200, 120))
    fixture.detectChanges()
    document.dispatchEvent(mouse('mouseup', 200, 120))
    fixture.detectChanges()
    const host = fixture.componentInstance
    expect(host.dragStarts).toHaveLength(1)
    expect(host.drags.length).toBeGreaterThan(0)
    expect(host.dragStops).toHaveLength(1)
    expect(host.layouts.length).toBeGreaterThan(0)
  })

  it('shows the drag placeholder while dragging', () => {
    fixture = create()
    item('a').dispatchEvent(mouse('mousedown', 0, 0))
    document.dispatchEvent(mouse('mousemove', 150, 90))
    fixture.detectChanges()
    expect(gridEl().querySelector<HTMLElement>('.pointer-events-none')!.style.zIndex).toBe('9')
    expect(gridEl().innerHTML).toContain('rgba(59, 130, 246, 0.15)')
    document.dispatchEvent(mouse('mouseup', 150, 90))
  })

  it('runs a resize cycle with placeholder and emits resize events', () => {
    fixture = create()
    fixture.componentInstance.grid.containerWidth.set(1216)
    item('a').querySelector('[data-testid="resize-handle-se"]')!.dispatchEvent(mouse('mousedown', 0, 0))
    document.dispatchEvent(mouse('mousemove', 100, 76))
    fixture.detectChanges()
    expect(gridEl().innerHTML).toContain('rgba(59, 130, 246, 0.1)')
    document.dispatchEvent(mouse('mouseup', 100, 76))
    fixture.detectChanges()
    const host = fixture.componentInstance
    expect(host.resizeStarts).toHaveLength(1)
    expect(host.resizes.length).toBeGreaterThan(0)
    expect(host.resizeStops).toHaveLength(1)
    expect(host.layouts).toEqual([[{ ...host.items[0], w: 3, h: 3 }, host.items[1]]])
    expect(item('a').style.width).toBe('284px')
  })

  it('does not start a drag on a static item', () => {
    fixture = create(h => { h.items = [{ id: 'a', x: 0, y: 0, w: 2, h: 2, static: true }] })
    item('a').dispatchEvent(mouse('mousedown', 0, 0))
    document.dispatchEvent(mouse('mousemove', 200, 120))
    expect(fixture.componentInstance.dragStarts).toHaveLength(0)
  })

  it('reconciles when items are added and removed', () => {
    fixture = create()
    const host = fixture.componentInstance
    host.items = [...host.items, { id: 'c', x: 0, y: 9, w: 2, h: 2 }]
    fixture.detectChanges()
    expect(fixture.nativeElement.querySelectorAll('[data-grid-id]')).toHaveLength(3)
    host.items = [{ id: 'a', x: 0, y: 0, w: 2, h: 2 }]
    fixture.detectChanges()
    expect(fixture.nativeElement.querySelectorAll('[data-grid-id]')).toHaveLength(1)
  })

  it('renders edge resize handles when requested', () => {
    fixture = create(h => { h.resizeHandles = ['n', 'e'] })
    expect(item('a').querySelector('[data-testid="resize-handle-n"]')).toBeTruthy()
    expect(item('a').querySelector('[data-testid="resize-handle-e"]')).toBeTruthy()
  })

  it('applies a fixed height with preserveInitialHeight + autoSize off', () => {
    fixture = create(h => { h.preserveInitialHeight = true; h.autoSize = false })
    expect(gridEl().getAttribute('style')).toContain('height')
  })

  it('preserves the height when enabled after mount without reverting a drag', () => {
    fixture = create()
    const host = fixture.componentInstance
    host.grid.containerWidth.set(1216)
    item('a').dispatchEvent(mouse('mousedown', 0, 0))
    document.dispatchEvent(mouse('mousemove', 116, 16))
    document.dispatchEvent(mouse('mouseup', 116, 16))
    expect(host.layouts).toEqual([[{ ...host.items[0], x: 1 }, host.items[1]]])
    host.preserveInitialHeight = true
    host.autoSize = false
    fixture.detectChanges()
    expect(gridEl().style.height).toBe('184px')
    expect(host.grid.layout()).toEqual(host.layouts[0])
    expect(gridEl().style.display).toBe('block')
  })

  it('detaches an active resize when destroyed', () => {
    fixture = create()
    const host = fixture.componentInstance
    item('a').querySelector('[data-testid="resize-handle-se"]')!.dispatchEvent(mouse('mousedown', 0, 0))
    expect(host.resizeStarts).toHaveLength(1)
    fixture.destroy()
    document.dispatchEvent(mouse('mousemove', 120, 120))
    document.dispatchEvent(mouse('mouseup', 120, 120))
    expect(host.resizes).toHaveLength(0)
    expect(host.resizeStops).toHaveLength(0)
    expect(host.layouts).toHaveLength(0)
  })

  it('uses min-height when autoSize is on', () => {
    fixture = create()
    expect(gridEl().getAttribute('style')).toContain('min-height')
  })

  it('returns empty styles for the edge placeholder branches', () => {
    fixture = create()
    const grid = fixture.componentInstance.grid
    expect(grid.dragPlaceholderStyle()).toBe('')
    expect(grid.resizePlaceholderStyle()).toBeNull()
  })

  it('returns null for the resize placeholder when the item vanished', () => {
    fixture = create()
    const grid = fixture.componentInstance.grid
    item('a').querySelector('[data-testid="resize-handle-se"]')!.dispatchEvent(mouse('mousedown', 0, 0))
    grid.layout.set([{ id: 'zz', x: 0, y: 0, w: 1, h: 1 }])
    expect(grid.resizePlaceholderStyle()).toBeNull()
    document.dispatchEvent(mouse('mouseup', 0, 0))
  })

  it('observes the container with ResizeObserver when available', () => {
    const observe = vi.fn()
    const disconnect = vi.fn()
    vi.stubGlobal('ResizeObserver', class {
      observe = observe
      unobserve() {}
      disconnect = disconnect
    })
    fixture = create()
    expect(observe).toHaveBeenCalled()
    fixture.destroy()
    expect(disconnect).toHaveBeenCalled()
    vi.unstubAllGlobals()
  })

  it('falls back to window resize when ResizeObserver is unavailable', () => {
    const addSpy = vi.spyOn(window, 'addEventListener')
    const removeSpy = vi.spyOn(window, 'removeEventListener')
    fixture = create()
    expect(addSpy).toHaveBeenCalledWith('resize', expect.any(Function))
    window.dispatchEvent(new Event('resize'))
    fixture.destroy()
    expect(removeSpy).toHaveBeenCalledWith('resize', expect.any(Function))
    addSpy.mockRestore()
    removeSpy.mockRestore()
  })
})
