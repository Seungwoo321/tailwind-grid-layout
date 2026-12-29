import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core'
import { resizeHandleView, type ResizeHandleDir } from '@tailwind-grid-layout/core'

@Component({
  selector: 'tgl-resize-handle',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (view().kind === 'corner') {
      <span
        [attr.data-testid]="view().testid"
        [attr.class]="view().class"
        [attr.style]="view().style"
        (mousedown)="onStart($event)"
        (touchstart)="onStart($event)"
        (dblclick)="onDbl($event)"
      ></span>
    } @else if (view().kind === 'edge') {
      <div
        [attr.data-testid]="view().testid"
        [attr.class]="view().class"
        [attr.style]="view().style"
        (mousedown)="onStart($event)"
        (touchstart)="onStart($event)"
        (dblclick)="onDbl($event)"
      ></div>
    }
  `
})
export class ResizeHandleComponent {
  readonly position = input.required<ResizeHandleDir>()
  readonly isActive = input(true)
  readonly isVisible = input(true)
  readonly resizestart = output<MouseEvent | TouchEvent>()

  readonly view = computed(() => resizeHandleView(this.position(), this.isActive(), this.isVisible()))

  onStart(e: MouseEvent | TouchEvent): void {
    if (!this.isActive()) return
    e.stopPropagation()
    this.resizestart.emit(e)
  }

  onDbl(e: MouseEvent): void {
    e.preventDefault()
  }
}
