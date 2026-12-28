import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, expect, test, vi } from 'vitest'
import { strings } from '../lib/strings'
import type { LibraryId } from '../lib/types'
import { ImportDialog } from './ImportDialog'

afterEach(() => vi.unstubAllGlobals())

const LIBRARY = '01931b6e-0000-7000-8000-000000000001' as LibraryId

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
}

test('a folder is opened, a file ticked and added with its page and picture, then the library is scanned', async () => {
  const calls: string[] = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: RequestInit) => {
      calls.push(`${init?.method ?? 'GET'} ${url}`)
      if (url.startsWith('/api/storage/browse?path=Printables')) {
        return json(200, {
          path: 'Printables',
          truncated: false,
          entries: [{ name: '3DBenchy.stl', path: 'Printables/3DBenchy.stl', isFolder: false, sizeBytes: 11_285_384 }],
        })
      }
      if (url.startsWith('/api/storage/browse')) {
        return json(200, {
          path: '',
          truncated: false,
          entries: [{ name: 'Printables', path: 'Printables', isFolder: true, sizeBytes: null }],
        })
      }
      if (url === '/api/settings/import') return json(200, { fetchDetails: true })
      if (url.endsWith('/sources') && init?.method === 'POST') {
        return json(201, { id: 'b7a1', path: 'Printables/3DBenchy.stl', isFolder: false, pageUrl: 'x', fetchDetails: true })
      }
      if (url.endsWith('/pictures')) return new Response(null, { status: 204 })
      return json(200, [])
    }),
  )
  const onScan = vi.fn()
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ImportDialog library={LIBRARY} onClose={() => {}} onScan={onScan} onUpload={() => {}} onUploadFolder={() => {}} onFromLink={() => {}} />
    </QueryClientProvider>,
  )
  fireEvent.click(await screen.findByRole('button', { name: strings.addModels.open('Printables') }))
  fireEvent.click(await screen.findByRole('checkbox', { name: strings.addModels.select('3DBenchy.stl') }))
  fireEvent.change(screen.getByLabelText(strings.addModels.pageLabel, { exact: false }), {
    target: { value: 'https://www.printables.com/model/3161-3d-benchy' },
  })
  const picture = new File([new Uint8Array([0x52, 0x49, 0x46, 0x46])], 'benchy.webp', { type: 'image/webp' })
  fireEvent.change(screen.getByLabelText(strings.addModels.picturesLabel, { exact: false }), {
    target: { files: [picture] },
  })
  fireEvent.click(screen.getByRole('button', { name: strings.addModels.add(1) }))
  await waitFor(() => expect(onScan).toHaveBeenCalledTimes(1))
  const writes = calls.filter((call) => !call.startsWith('GET'))
  expect(writes).toEqual([
    `POST /api/libraries/${LIBRARY}/sources`,
    `POST /api/libraries/${LIBRARY}/sources/b7a1/pictures`,
  ])
  expect(screen.getByRole('status').textContent).toBe(strings.addModels.added(1))
})

/** The dialog over the top of the models folder, with every write answered by `write`. */
function openImport(
  write: (url: string, init?: RequestInit) => Response | Promise<Response>,
  sources: () => Response = () => json(200, []),
  onScan: () => void = () => {},
) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: RequestInit) => {
      if (init?.method !== undefined) return write(url, init)
      if (url.startsWith('/api/storage/browse')) {
        return json(200, {
          path: '',
          truncated: false,
          entries: [
            { name: 'Gridfinity', path: 'Gridfinity', isFolder: true, sizeBytes: null },
            { name: 'Voron', path: 'Voron', isFolder: true, sizeBytes: null },
          ],
        })
      }
      if (url === '/api/settings/import') return json(200, { fetchDetails: false })
      if (url.endsWith('/sources')) return sources()
      return json(200, [])
    }),
  )
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const invalidate = vi.spyOn(client, 'invalidateQueries')
  render(
    <QueryClientProvider client={client}>
      <ImportDialog library={LIBRARY} onClose={() => {}} onScan={onScan} onUpload={() => {}} onUploadFolder={() => {}} onFromLink={() => {}} />
    </QueryClientProvider>,
  )
  return invalidate
}

/** C1: who made what is added goes with each path, trimmed, and is not sent when nobody said. */
test('who made these is sent with each path added, and only when given', async () => {
  const bodies: unknown[] = []
  openImport((url, init) => {
    if (url.endsWith('/sources')) bodies.push(JSON.parse(String(init?.body)))
    return json(201, { id: `s${bodies.length}`, path: 'x', isFolder: true, pageUrl: null, fetchDetails: false, creator: null })
  })
  fireEvent.click(await screen.findByRole('checkbox', { name: strings.addModels.select('Gridfinity') }))
  fireEvent.change(screen.getByLabelText(strings.creator.whoMadeThese, { exact: false }), { target: { value: ' Zack Freedman ' } })
  fireEvent.click(screen.getByRole('button', { name: strings.addModels.add(1) }))
  await waitFor(() => expect(bodies).toHaveLength(1))
  expect(bodies[0]).toMatchObject({ path: 'Gridfinity', creator: 'Zack Freedman' })

  fireEvent.click(await screen.findByRole('checkbox', { name: strings.addModels.select('Voron') }))
  expect((screen.getByLabelText(strings.creator.whoMadeThese, { exact: false }) as HTMLInputElement).value).toBe('')
  fireEvent.click(screen.getByRole('button', { name: strings.addModels.add(1) }))
  await waitFor(() => expect(bodies).toHaveLength(2))
  expect(bodies[1]).not.toHaveProperty('creator')
})

test('an add the server fails on without a sentence says so in words, and shows what was added before it', async () => {
  let adds = 0
  const invalidate = openImport(() => {
    adds += 1
    return adds === 1
      ? json(201, { id: 'c3d4', path: 'Gridfinity', isFolder: true, pageUrl: null, fetchDetails: false })
      : new Response('', { status: 500 })
  })
  fireEvent.click(await screen.findByRole('checkbox', { name: strings.addModels.select('Gridfinity') }))
  fireEvent.click(screen.getByRole('checkbox', { name: strings.addModels.select('Voron') }))
  fireEvent.click(screen.getByRole('button', { name: strings.addModels.add(2) }))

  expect(await screen.findByText(strings.addModels.partlyAdded(['Gridfinity'], strings.addModels.addFailed))).toBeTruthy()
  expect(screen.queryByText(/returned 500/)).toBeNull()
  expect(invalidate).toHaveBeenCalledWith({ queryKey: ['sources', LIBRARY] })
})

test('an add that fails part-way scans what it added, un-ticks it and says so', async () => {
  let adds = 0
  const onScan = vi.fn()
  openImport(
    () => {
      adds += 1
      return adds === 1
        ? json(201, { id: 'c3d4', path: 'Gridfinity', isFolder: true, pageUrl: null, fetchDetails: false })
        : json(409, { message: 'Voron is already in this library.' })
    },
    undefined,
    onScan,
  )
  fireEvent.click(await screen.findByRole('checkbox', { name: strings.addModels.select('Gridfinity') }))
  fireEvent.click(screen.getByRole('checkbox', { name: strings.addModels.select('Voron') }))
  fireEvent.click(screen.getByRole('button', { name: strings.addModels.add(2) }))

  const note = strings.addModels.partlyAdded(['Gridfinity'], 'Voron is already in this library.')
  expect(await screen.findByText(note)).toBeTruthy()
  expect(onScan).toHaveBeenCalledTimes(1)
  // Only what did not go in stays ticked, so the retry is the obvious button and it adds Voron alone.
  expect(screen.getByRole('checkbox', { name: strings.addModels.select('Gridfinity') })).toHaveProperty('checked', false)
  expect(screen.getByRole('checkbox', { name: strings.addModels.select('Voron') })).toHaveProperty('checked', true)
  expect(screen.getByRole('button', { name: strings.addModels.add(1) })).toBeTruthy()
})

test('an add that fails on its first path starts no scan', async () => {
  const onScan = vi.fn()
  openImport(() => json(409, { message: 'Voron is already in this library.' }), undefined, onScan)
  fireEvent.click(await screen.findByRole('checkbox', { name: strings.addModels.select('Voron') }))
  fireEvent.click(screen.getByRole('button', { name: strings.addModels.add(1) }))
  await screen.findByText('Voron is already in this library.')
  expect(onScan).not.toHaveBeenCalled()
})

test('an add the server refuses shows the server’s own sentence', async () => {
  const refusal = 'Voron is already in this library.'
  openImport(() => json(409, { message: refusal }))
  fireEvent.click(await screen.findByRole('checkbox', { name: strings.addModels.select('Voron') }))
  fireEvent.click(screen.getByRole('button', { name: strings.addModels.add(1) }))
  expect(await screen.findByText(refusal)).toBeTruthy()
})

test('what the library holds failing to load is not the same as it holding nothing', async () => {
  openImport(() => json(200, {}), () => new Response('', { status: 500 }))
  expect(await screen.findByText(strings.addModels.sourcesFailed)).toBeTruthy()
  expect(screen.queryByText(strings.addModels.nothingAdded)).toBeNull()
})

test('removing a source reads the grid, its counts, the tree and the totals again', async () => {
  const invalidate = openImport(
    () => new Response(null, { status: 204 }),
    () => json(200, [{ id: 'c3d4', path: 'Gridfinity', isFolder: true, pageUrl: null, fetchDetails: false }]),
  )
  fireEvent.click(await screen.findByRole('button', { name: strings.addModels.remove }))
  await waitFor(() => expect(invalidate).toHaveBeenCalledWith({ queryKey: ['facets', LIBRARY] }))
  for (const key of ['parts', 'folders', 'storage']) {
    expect(invalidate).toHaveBeenCalledWith({ queryKey: [key, LIBRARY] })
  }
})
