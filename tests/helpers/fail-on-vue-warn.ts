import { afterEach, beforeEach } from 'vitest'

let unexpectedCount = 0

function isVueWarnMessage(args: unknown[]): boolean {
  const first = args[0]
  return typeof first === 'string' && first.includes('[Vue warn]')
}

/**
 * Install in Vitest `setupFiles`: any `[Vue warn]` that reaches `console.warn`
 * fails the current test. Messages still go through the original `console.warn`.
 *
 * Expected warns: silence `console.warn` in the test itself
 * (`vi.spyOn(console, 'warn').mockImplementation(() => {})`), same as today.
 *
 * Counted in-band and asserted in `afterEach` so async Vue renders do not
 * surface as unhandled rejections.
 */
export function installFailOnVueWarn(): void {
  let originalWarn: typeof console.warn

  beforeEach(() => {
    unexpectedCount = 0
    originalWarn = console.warn.bind(console)
    console.warn = (...args: unknown[]) => {
      if (isVueWarnMessage(args)) unexpectedCount += 1
      return originalWarn(...(args as Parameters<typeof console.warn>))
    }
  })

  afterEach(() => {
    console.warn = originalWarn
    const count = unexpectedCount
    unexpectedCount = 0
    if (count > 0) {
      throw new Error(
        `Test failed due to ${count} unexpected [Vue warn](s) (printed above)`,
      )
    }
  })
}
