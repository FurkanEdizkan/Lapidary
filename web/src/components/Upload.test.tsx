import { createRef } from 'react'
import { cleanup, fireEvent, render, waitFor } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { DropOverlay } from './Upload'

afterEach(cleanup)

test('a drop the browser will not let the page read says so rather than going quiet', async () => {
  const onFiles = vi.fn()
  const onUnreadable = vi.fn()
  render(<DropOverlay onFiles={onFiles} onUnreadable={onUnreadable} picker={createRef()} />)
  const unreadable = {
    webkitGetAsEntry: () => {
      throw new DOMException('The folder could not be read.', 'NotReadableError')
    },
  }
  fireEvent.drop(window, { dataTransfer: { types: ['Files'], items: [unreadable] } })

  await waitFor(() => expect(onUnreadable).toHaveBeenCalledTimes(1))
  expect(onFiles).not.toHaveBeenCalled()
})
