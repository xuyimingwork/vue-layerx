import { describe, expect, it } from 'vitest'
import { LayerConfirmError } from '@/shared/layer-confirm-error'

describe('LayerConfirmError', () => {
  it('should use the default busy message when message is omitted', () => {
    const error = new LayerConfirmError({ code: 'busy' })

    expect(error.message).toBe(
      'confirm() rejected: layer is already open or confirming',
    )
  })

  it('should include close source in the default close message', () => {
    const error = new LayerConfirmError({
      code: 'close',
      result: { source: 'content', args: [], data: undefined },
    })

    expect(error.message).toBe('confirm() rejected: closed via content')
  })

  it('should fall back to the default message when message is empty', () => {
    const error = new LayerConfirmError({ code: 'busy', message: '' })

    expect(error.message).toBe(
      'confirm() rejected: layer is already open or confirming',
    )
  })

  it('should keep an explicit custom message', () => {
    const error = new LayerConfirmError({ code: 'busy', message: 'custom' })

    expect(error.message).toBe('custom')
  })
})
