import { afterEach } from 'vitest'
import { clearBody } from './helpers/dom'
import { installFailOnVueWarn } from '../tests/helpers/fail-on-vue-warn'

installFailOnVueWarn()

afterEach(() => {
  clearBody()
})
