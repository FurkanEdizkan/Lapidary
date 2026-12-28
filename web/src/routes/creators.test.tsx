import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider, createMemoryHistory, createRouter } from '@tanstack/react-router'
import { afterEach, expect, test, vi } from 'vitest'
import { routeTree } from '../routeTree.gen'
import { DEFAULT_LIBRARY_ID } from '../lib/api'
import { strings } from '../lib/strings'
import { LETTER_JUMP_AT } from '../lib/tags'
import type { Creator, CreatorCount } from '../lib/types'

/** C2: `/creators` and one creator's page, through the real route tree, for the reason `tags.test.tsx` gives. */
function renderAt(path: string) {
  const router = createRouter({ routeTree, history: createMemoryHistory({ initialEntries: [path] }) })
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  )
  return router
}

const FOTIS = '01a2bde5-4d9b-7231-8d3a-b6ecd36f9102'
const TWIN = '01a2bde5-4d9b-7231-8d3a-b6ecd36f9103'
const LOOT = '01a2bde5-4d9b-7231-8d3a-b6ecd36f9104'

const INDEX: CreatorCount[] = [
  { id: FOTIS, name: 'Fotis Mint', count: 41 },
  { id: LOOT, name: 'Loot Studios', count: 12 },
  { id: TWIN, name: 'FotisMint', count: 3 },
  // Nothing in this library: offered for a merge, not listed.
  { id: '01a2bde5-4d9b-7231-8d3a-b6ecd36f9105', name: 'Archvillain Games', count: 0 },
]

const PAGE: Creator = {
  id: FOTIS,
  name: 'Fotis Mint',
  aliases: ['fotis mint', 'fotis miniatures'],
  sites: ['MyMiniFactory', 'Printables'],
  parts: 58,
}

type Call = { url: string; method: string; body?: string }

/** The creators' routes answer; anything else hangs, so nothing asserts against a body it did not ask for. */
function stub(answers: {
  index?: CreatorCount[]
  creator?: (id: string) => Creator | null
  rename?: () => { status: number; body: unknown }
  merge?: () => { status: number }
}) {
  const calls: Call[] = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: { method?: string; body?: string }) => {
      const method = init?.method ?? 'GET'
      calls.push({ url, method, body: init?.body })
      if (url.endsWith('/creators') && answers.index) return { ok: true, status: 200, json: async () => answers.index }
      if (url.endsWith('/merge') && answers.merge) {
        const { status } = answers.merge()
        return { ok: status < 300, status, json: async () => null }
      }
      if (url.startsWith('/api/creators/') && method === 'PATCH' && answers.rename) {
        const { status, body } = answers.rename()
        return { ok: status < 300, status, json: async () => body }
      }
      if (url.startsWith('/api/creators/') && answers.creator) {
        const found = answers.creator(url.split('/').at(-1) ?? '')
        return found === null
          ? { ok: false, status: 404, json: async () => ({ reason: 'noSuchCreator' }) }
          : { ok: true, status: 200, json: async () => found }
      }
      return new Promise(() => {})
    }),
  )
  return calls
}

afterEach(() => vi.unstubAllGlobals())

test('the index lists the creators with a model here, most first, each a link to its page', async () => {
  document.head.innerHTML = '<title>Lapidary</title>'
  const calls = stub({ index: INDEX })
  renderAt('/creators')

  expect(await screen.findByRole('heading', { name: strings.creators.heading })).toBeTruthy()
  expect(document.title).toBe(strings.creators.title)
  expect(calls.map(({ url }) => url)).toEqual([`/api/libraries/${DEFAULT_LIBRARY_ID}/creators`])
  const rows = within(await screen.findByRole('list')).getAllByRole('link')
  expect(rows.map((row) => row.textContent)).toEqual([
    `Fotis Mint ${strings.creators.models(41)}`,
    `Loot Studios ${strings.creators.models(12)}`,
    `FotisMint ${strings.creators.models(3)}`,
  ])
  expect(rows[0]?.getAttribute('href')).toBe(`/creators/${FOTIS}`)
})

test('A to Z files the creators by letter, with a jump bar once the list is long', async () => {
  const many: CreatorCount[] = Array.from({ length: LETTER_JUMP_AT + 1 }, (_, n) => ({
    id: `01a2bde5-4d9b-7231-8d3a-${String(n).padStart(12, '0')}`,
    name: `${String.fromCharCode(65 + (n % 26))} Sculpts ${n}`,
    count: 1,
  }))
  stub({ index: many })
  renderAt('/creators?order=name')
  expect(await screen.findByRole('navigation', { name: strings.creators.jump })).toBeTruthy()
  expect(screen.getByRole('heading', { name: 'A' })).toBeTruthy()
})

test('a library where nobody is recorded says how a creator gets there', async () => {
  stub({ index: [{ id: LOOT, name: 'Loot Studios', count: 0 }] })
  renderAt('/creators')
  expect(await screen.findByText(strings.creators.none)).toBeTruthy()
})

test("a creator's page shows its other spellings, its sites, and the way to its models", async () => {
  document.head.innerHTML = '<title>Lapidary</title>'
  stub({ creator: () => PAGE })
  renderAt(`/creators/${FOTIS}`)

  expect(await screen.findByRole('heading', { name: 'Fotis Mint' })).toBeTruthy()
  expect(document.title).toBe(strings.creators.creatorTitle('Fotis Mint'))
  expect(screen.getByText(strings.creators.parts(58))).toBeTruthy()
  // Its own name is not one of its other spellings.
  expect(screen.queryByText('fotis mint')).toBeNull()
  expect(screen.getByText('fotis miniatures')).toBeTruthy()
  expect(screen.getByText('MyMiniFactory')).toBeTruthy()
  expect(screen.getByRole('link', { name: strings.creators.showParts }).getAttribute('href')).toBe(
    `/?creator=${FOTIS}`,
  )
})

test('a creator that is gone, or not yours, says so', async () => {
  stub({ creator: () => null })
  renderAt(`/creators/${TWIN}`)
  expect(await screen.findByText(strings.creators.gone)).toBeTruthy()
})

test('a rename is saved, and a name another creator has is refused with the way on', async () => {
  let name = 'Fotis Mint'
  let taken = false
  const calls = stub({
    creator: () => ({ ...PAGE, name }),
    rename: () => {
      if (taken) return { status: 409, body: { reason: 'creatorNameTaken', creator: TWIN } }
      name = 'Fotis Miniatures'
      return { status: 200, body: { ...PAGE, name } }
    },
  })
  renderAt(`/creators/${FOTIS}`)
  fireEvent.click(await screen.findByRole('button', { name: strings.creators.rename }))
  fireEvent.change(screen.getByLabelText(strings.creators.renameLabel), { target: { value: 'Fotis Miniatures' } })
  fireEvent.click(screen.getByRole('button', { name: strings.creators.save }))
  expect(await screen.findByRole('heading', { name: 'Fotis Miniatures' })).toBeTruthy()
  const patch = calls.find(({ method }) => method === 'PATCH')
  expect(patch?.url).toBe(`/api/creators/${FOTIS}`)
  expect(JSON.parse(patch?.body ?? '{}')).toEqual({ name: 'Fotis Miniatures' })

  taken = true
  fireEvent.click(screen.getByRole('button', { name: strings.creators.rename }))
  fireEvent.change(screen.getByLabelText(strings.creators.renameLabel), { target: { value: 'FotisMint' } })
  fireEvent.click(screen.getByRole('button', { name: strings.creators.save }))
  expect((await screen.findByRole('alert')).textContent).toBe(strings.creators.taken)
})

test('a merge offers every other creator of yours, and lands on the one it joined', async () => {
  const calls = stub({
    index: INDEX,
    creator: (id) => (id === FOTIS ? PAGE : { ...PAGE, id: TWIN, name: 'FotisMint', aliases: ['fotismint'] }),
    merge: () => ({ status: 204 }),
  })
  const router = renderAt(`/creators/${TWIN}`)
  fireEvent.click(await screen.findByRole('button', { name: strings.creators.merge }))
  const dialog = await screen.findByRole('dialog', { name: strings.creators.mergeTitle('FotisMint') })
  const choice = within(dialog).getByLabelText(strings.creators.mergeInto) as HTMLSelectElement
  await waitFor(() =>
    expect([...choice.options].map((option) => option.textContent)).toEqual([
      strings.creators.mergeChoose,
      'Archvillain Games',
      'Fotis Mint',
      'Loot Studios',
    ]),
  )
  // Nothing is chosen for the person: Merge waits for a choice.
  const confirm = within(dialog).getByRole('button', { name: strings.creators.mergeConfirm }) as HTMLButtonElement
  expect(choice.value).toBe('')
  expect(confirm.disabled).toBe(true)
  fireEvent.change(choice, { target: { value: FOTIS } })
  fireEvent.click(within(dialog).getByRole('button', { name: strings.creators.mergeConfirm }))
  await waitFor(() => expect(router.state.location.pathname).toBe(`/creators/${FOTIS}`))
  const merge = calls.find(({ url }) => url.endsWith('/merge'))
  expect(merge?.url).toBe(`/api/creators/${TWIN}/merge`)
  expect(JSON.parse(merge?.body ?? '{}')).toEqual({ into: FOTIS })
  expect(await screen.findByRole('heading', { name: 'Fotis Mint' })).toBeTruthy()
})
