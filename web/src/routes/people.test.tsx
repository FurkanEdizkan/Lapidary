import { fireEvent, render, screen, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider, createMemoryHistory, createRootRoute, createRouter } from '@tanstack/react-router'
import { afterEach, expect, test, vi } from 'vitest'
import { PeoplePage } from './people'
import * as session from '../lib/session'
import { strings } from '../lib/strings'
import type { Person } from '../lib/types'

const PEOPLE: Person[] = [
  { id: '0192a8f4-7c1e-7d40-9b3a-5e2f61c0d811', username: 'rig', displayName: null, isAdmin: true },
  { id: '0192a8f4-7c1e-7d40-9b3a-5e2f61c0d812', username: 'ayse.demir', displayName: 'Ayşe Demir', isAdmin: false },
]

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

function renderPage() {
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, status: 200, json: async () => PEOPLE })))
  const rootRoute = createRootRoute({ component: () => <PeoplePage /> })
  const router = createRouter({ routeTree: rootRoute, history: createMemoryHistory({ initialEntries: ['/'] }) })
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <RouterProvider router={router as never} />
    </QueryClientProvider>,
  )
}

/** A17's audit read a row as "rig rig admin you": every value now says what it is, and none is said twice. */
test('a person row labels its username and role, and never repeats the name as the username', async () => {
  renderPage()
  const list = await screen.findByRole('list')
  const [rig, ayse] = within(list).getAllByRole('listitem')
  expect(within(rig!).getAllByText('rig')).toHaveLength(1)
  within(rig!).getByText(strings.people.admin)
  expect(within(rig!).queryByText(strings.people.username)).toBeNull()
  within(ayse!).getByText(strings.people.username)
  within(ayse!).getByText('ayse.demir')
  within(ayse!).getByText(strings.people.member)
})

/** A43: cancelling a failed removal left its failure in the dialog for the next time it opened. */
test('a failed removal, cancelled, does not greet the next attempt', async () => {
  vi.spyOn(session, 'currentUser').mockReturnValue({ ...PEOPLE[0]!, username: 'rig', homeLibrary: null })
  renderPage()
  vi.stubGlobal(
    'fetch',
    vi.fn(async (_url: string, init?: RequestInit) =>
      init?.method === 'DELETE'
        ? { ok: false, status: 409, json: async () => ({ message: 'Ayşe Demir is signed in right now.' }) }
        : { ok: true, status: 200, json: async () => PEOPLE },
    ),
  )
  const ayse = within(await screen.findByRole('list')).getAllByRole('listitem')[1]!
  fireEvent.click(within(ayse).getByRole('button', { name: strings.people.remove }))
  fireEvent.click(screen.getByRole('button', { name: strings.removal.confirm }))
  expect(await screen.findByText('Ayşe Demir is signed in right now.')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: strings.folders.cancel }))
  fireEvent.click(within(ayse).getByRole('button', { name: strings.people.remove }))
  await screen.findByRole('button', { name: strings.removal.confirm })
  expect(screen.queryByText('Ayşe Demir is signed in right now.')).toBeNull()
})
