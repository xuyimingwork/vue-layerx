export type AnyFn = (...args: unknown[]) => unknown

/** Call `fn` (if any), then always run `after` in `finally`. */
export function withFinally(fn: AnyFn | undefined, after: AnyFn): AnyFn {
  return (...args: unknown[]) => {
    try {
      fn?.(...args)
    } finally {
      after(...args)
    }
  }
}
