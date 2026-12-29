import { ChangeDetectionStrategy, Component, ElementRef, computed, inject, input, output } from '@angular/core'
import { NgTemplateOutlet } from '@angular/common'
import type { TemplateRef } from '@angular/core'
import {
  itemClass,
  isVisibleHandle,
  shouldStartDrag,
  styleToString,
  type GridItem,
  type ItemBox,
  type ResizeHandleDir
} from '@tailwind-grid-layout/core'
import { ResizeHandleComponent } from './resize-handle.component'

export interface DragStartEvent {
  id: string
  e: MouseEvent | TouchEvent | PointerEvent
  el: HTMLElement
}
export interface ResizeStartEvent extends DragStartEvent {
  handle: ResizeHandleDir
}

@Component({
  selector: 'tgl-grid-item',
  standalone: true,
  imports: [ResizeHandleComponent, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.data-grid-id]': 'item().id',
    '[attr.class]': 'rootClass()',
    '[attr.style]': 'rootStyle()',
    '(mousedown)': 'onMouseDown($event)',
    '(touchstart)': 'onTouchStart($event)',
    '(dblclick)': 'onDbl($event)'
  },
  template: `
    <div class="relative z-0 h-full w-full">
      @if (template()) {
        <ng-container [ngTemplateOutlet]="template()!" [ngTemplateOutletContext]="{ $implicit: item() }" />
      }
    </div>
    @if (isResizable()) {
      @for (handle of resizeHandles(); track handle) {
        <tgl-resize-handle
          [position]="handle"
          [isActive]="true"
          [isVisible]="visible(handle)"
          (resizestart)="onResize(handle, $event)"
        />
      }
    }
  `
})
export class GridItemComponent {
  private readonly elRef = inject(ElementRef<HTMLElement>)

  readonly item = input.required<GridItem>()
  readonly box = input.required<ItemBox>()
  readonly isDragging = input(false)
  readonly isResizing = input(false)
  readonly isColliding = input(false)
  readonly isDraggable = input(true)
  readonly isResizable = input(true)
  readonly resizeHandles = input<ResizeHandleDir[]>(['se'])
  readonly draggableCancel = input<string | undefined>(undefined)
  readonly template = input<TemplateRef<{ $implicit: GridItem }> | undefined>(undefined)

  readonly dragstart = output<DragStartEvent>()
  readonly resizestart = output<ResizeStartEvent>()

  readonly rootClass = computed(() =>
    itemClass(this.item(), {
      isDragging: this.isDragging(),
      isResizing: this.isResizing(),
      isColliding: this.isColliding(),
      isDraggable: this.isDraggable()
    })
  )

  readonly rootStyle = computed(() => {
    const box = this.box()
    return styleToString({
      left: box.left,
      top: box.top,
      width: box.width,
      height: box.height,
      transform: this.isDragging() ? 'scale(1.02)' : 'scale(1)'
    })
  })

  visible(handle: ResizeHandleDir): boolean {
    return isVisibleHandle(handle)
  }

  onMouseDown(e: MouseEvent | TouchEvent | PointerEvent): void {
    const target = e.target as HTMLElement
    if (shouldStartDrag(target, this.item(), this.isDraggable(), this.draggableCancel())) {
      if ('touches' in e) e.preventDefault()
      this.dragstart.emit({ id: this.item().id, e, el: this.elRef.nativeElement })
    }
  }

  onTouchStart(e: TouchEvent): void {
    this.onMouseDown(e)
    e.stopPropagation()
  }

  onDbl(e: MouseEvent): void {
    e.preventDefault()
  }

  onResize(handle: ResizeHandleDir, e: MouseEvent | TouchEvent): void {
    this.resizestart.emit({ id: this.item().id, handle, e, el: this.elRef.nativeElement })
  }
}
