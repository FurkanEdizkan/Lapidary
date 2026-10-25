import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { strings } from '../lib/strings'
import { SearchBox } from './Search'

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

test('a query is sent after the pause even while the page re-renders every 100 ms', () => {
  // A scan's progress renders the grid every second, and each render hands down a new `onSearch`. The wait
  // used to restart on every one of them and never end.
  vi.useFakeTimers()
  const sent: string[] = []
  const box = (n: number) => (
    <SearchBox q="" categoryName={null} filtered={false} onSearch={(query) => sent.push(`${query}:${n}`)} onWiden={() => {}} />
  )
  const { rerender } = render(box(0))
  fireEvent.change(screen.getByRole('searchbox', { name: strings.search.label }), { target: { value: 'M8 hex nut' } })
  for (let n = 1; n <= 5; n += 1) {
    act(() => vi.advanceTimersByTime(100))
    rerender(box(n))
  }
  // Once, 250 ms after the typing, through the latest render's callback.
  expect(sent).toEqual(['M8 hex nut:2'])
})
