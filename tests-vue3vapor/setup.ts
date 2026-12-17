import { afterEach } from 'vitest'
import { installFailOnVueWarn } from '../tests/helpers/fail-on-vue-warn'

installFailOnVueWarn()

afterEach(() => {
  document.body.innerHTML = ''
})
