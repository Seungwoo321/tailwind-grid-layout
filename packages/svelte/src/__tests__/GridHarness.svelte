<script lang="ts">
  import GridContainer from '../components/GridContainer.svelte'

  let gridProps = $props()
</script>

<GridContainer {...gridProps}>
  {#snippet children({ item })}
    <div class="cell" data-cell={item.id}>{item.id}</div>
  {/snippet}
</GridContainer>
