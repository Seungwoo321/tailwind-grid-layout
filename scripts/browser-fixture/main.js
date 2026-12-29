import 'zone.js'
import '@angular/compiler'
import { Component } from '@angular/core'
import { bootstrapApplication } from '@angular/platform-browser'
import { GridContainerComponent } from '@tailwind-grid-layout/angular'
import { createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { GridContainer as ReactGrid } from '@tailwind-grid-layout/react'
import { createApp, h } from 'vue'
import { GridContainer as VueGrid } from '@tailwind-grid-layout/vue'
import { mount } from 'svelte'
import App from './App.svelte'

const grid = () => ({
  items: [
    { id: 'Revenue', x: 0, y: 0, w: 2, h: 1 },
    { id: 'Fixed', x: 4, y: 1, w: 2, h: 2, static: true }
  ],
  cols: 6,
  rowHeight: 48,
  maxRows: 3,
  preventCollision: true,
  compactType: null
})

const host = name => document.getElementById(name)
const record = name => layout => {
  const data = host(name).dataset
  data.layout = JSON.stringify(layout)
  data.revision = String(Number(data.revision ?? 0) + 1)
}

createRoot(host('react')).render(
  createElement(ReactGrid, { ...grid(), onLayoutChange: record('react') },
    item => createElement('div', { className: 'tile' }, item.id))
)

const vueGrid = grid()
createApp({
  render: () => h(VueGrid, { ...vueGrid, onLayoutChange: record('vue') }, {
    default: ({ item }) => h('div', { class: 'tile' }, item.id)
  })
}).mount(host('vue'))

mount(App, { target: host('svelte'), props: { grid: grid(), record: record('svelte') } })

class AngularGrid {
  grid = grid()
  record = record('angular')
}

Component({
  selector: 'angular-grid',
  standalone: true,
  imports: [GridContainerComponent],
  template: `
    <ng-template #tile let-item><div class="tile">{{ item.id }}</div></ng-template>
    <tgl-grid-container [items]="grid.items" [cols]="grid.cols" [rowHeight]="grid.rowHeight"
      [maxRows]="grid.maxRows" [preventCollision]="grid.preventCollision" [compactType]="grid.compactType" [itemTemplate]="tile" (layoutChange)="record($event)" />
  `
})(AngularGrid)

bootstrapApplication(AngularGrid)
