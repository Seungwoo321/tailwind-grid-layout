# Responsive grids and external drops

Use the [Storybook baseline](../feature-map.md) and measure the grid container inside Canvas.

- **Components → ResponsiveGridContainer → Default** uses WidthProvider. At a measured grid width of 1250 px (1346 px viewport in the standalone story) expect four tiles across. Shrink the grid to 850 px (946 px viewport) and wait for one tile per row. Check tile 2 reads `(0, 2) 6x2`. Return to 1250 px and check it reads `(3, 0) 3x2`. Run `pnpm --filter @tailwind-grid-layout/react test ResponsiveGridContainer WidthProvider` for explicit width, observer and fallback cases.
- **Components → DroppableGridContainer → Default** starts with Widget 1 and Widget 2. Drag **Chart Widget** from **Available Widgets** into free grid space and release. Count three tiles inside the grid, then move the new tile and check it remains present exactly once. Reload and release outside the grid. Both original tiles should remain with no third tile. In **With Drop Preview**, drag across the grid and back out before releasing. Check that the preview clears and the initial count is unchanged. Run `pnpm --filter @tailwind-grid-layout/react test DroppableGridContainer` for drop and callback cases.

In **With Remove**, remove tile 1 and check that only 2 and 3 remain. The host receives drop candidates even for invalid previews. Validate IDs, occupancy and row bounds before accepting external items. Set `droppingItem` to the intended dimensions before dragging.

Inspect the grid separately from the palette. Reload to discard changes. These examples keep state in memory.
