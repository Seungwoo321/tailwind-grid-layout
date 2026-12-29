export function logTouchEvent(eventName: string, e: TouchEvent | MouseEvent) {
  if (process.env.NODE_ENV === 'development') {
    if ('touches' in e) {
      console.log(`🔥 TOUCH EVENT: ${eventName}`, {
        type: e.type,
        touches: e.touches.length,
        targetTouches: e.targetTouches?.length || 0,
        changedTouches: e.changedTouches?.length || 0,
        target: (e.target as Element)?.tagName,
        timestamp: Date.now()
      })
    } else {
      console.log(`🖱️ MOUSE EVENT: ${eventName}`, {
        type: e.type,
        target: (e.target as Element)?.tagName,
        timestamp: Date.now()
      })
    }
  }
}

export function enableTouchDebugging() {
  for (const event of ['touchstart', 'touchmove', 'touchend'] as const) {
    document.addEventListener(event, e => logTouchEvent(event, e), { passive: false })
  }
  for (const event of ['mousedown', 'mousemove', 'mouseup'] as const) {
    document.addEventListener(event, e => logTouchEvent(event, e))
  }

  if (process.env.NODE_ENV === 'development') {
    console.log('🚀 Touch debugging enabled')
  }
}
