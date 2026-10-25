import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { strings } from '../lib/strings'
import { FieldsMenuItem, proposeKey } from './Fields'

test('a key is proposed from a label, with Turkish and accented letters folded to plain ones', () => {
  expect(proposeKey('Stock count')).toBe('stock_count')
  expect(proposeKey('Tedarikçi / Şube')).toBe('tedarikci_sube')
  expect(proposeKey('Işık ölçüsü (mm)')).toBe('isik_olcusu_mm')
  expect(proposeKey('   ')).toBe('')
  expect(proposeKey('x'.repeat(60))).toHaveLength(40)
})

const LIBRARY = '01931b6e-0000-7000-8000-000000000001'
const SUPPLIER = { key: 'supplier', label: 'Supplier', kind: 'text', options: [], indexed: true }

/** The dialog over one offered text field, with each write answered by `write`. */
function openFields(write: () => { ok: boolean; status: number; json: () => Promise<unknown> }) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (_url: string, init?: { method?: string }) =>
      init?.method === undefined ? { ok: true, status: 200, json: async () => [SUPPLIER] } : write(),
    ),
  )
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const invalidate = vi.spyOn(client, 'invalidateQueries')
  render(
    <QueryClientProvider client={client}>
      <FieldsMenuItem library={LIBRARY} />
    </QueryClientProvider>,
  )
  fireEvent.click(screen.getByRole('button', { name: strings.fields.menu }))
  return invalidate
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

test('turning a field filter off reads the grid and its counts again', async () => {
  const invalidate = openFields(() => ({ ok: true, status: 204, json: async () => null }))
  // The field's own row, once listed: the new-field form below it has the same checkbox.
  await screen.findByText(SUPPLIER.key)
  fireEvent.click(screen.getAllByRole('checkbox', { name: strings.fields.offered })[0] as HTMLElement)
  await waitFor(() => expect(invalidate).toHaveBeenCalledWith({ queryKey: ['parts', LIBRARY] }))
  expect(invalidate).toHaveBeenCalledWith({ queryKey: ['facets', LIBRARY] })
})

test('a field write the server fails on says so rather than going quiet', async () => {
  openFields(() => ({ ok: false, status: 500, json: async () => ({}) }))
  // The field's own row, once listed: the new-field form below it has the same checkbox.
  await screen.findByText(SUPPLIER.key)
  fireEvent.click(screen.getAllByRole('checkbox', { name: strings.fields.offered })[0] as HTMLElement)
  expect(await screen.findByText(strings.fields.writeFailed)).toBeTruthy()
})
