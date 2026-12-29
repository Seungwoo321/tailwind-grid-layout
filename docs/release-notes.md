# Tailwind Grid Layout v2.0.0

You can now build draggable, resizable grids in React, Vue, Svelte and Angular, or use the layout engine directly in TypeScript.

## Choose a package

| Package | Framework requirements |
| --- | --- |
| `@tailwind-grid-layout/core` | None |
| `@tailwind-grid-layout/react` | React and React DOM 19.1.0 |
| `@tailwind-grid-layout/vue` | Vue ^3.4.0 |
| `@tailwind-grid-layout/svelte` | Svelte ^5.0.0 |
| `@tailwind-grid-layout/angular` | Angular core and common ^19.0.0 |

The UI adapters use Tailwind CSS ^4.1.8. Each adapter also exports the core utilities. Use `generateLayouts` for independent copies of a layout or `generateResponsiveLayouts` to fit tile widths and positions to each breakpoint. The responsive generator places tiles in input order and moves colliding tiles down. For intentional overlaps supply explicit layouts.

## Upgrade from React 1.x

The package name has changed. Install `pnpm add @tailwind-grid-layout/react@2.0.0 @tailwind-grid-layout/core@2.0.0` and update imports in your application.

```tsx
import { GridContainer, ResponsiveGridContainer, DroppableGridContainer } from '@tailwind-grid-layout/react'
```

Update any Tailwind source paths pointing at the old package, then run `pnpm remove tailwind-grid-layout`. Check that tiles retain their styles and that your layout callback receives the expected positions after a drag. ResponsiveGridContainer and DroppableGridContainer are React-specific.

For external drops set the size via `droppingItem`. Coordinates and size come from the grid preview. Validate each `onDrop` candidate before saving it, including duplicate IDs, collisions and any row limit. Horizontal compaction wraps to a free row when a tile cannot fit. Calling `findFreeSpace` with a tile wider than the grid raises a RangeError.
