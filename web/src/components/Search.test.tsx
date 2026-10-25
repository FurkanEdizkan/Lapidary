import {
  Outlet,
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from '@tanstack/react-router'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { strings } from '../lib/strings'
import { JumpSearch, SearchBox } from './Search'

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

test('the header search opens the results in the library the page is of', async () => {
  const LIBRARY = '01a07c40-0000-7000-8000-000000000002'
  const rootRoute = createRootRoute({
    component: () => (
      <>
        <JumpSearch />
        <Outlet />
      </>
    ),
  })
  const routes = ['/', '/dashboard'].map((path) =>
    createRoute({ getParentRoute: () => rootRoute, path, component: () => null }),
  )
  const router = createRouter({
    routeTree: rootRoute.addChildren(routes),
    history: createMemoryHistory({ initialEntries: [`/dashboard?library=${LIBRARY}`] }),
  })
  render(<RouterProvider router={router as never} />)

  const field = await screen.findByRole('searchbox', { name: strings.search.label })
  fireEvent.change(field, { target: { value: 'flange' } })
  fireEvent.submit(field.closest('form') as HTMLFormElement)

  await vi.waitFor(() => expect(router.state.location.pathname).toBe('/'))
  expect(router.state.location.search).toEqual({ library: LIBRARY, q: 'flange' })
})
