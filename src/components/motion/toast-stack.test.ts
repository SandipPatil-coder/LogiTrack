import { describe, expect, it } from 'vitest'
import { enqueueToast, type ToastRecord } from './toast-stack'

describe('toast stack deduplication', () => {
  it('ignores identical active notifications', () => {
    const first = enqueueToast([], {
      variant: 'success',
      title: 'Shipment saved',
      description: 'SHP-2026-050 added.',
    })
    const duplicate = enqueueToast(first, {
      variant: 'success',
      title: 'Shipment saved',
      description: 'SHP-2026-050 added.',
    })
    expect(duplicate).toHaveLength(1)
  })

  it('caps the stack at maxItems by evicting the oldest record', () => {
    let stack: ToastRecord[] = []
    for (let i = 1; i <= 6; i += 1) {
      stack = enqueueToast(stack, { title: `Event ${i}` }, 4)
    }
    expect(stack).toHaveLength(4)
    expect(stack.map((t) => t.title)).toEqual(['Event 3', 'Event 4', 'Event 5', 'Event 6'])
  })
})
