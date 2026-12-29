import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  OnDestroy,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  type TemplateRef
} from '@angular/core'
import {
  cn,
  mergeItems,
  computeItemBox,
  pixelBoxFor,
  computeInitialHeight,
  computeContainerHeightStyle,
  styleToString,
  type GridItem,
  type CompactType,
  type ResizeHandleDir,
  type GridViewConfig
} from '@tailwind-grid-layout/core'
import { GridItemComponent, type DragStartEvent, type ResizeStartEvent } from './grid-item.component'
import { createDragBridge } from './createDragBridge'
import { createResizeBridge } from './createResizeBridge'

@Component({
  selector: 'tgl-grid-container',
  standalone: true,
  imports: [GridItemComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.class]': 'containerClass()',
    '[attr.style]': 'containerStyle()'
  },
  template: `
    @for (item of layout(); track item.id) {
      <tgl-grid-item
        [item]="item"
        [box]="boxFor(item)"
        [isDragging]="dragBridge.dragState().draggedItem === item.id"
        [isResizing]="resizeBridge.resizeState().resizedItem === item.id"
        [isColliding]="resizeBridge.resizeState().resizedItem === item.id && !!resizeBridge.resizeState().isColliding"
        [isDraggable]="isDraggable() && item.isDraggable !== false && !item.static"
        [isResizable]="isResizable() && item.isResizable !== false && !item.static"
        [resizeHandles]="resizeHandles()"
        [draggableCancel]="draggableCancel()"
        [template]="itemTemplate()"
        (dragstart)="onItemDragStart($event)"
        (resizestart)="onItemResizeStart($event)"
      />
    }
    @if (dragBridge.dragState().isDragging && dragBridge.dragState().placeholder) {
      <div
        class="absolute rounded-lg transition-all duration-300 pointer-events-none"
        [attr.style]="dragPlaceholderStyle()"
      ></div>
    }
    @if (resizePlaceholderStyle(); as rps) {
      <div
        class="absolute rounded-lg transition-all duration-200 pointer-events-none"
        [attr.style]="rps"
      ></div>
    }
  `
})
export class GridContainerComponent implements AfterViewInit, OnDestroy {
  private readonly elRef = inject(ElementRef<HTMLElement>)

  readonly items = input.required<GridItem[]>()
  readonly cols = input(12)
  readonly rowHeight = input(60)
  readonly gap = input(16)
  readonly margin = input<[number, number] | undefined>(undefined)
  readonly containerPadding = input<[number, number]>([16, 16])
  readonly maxRows = input<number | undefined>(undefined)
  readonly isDraggable = input(true)
  readonly isResizable = input(true)
  readonly preventCollision = input(false)
  readonly allowOverlap = input(false)
  readonly isBounded = input(true)
  readonly compactType = input<CompactType>('vertical')
  readonly resizeHandles = input<ResizeHandleDir[]>(['se'])
  readonly draggableCancel = input<string | undefined>(undefined)
  readonly autoSize = input(true)
  readonly preserveInitialHeight = input(false)
  readonly itemTemplate = input<TemplateRef<{ $implicit: GridItem }> | undefined>(undefined)

  readonly layoutChange = output<GridItem[]>()
  readonly dragStart = output<unknown[]>()
  readonly drag = output<unknown[]>()
  readonly dragStop = output<unknown[]>()
  readonly resizeStart = output<unknown[]>()
  readonly resize = output<unknown[]>()
  readonly resizeStop = output<unknown[]>()

  readonly layout = signal<GridItem[]>([])
  readonly containerWidth = signal(0)

  private readonly initialHeight = signal<number | null>(null)
  private firstSync = true
  private resizeObserver: ResizeObserver | null = null
  private readonly windowResize = () => this.measure()

  private readonly interactionConfig = () => ({
    cols: this.cols(), rowHeight: this.rowHeight(), gap: this.gap(), margin: this.margin(),
    containerPadding: this.containerPadding(), containerWidth: this.containerWidth(),
    maxRows: this.maxRows(), preventCollision: this.preventCollision(), allowOverlap: this.allowOverlap(),
    isBounded: this.isBounded(), compactType: this.compactType()
  })

  readonly dragBridge = createDragBridge({
    getLayout: () => this.layout(),
    getConfig: this.interactionConfig,
    getContainer: () => this.elRef.nativeElement,
    setLayout: (l) => this.layout.set(l),
    commitLayout: (l) => this.updateLayout(l),
    getCallbacks: () => ({
      onDragStart: (...a) => this.dragStart.emit(a),
      onDrag: (...a) => this.drag.emit(a),
      onDragStop: (...a) => this.dragStop.emit(a)
    })
  })

  readonly resizeBridge = createResizeBridge({
    getLayout: () => this.layout(),
    getConfig: this.interactionConfig,
    getContainer: () => this.elRef.nativeElement,
    setLayout: (l) => this.layout.set(l),
    commitLayout: (l) => this.updateLayout(l),
    getCallbacks: () => ({
      onResizeStart: (...a) => this.resizeStart.emit(a),
      onResize: (...a) => this.resize.emit(a),
      onResizeStop: (...a) => this.resizeStop.emit(a)
    })
  })

  constructor() {
    effect(() => {
      if (this.preserveInitialHeight() && this.initialHeight() === null) {
        this.initialHeight.set(computeInitialHeight(this.items(), this.rowHeight(), this.gap(), this.margin()))
      }
    })
    effect(() => {
      const incoming = this.items()
      this.layout.update(prev => {
        if (this.firstSync) {
          this.firstSync = false
          return incoming.map(i => ({ ...i }))
        }
        return mergeItems(prev, incoming, this.cols(), this.compactType(), this.allowOverlap())
      })
    })
  }

  ngAfterViewInit(): void {
    this.measure()
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.measure())
      this.resizeObserver.observe(this.elRef.nativeElement)
    } else {
      window.addEventListener('resize', this.windowResize)
    }
  }

  ngOnDestroy(): void {
    if (this.resizeObserver) this.resizeObserver.disconnect()
    else window.removeEventListener('resize', this.windowResize)
    this.dragBridge.destroy()
    this.resizeBridge.destroy()
  }

  private measure(): void {
    this.containerWidth.set(this.elRef.nativeElement.offsetWidth)
  }

  private viewConfig(): GridViewConfig {
    return {
      cols: this.cols(),
      rowHeight: this.rowHeight(),
      gap: this.gap(),
      margin: this.margin(),
      containerPadding: this.containerPadding(),
      containerWidth: this.containerWidth()
    }
  }

  private updateLayout(newLayout: GridItem[]): void {
    this.layout.set(newLayout)
    this.layoutChange.emit(newLayout)
  }

  readonly containerClass = computed(() =>
    cn(
      'tailwind-grid-layout relative w-full overflow-auto',
      this.dragBridge.dragState().isDragging && 'dragging select-none',
      this.resizeBridge.resizeState().isResizing && 'resizing'
    )
  )

  readonly containerStyle = computed(() => {
    const heightStyle = computeContainerHeightStyle(this.layout(), this.viewConfig(), {
      autoSize: this.autoSize(),
      preserveInitialHeight: this.preserveInitialHeight(),
      initialHeight: this.initialHeight()
    })
    const padding = this.containerPadding()
    return styleToString({ display: 'block', ...heightStyle, padding: `${padding[1]}px ${padding[0]}px` })
  })

  boxFor(item: GridItem) {
    return computeItemBox(
      item,
      this.dragBridge.dragState().draggedItem === item.id,
      this.resizeBridge.resizeState().resizedItem === item.id,
      this.dragBridge.dragState(),
      this.resizeBridge.resizeState(),
      this.viewConfig(),
      this.elRef.nativeElement.getBoundingClientRect()
    )
  }

  dragPlaceholderStyle(): string {
    const ph = this.dragBridge.dragState().placeholder
    if (!ph) return ''
    return styleToString({
      ...pixelBoxFor(ph, this.viewConfig()),
      'z-index': '9',
      background: 'rgba(59, 130, 246, 0.15)',
      border: '2px dashed rgb(59, 130, 246)',
      'box-sizing': 'border-box'
    })
  }

  resizePlaceholderStyle(): string | null {
    const st = this.resizeBridge.resizeState()
    if (!st.isResizing || !st.resizedItem) return null
    const item = this.layout().find(i => i.id === st.resizedItem)
    if (!item) return null
    return styleToString({
      ...pixelBoxFor(item, this.viewConfig()),
      'z-index': '8',
      background: 'rgba(59, 130, 246, 0.1)',
      border: '2px dashed rgb(59, 130, 246)',
      'box-sizing': 'border-box'
    })
  }

  onItemDragStart(e: DragStartEvent): void {
    this.dragBridge.handleDragStart(e.id, e.e, e.el)
  }

  onItemResizeStart(e: ResizeStartEvent): void {
    this.resizeBridge.handleResizeStart(e.id, e.handle, e.e, e.el)
  }
}
