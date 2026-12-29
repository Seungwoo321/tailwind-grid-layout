export function throttle<T extends (...args: never[]) => void>(
  func: T,
  waitMs: number
): (...args: Parameters<T>) => void {
  let timeout: ReturnType<typeof setTimeout> | null = null
  let lastRunMs = 0

  return (...args: Parameters<T>) => {
    const now = Date.now()
    const remaining = waitMs - (now - lastRunMs)

    if (remaining <= 0 || remaining > waitMs) {
      if (timeout) {
        clearTimeout(timeout)
        timeout = null
      }
      lastRunMs = now
      func(...args)
    } else if (!timeout) {
      timeout = setTimeout(() => {
        lastRunMs = Date.now()
        timeout = null
        func(...args)
      }, remaining)
    }
  }
}
