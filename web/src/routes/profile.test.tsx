import { fireEvent, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider, createMemoryHistory, createRootRoute, createRouter } from '@tanstack/react-router'
import { afterEach, expect, test, vi } from 'vitest'
import { ProfilePage } from './profile'
import { strings } from '../lib/strings'

afterEach(() => vi.unstubAllGlobals())

function renderPage() {
  const rootRoute = createRootRoute({ component: () => <ProfilePage /> })
  const router = createRouter({ routeTree: rootRoute, history: createMemoryHistory({ initialEntries: ['/'] }) })
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <RouterProvider router={router as never} />
    </QueryClientProvider>,
  )
}

/** A43: the name form was keyed on the saved name, so saving remounted it and its "Saved" never showed. */
test('saving a new name says Saved and keeps the name', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: { method?: string; body?: string }) => {
      if (url === '/api/profile' && init?.method === 'PUT') {
        return { ok: true, status: 200, json: async () => JSON.parse(init.body ?? '{}') }
      }
      if (url === '/api/profile') return { ok: true, status: 200, json: async () => ({ displayName: 'Deniz Aksoy' }) }
      return { ok: true, status: 200, json: async () => [] }
    }),
  )
  renderPage()
  const field = (await screen.findByDisplayValue('Deniz Aksoy')) as HTMLInputElement
  fireEvent.change(field, { target: { value: 'Deniz Aksoy-Kaya' } })
  fireEvent.click(screen.getByRole('button', { name: strings.profile.save }))
  await screen.findByText(strings.profile.saved)
  // Still there once the saved name has come back through the query.
  await new Promise((resolve) => setTimeout(resolve, 50))
  expect(screen.queryByText(strings.profile.saved)).not.toBeNull()
  expect((screen.getByDisplayValue('Deniz Aksoy-Kaya') as HTMLInputElement).value).toBe('Deniz Aksoy-Kaya')
})
