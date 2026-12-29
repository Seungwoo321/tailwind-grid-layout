export function tileElement(container: HTMLElement | null, id: string | null) {
  return Array.from(container?.querySelectorAll<HTMLElement>('[data-grid-id]') ?? [])
    .find(element => element.dataset.gridId === id)
}
