import { afterEach, expect, it, vi } from 'vitest'
import { renderToString } from 'react-dom/server'
import { ResponsiveGridContainer } from '../ResponsiveGridContainer'

afterEach(() => vi.unstubAllGlobals())

const layouts = {
  lg: [{ id: 'desktop', x: 0, y: 0, w: 1, h: 1 }],
  sm: [{ id: 'compact', x: 0, y: 0, w: 1, h: 1 }]
}

it.each([[undefined, 'desktop'], [800, 'compact']] as const)(
  'renders width %s without a window using %s tiles', (width, expected) => {
    vi.stubGlobal('window', undefined)
    const markup = renderToString(
      <ResponsiveGridContainer layouts={layouts} width={width}>
        {item => item.id}
      </ResponsiveGridContainer>
    )
    expect(markup).toContain(`data-grid-id="${expected}"`)
  }
)
