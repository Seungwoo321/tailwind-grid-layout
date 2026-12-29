import { afterAll } from "vitest"
import '@analogjs/vite-plugin-angular/setup-vitest'
import { getTestBed } from '@angular/core/testing'
import {
  BrowserDynamicTestingModule,
  platformBrowserDynamicTesting
} from '@angular/platform-browser-dynamic/testing'

const testBed = getTestBed()
if (!testBed.platform) {
  testBed.initTestEnvironment(BrowserDynamicTestingModule, platformBrowserDynamicTesting())
}

afterAll(() => {
  const platform = testBed.platform
  testBed.resetTestEnvironment()
  platform.destroy()
})
