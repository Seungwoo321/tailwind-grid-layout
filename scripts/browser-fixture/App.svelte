<script>
  import { GridContainer } from '@tailwind-grid-layout/svelte'
  let { grid, record } = $props()
</script>

<GridContainer {...grid} onlayoutchange={record}>
  {#snippet children({ item })}
    <div class="tile">{item.id}</div>
  {/snippet}
</GridContainer>
