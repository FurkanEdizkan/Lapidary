import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, expect, test, vi } from 'vitest'
import { strings } from '../lib/strings'
import type { PartId } from '../lib/types'
import { ShareDialog } from './ShareDialog'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

function json(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })
}

const FLANGE = '01931b6e-0000-7000-8000-0000000b0001' as PartId
const GEAR = '01931b6e-0000-7000-8000-0000000b0002' as PartId
const MIRA = '01931b6e-0000-7000-8000-00000000b002'

test('several models get exactly the people ticked, one PUT each', async () => {
  const puts: [string, unknown][] = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: RequestInit) => {
      if (init?.method === 'PUT') {
        puts.push([url, JSON.parse(String(init.body))])
        return json(200, {})
      }
      return json(200, [{ id: MIRA, username: 'mira.okafor', displayName: 'Mira Okafor', isAdmin: false }])
    }),
  )
  const onClose = vi.fn()
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ShareDialog parts={[FLANGE, GEAR]} onClose={onClose} />
    </QueryClientProvider>,
  )
  expect(screen.getByText(strings.sharing.title(2))).toBeTruthy()
  fireEvent.click(await screen.findByLabelText('Mira Okafor', { exact: false }))
  fireEvent.click(screen.getByRole('button', { name: strings.sharing.save }))
  await waitFor(() => expect(onClose).toHaveBeenCalled())
  expect(puts).toEqual([
    [`/api/parts/${FLANGE}/shares`, { everyone: false, people: [MIRA] }],
    [`/api/parts/${GEAR}/shares`, { everyone: false, people: [MIRA] }],
  ])
})

function open(parts: PartId[]) {
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ShareDialog parts={parts} onClose={() => {}} />
    </QueryClientProvider>,
  )
}

test('one model cannot be saved before its current shares arrive, so they are never wiped', async () => {
  const puts: string[] = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: RequestInit) => {
      if (init?.method === 'PUT') puts.push(url)
      if (url.endsWith('/shares')) return new Promise<Response>(() => {})
      return json(200, [])
    }),
  )
  open([FLANGE])
  const share = screen.getByRole('button', { name: strings.sharing.save }) as HTMLButtonElement
  expect(share.disabled).toBe(true)
  expect(screen.queryByLabelText(strings.sharing.everyone)).toBeNull()
  fireEvent.click(share)
  expect(puts).toEqual([])
})

test('current shares that fail to load say so, and Save stays off', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => json(500, {})))
  open([FLANGE])
  expect(await screen.findByText(strings.sharing.currentFailed)).toBeTruthy()
  expect((screen.getByRole('button', { name: strings.sharing.save }) as HTMLButtonElement).disabled).toBe(true)
})

test('people that fail to load are not shown as "nobody else"', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => json(500, {})))
  open([FLANGE, GEAR])
  expect(await screen.findByText(strings.sharing.peopleFailed)).toBeTruthy()
  expect(screen.queryByText(strings.sharing.nobodyElse)).toBeNull()
})

test('a refusal without a sentence reaches the person as one of ours, not "sharing returned 502"', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.stubGlobal(
    'fetch',
    vi.fn(async (_url: string, init?: RequestInit) =>
      init?.method === 'PUT' ? new Response('Bad Gateway', { status: 502 }) : json(200, []),
    ),
  )
  open([FLANGE, GEAR])
  fireEvent.click(await screen.findByRole('button', { name: strings.sharing.save }))
  expect(await screen.findByText(strings.health.noAnswer)).toBeTruthy()
  expect(console.error).toHaveBeenCalledWith('sharing returned 502')
})
