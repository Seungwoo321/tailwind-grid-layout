# Move and resize tiles

Use the [local baseline](../feature-map.md). In **Components → GridContainer → Default**, drag tile 1 from its center onto tile 2 and release. Check the settled positions and five distinct IDs. Reload, then drag the southeast handle of tile 1 left one column. Its width should shrink by one column pitch and its top-left corner should stay fixed. Compare bounds after pointer release and after moving away. Repeat on a touch device with a single finger and report that result separately.

In **Drag Disabled**, repeat the center drag. In **Resize Disabled**, check for the missing active handle. In **With Static Items**, try moving tile 2. Compare bounds before and after each attempt. The protected tile must stay put.

From the root, exercise the corresponding host entry for each affected adapter. Require a nonempty suite and exit 0. Check the fixture's final event or callback assertions for the affected action. A placeholder alone cannot establish delivery.

| Entry | Command | Observe |
| --- | --- | --- |
| React GridContainer | `pnpm --filter @tailwind-grid-layout/react test GridContainer.test.tsx GridContainer.touch.test.tsx` | Mouse and touch handling in the rendered grid |
| Vue GridContainer | `pnpm --filter @tailwind-grid-layout/vue test GridContainer.test.ts` | Slot content and emitted layout after drag and resize |
| Svelte GridContainer | `pnpm --filter @tailwind-grid-layout/svelte test components.test.ts bindings.test.ts` | Snippet rendering, drag callbacks and resize placeholder |
| Angular GridContainerComponent | `pnpm --filter @tailwind-grid-layout/angular test components.test.ts bridges.test.ts` | Template content and drag and resize events |
| Core controllers | `pnpm --filter @tailwind-grid-layout/core test drag-controller resize-controller grid.test.ts` | Interaction transitions and collision handling |

Storybook renders React. Record real-device behavior and other frameworks' browser rendering as unverified unless exercised directly.

## Collision policy

In **Features → Collision**, open **Push Mode**, **Block Mode** and **Overlap Mode** separately. In each fresh story drag tile 1 onto the center of 2. In Push Mode the destination clears and both tiles remain visible. In Block Mode tile 2 stays put and tile 1 cannot settle over it. In Overlap Mode their rectangles intersect. Compare the two IDs and rectangles after transitions finish. Use `pnpm test:browser` for the [packed adapters](../feature-map.md#packed-browser-check) and check that Fixed keeps its original bounds during blocked actions.

## Showcase

Run `pnpm --filter tailwind-grid-layout-examples build` and `pnpm --filter tailwind-grid-layout-examples preview --host 127.0.0.1`. Open the printed local URL. Check the grid logo and favicon load, then locate Revenue in the five-tile demo. Drag it, resize it using a corner and check the new size label against the visible bounds. Reload to restore the initial 3×2 Revenue tile. Stop the preview with Ctrl-C.
