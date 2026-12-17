import Vue from 'vue'
import { afterEach } from 'vitest'
import { clearBody } from './helpers/dom'
import { installFailOnVueWarn } from '../tests/helpers/fail-on-vue-warn'

/** Fixture tags (`motion-dialog`, `motion-drawer`, …) are plain custom elements. */
Vue.config.ignoredElements = [/^motion-/]

installFailOnVueWarn()

afterEach(() => {
  clearBody()
})
