import { useEffect, useState, useRef, ComponentType } from 'react'

export interface WidthProviderProps {
  measureBeforeMount?: boolean
}

export function WidthProvider<P extends { width?: number }>(
  Component: ComponentType<P>
): ComponentType<Omit<P, 'width'> & WidthProviderProps> {
  return function WidthProviderComponent(
    props: Omit<P, 'width'> & WidthProviderProps
  ) {
    const { measureBeforeMount = false, ...rest } = props
    const [width, setWidth] = useState<number | undefined>(
      measureBeforeMount ? undefined : 1280
    )
    const elementRef = useRef<HTMLDivElement>(null)

    useEffect(() => {

      const measureElementWidth = () => {
        const element = elementRef.current
        if (!element) return
        const newWidth = element.offsetWidth
        setWidth(newWidth)
      }

      if (!measureBeforeMount) {
        measureElementWidth()
      }

      let resizeObserver: ResizeObserver | null = null
      if (elementRef.current && 'ResizeObserver' in window) {
        resizeObserver = new ResizeObserver(measureElementWidth)
        resizeObserver.observe(elementRef.current)
      } else {
        window.addEventListener('resize', measureElementWidth)
      }

      return () => {
        if (resizeObserver) {
          resizeObserver.disconnect()
        } else {
          window.removeEventListener('resize', measureElementWidth)
        }
      }
    }, [measureBeforeMount])

    if (measureBeforeMount && width === undefined) {
      return <div ref={elementRef} style={{ width: '100%' }} />
    }

    return (
      <div ref={elementRef} style={{ width: '100%' }}>
        <Component {...(rest as P)} width={width} />
      </div>
    )
  }
}
