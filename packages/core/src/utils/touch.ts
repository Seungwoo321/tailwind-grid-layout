export interface Position {
  x: number
  y: number
}

export function getControlPosition(e: MouseEvent | TouchEvent | PointerEvent): Position | null {
  if ('touches' in e) {
    const touch = e.touches[0] || e.changedTouches[0]

    if (!touch) {
      return null
    }

    return {
      x: touch.clientX,
      y: touch.clientY
    }
  }

  return {
    x: e.clientX,
    y: e.clientY
  }
}

export function getTouchIdentifier(e: TouchEvent): number | null {
  if (e.targetTouches && e.targetTouches[0]) {
    return e.targetTouches[0].identifier
  }
  if (e.changedTouches && e.changedTouches[0]) {
    return e.changedTouches[0].identifier
  }
  return null
}

export function isPrimaryTouch(e: TouchEvent): boolean {
  return e.touches.length === 1 ||
         (e.touches.length > 1 && e.touches[0]?.identifier === getTouchIdentifier(e))
}

export const touchEventOptions: AddEventListenerOptions = { passive: false, capture: true }

export function preventDefaultTouchEvent(e: TouchEvent): void {
  if (e.cancelable) {
    e.preventDefault()
  }
}
