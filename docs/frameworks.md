# Grid adapters in v2

Use the [version table and React migration guide](release-notes.md) to choose a package. The examples target the v2 release candidate. Before publication, build and pack with `pnpm check` and use the local archives in `.local/tmp/packages`. The [browser fixture](../scripts/browser-fixture/main.js) shows how the adapters receive the same starting layout.

For example, after publication install `pnpm add @tailwind-grid-layout/vue@2 @tailwind-grid-layout/core@2` in a Vue app with Tailwind CSS 4.1.8 or later in the 4.x series. Substitute the adapter for your framework. Installing core directly makes both sources available to Tailwind even with isolated dependencies. In a stylesheet under `src/` use

```css
@import "tailwindcss";
@source "../node_modules/@tailwind-grid-layout/core/dist";
@source "../node_modules/@tailwind-grid-layout/vue/dist";
```

Replace `vue/dist` with `react/dist`, `svelte/dist` or `angular/fesm2022` as needed. Resolve both paths relative to the stylesheet. Give the parent a measurable width. With Svelte 5 use a build that compiles Svelte components.

## Tile identity and events

Pass an array such as `const items = [{ id: 'Revenue', x: 0, y: 0, w: 2, h: 1 }]`. Coordinates and dimensions use grid units. Keep IDs stable and store the emitted layout in the host application's state. The snippets use `save` for that handler.

### React

```tsx
import { GridContainer } from '@tailwind-grid-layout/react'

<GridContainer items={items} onLayoutChange={save}>
  {item => <div>{item.id}</div>}
</GridContainer>
```

React also offers [ResponsiveGridContainer, WidthProvider and DroppableGridContainer](../README.md#responsivegridcontainer).

### Vue

```vue
<script setup>
import { GridContainer } from '@tailwind-grid-layout/vue'
defineProps(['items', 'save'])
</script>

<GridContainer :items="items" @layout-change="save" v-slot="{ item }">
  <div>{{ item.id }}</div>
</GridContainer>
```

### Svelte

```svelte
<script>
  import { GridContainer } from '@tailwind-grid-layout/svelte'
  let { items, save } = $props()
</script>

<GridContainer {items} onlayoutchange={save}>
  {#snippet children({ item })}
    <div>{item.id}</div>
  {/snippet}
</GridContainer>
```

### Angular

Add `GridContainerComponent` from `@tailwind-grid-layout/angular` to the host component's imports. Expose `items` and `save` on the host.

```html
<ng-template #tile let-item><div>{{ item.id }}</div></ng-template>
<tgl-grid-container [items]="items" [itemTemplate]="tile" (layoutChange)="save($event)" />
```

## Framework-independent use

Import `generateLayouts` or `generateResponsiveLayouts` from `@tailwind-grid-layout/core` for layout calculations without rendering a component. See [layout examples](features/layouts.md).
