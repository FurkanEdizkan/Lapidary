import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider, createMemoryHistory, createRootRoute, createRouter } from '@tanstack/react-router'
import { beforeEach, expect, test, vi } from 'vitest'
import { SettingsPage } from './settings'
import * as session from '../lib/session'
import { strings } from '../lib/strings'
import type { InstallSettings, SiteSettings } from '../lib/types'

/**
 * The Settings page (F3): a key is shown by its last four characters, saved, removed, and checked
 * — the typed one before it is saved, the saved one when the field is empty.
 */

const SETTINGS: SiteSettings = {
  enabled: true,
  forcedOff: false,
  sites: [
    { site: 'printables', name: 'Printables', needsKey: false, hint: null, checkedOk: null, checkedAt: null },
    { site: 'thingiverse', name: 'Thingiverse', needsKey: true, hint: '9f2e', checkedOk: true, checkedAt: '2026-10-16T09:30:00Z' },
    { site: 'myminifactory', name: 'MyMiniFactory', needsKey: true, hint: null, checkedOk: null, checkedAt: null },
  ],
}

/** How a two-CPU, 3 GiB install run by uid 1000 answers (H4). */
const INSTALL: InstallSettings = {
  version: '0.1.0',
  uid: 1000,
  gid: 1000,
  cpus: { kind: 'limit', value: 2 },
  memory: { kind: 'limit', value: 3_221_225_472 },
  browseRoot: '/srv',
  cookieSecure: false,
  log: 'info',
  jobLeaseSecs: 60,
  jobPollSecs: 5,
}

beforeEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

function stub(settings: SiteSettings = SETTINGS, install: InstallSettings = INSTALL) {
  const calls: { url: string; method: string; body: unknown }[] = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: { method?: string; body?: string }) => {
      const method = init?.method ?? 'GET'
      calls.push({ url, method, body: init?.body === undefined ? undefined : JSON.parse(init.body) })
      if (url.endsWith('/check')) {
        return { ok: true, status: 200, json: async () => ({ ok: true, account: 'scantheworld', message: 'MyMiniFactory answers: the key works for scantheworld.' }) }
      }
      if (method !== 'GET') return { ok: true, status: 204, json: async () => null }
      if (url === '/api/settings/server') return { ok: true, status: 200, json: async () => ({ port: 32000, lockedBy: 'LAPIDARY_PORT' }) }
      if (url === '/api/settings/workers') return { ok: true, status: 200, json: async () => ({ workers: 2, lockedBy: null }) }
      if (url === '/api/settings/install') return { ok: true, status: 200, json: async () => install }
      return { ok: true, status: 200, json: async () => settings }
    }),
  )
  return calls
}

function renderPage() {
  const rootRoute = createRootRoute({ component: () => <SettingsPage /> })
  const router = createRouter({ routeTree: rootRoute, history: createMemoryHistory({ initialEntries: ['/'] }) })
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <RouterProvider router={router as never} />
    </QueryClientProvider>,
  )
}

const row = async (name: string) => (await screen.findByRole('heading', { name })).closest('li') as HTMLElement

test('each site says what is saved, by its last four characters, and Printables needs no key', async () => {
  stub()
  renderPage()
  expect((await row('Thingiverse')).textContent).toContain(strings.settings.saved('9f2e'))
  expect((await row('MyMiniFactory')).textContent).toContain(strings.settings.noneSaved)
  const printables = await row('Printables')
  expect(printables.textContent).toContain(strings.settings.noKeyNeeded)
  expect(within(printables).queryByLabelText(strings.settings.keyLabel('Printables'))).toBeNull()
})

test('a typed key is checked before it is saved, then saved, and a saved one can be removed', async () => {
  const calls = stub()
  renderPage()
  const mmf = await row('MyMiniFactory')
  fireEvent.change(within(mmf).getByLabelText(strings.settings.keyLabel('MyMiniFactory')), {
    target: { value: 'mmf-0193-token' },
  })
  fireEvent.click(within(mmf).getByRole('button', { name: strings.settings.check }))
  expect(await within(mmf).findByText('MyMiniFactory answers: the key works for scantheworld.')).toBeTruthy()
  expect(calls.find((c) => c.url.endsWith('/myminifactory/check'))?.body).toEqual({ key: 'mmf-0193-token' })
  expect(calls.some((c) => c.method === 'PUT'), 'checking does not save').toBe(false)

  fireEvent.click(within(mmf).getByRole('button', { name: strings.settings.save }))
  await waitFor(() =>
    expect(calls.find((c) => c.method === 'PUT')).toEqual({
      url: '/api/settings/sites/myminifactory',
      method: 'PUT',
      body: { key: 'mmf-0193-token' },
    }),
  )

  const tv = await row('Thingiverse')
  fireEvent.click(within(tv).getByRole('button', { name: strings.settings.checkSaved }))
  await waitFor(() => expect(calls.find((c) => c.url.endsWith('/thingiverse/check'))?.body).toEqual({}))
  fireEvent.click(within(tv).getByRole('button', { name: strings.settings.remove }))
  await waitFor(() =>
    expect(calls.some((c) => c.method === 'DELETE' && c.url === '/api/settings/sites/thingiverse')).toBe(true),
  )
})

test('switched off by deploy/.env, the page says so and nothing can be checked', async () => {
  stub({ ...SETTINGS, enabled: false, forcedOff: true })
  renderPage()
  expect(await screen.findByText(strings.settings.switchedOff)).toBeTruthy()
  const printables = await row('Printables')
  expect((within(printables).getByRole('button', { name: strings.settings.checkSite }) as HTMLButtonElement).disabled).toBe(true)
})

/** A17's audit: the locked port was drawn as an input. A value nobody can change here is a fact, not a field. */
test('a port fixed by deploy/.env reads as a fact, not as a field', async () => {
  stub()
  renderPage()
  const value = await screen.findByText('32000')
  expect(value.tagName).toBe('DD')
  expect(screen.queryByRole('spinbutton', { name: strings.settings.port })).toBeNull()
  screen.getByText(strings.settings.portLocked('LAPIDARY_PORT'))
})

/** A41: the wizard's import switch can be changed afterwards, by an admin, unless deploy/.env decides it. */
test('importing from model sites is switched off from Settings', async () => {
  const calls = stub()
  renderPage()
  const box = (await screen.findByRole('checkbox', { name: new RegExp(strings.settings.importLinks) })) as HTMLInputElement
  expect(box.checked).toBe(true)
  fireEvent.click(box)
  await waitFor(() =>
    expect(calls).toContainEqual({ url: '/api/settings/sites', method: 'PUT', body: { enabled: false } }),
  )
})

/** A41: how many imports run at once is saved from the Server section, which restarts Lapidary. */
test('imports at once is saved as a number', async () => {
  const calls = stub()
  renderPage()
  const field = await screen.findByRole('spinbutton', { name: strings.settings.workers })
  fireEvent.change(field, { target: { value: '3' } })
  fireEvent.click(within(field.closest('form') as HTMLElement).getByRole('button', { name: strings.settings.save }))
  await waitFor(() => expect(calls).toContainEqual({ url: '/api/settings/workers', method: 'PUT', body: { workers: 3 } }))
})

/** A43: a section whose own settings would not load used to vanish without a word. */
test('a section that cannot load keeps its heading and says so', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) =>
      url === '/api/settings/sites'
        ? { ok: true, status: 200, json: async () => SETTINGS }
        : { ok: false, status: 500, json: async () => null },
    ),
  )
  renderPage()
  for (const heading of [strings.settings.serverHeading, strings.settings.wallHeading, strings.settings.foldersHeading]) {
    const section = (await screen.findByRole('heading', { name: heading })).closest('section') as HTMLElement
    expect(await within(section).findByText(strings.settings.failed)).toBeTruthy()
  }
})

test('a key that is not removed, and an import switch that is not saved, say so', async () => {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: { method?: string }) => {
      if (init?.method === 'DELETE') return { ok: false, status: 500, json: async () => null }
      if (init?.method === 'PUT') return { ok: false, status: 409, json: async () => ({ message: 'Imports are switched off on this install.' }) }
      if (url === '/api/settings/import') return { ok: true, status: 200, json: async () => ({ fetchDetails: false }) }
      if (url === '/api/settings/install') return { ok: true, status: 200, json: async () => INSTALL }
      return { ok: true, status: 200, json: async () => SETTINGS }
    }),
  )
  renderPage()
  const tv = await row('Thingiverse')
  fireEvent.click(within(tv).getByRole('button', { name: strings.settings.remove }))
  expect(await within(tv).findByText(strings.settings.removeFailed)).toBeTruthy()
  const fetchDetails = await screen.findByRole('checkbox', { name: new RegExp(strings.settings.fetchDetails) })
  await waitFor(() => expect((fetchDetails as HTMLInputElement).disabled).toBe(false))
  fireEvent.click(fetchDetails)
  expect(await screen.findByText('Imports are switched off on this install.')).toBeTruthy()
})

/** `deploy/compose.yaml` and `deploy/.env.example`, from disk; see `contrast.test.ts` for why this way. */
async function deployFile(name: string): Promise<string> {
  const fs = (await import(/* @vite-ignore */ ['node', 'fs'].join(':'))) as {
    readFileSync: (path: string, encoding: 'utf8') => string
  }
  return fs.readFileSync(`../deploy/${name}`, 'utf8')
}

/** H4: what shapes the install, each fact beside the deploy/.env variable that sets it. */
test('an admin sees how this install is set up, each row with the variable that sets it', async () => {
  stub()
  renderPage()
  const list = (await screen.findByRole('heading', { name: strings.settings.installHeading })).parentElement as HTMLElement
  const rows = await within(list).findAllByRole('term')
  const shown = rows.map((term) => [
    term.textContent,
    term.nextElementSibling?.textContent,
    term.nextElementSibling?.nextElementSibling?.textContent,
  ])
  expect(shown).toEqual([
    [strings.settings.installVersion, '0.1.0', strings.settings.installBuild],
    [strings.settings.installRunsAs, strings.settings.installRunsAsValue(1000, 1000), 'LAPIDARY_UIDLAPIDARY_GID'],
    [strings.settings.installCpus, strings.settings.installCpuCount(2), 'LAPIDARY_CPUS'],
    [strings.settings.installMemory, strings.settings.installGiB(3_221_225_472), 'LAPIDARY_MEMORY'],
    [strings.settings.installBrowseRoot, '/srv', 'LAPIDARY_BROWSE_ROOT'],
    [strings.settings.installCookie, strings.settings.installCookiePlain, 'LAPIDARY_COOKIE_SECURE'],
    [strings.settings.installLog, 'info', 'LAPIDARY_LOG'],
    [strings.settings.installLease, strings.settings.installSeconds(60), 'LAPIDARY_JOB_LEASE_SECS'],
    [strings.settings.installPoll, strings.settings.installSeconds(5), 'LAPIDARY_JOB_POLL_SECS'],
  ])
  expect(strings.settings.installGiB(3_221_225_472)).toBe('3 GiB')

  // Every variable named here is one compose passes on and .env.example documents.
  const compose = await deployFile('compose.yaml')
  const example = await deployFile('.env.example')
  const named = Array.from(list.querySelectorAll('code'), (code) => code.textContent ?? '')
  expect(named).toHaveLength(9)
  for (const variable of named) {
    expect(compose, variable).toContain(`\${${variable}`)
    expect(example, variable).toMatch(new RegExp(`^#? ?${variable}=`, 'm'))
  }
})

test('a ceiling the container does not have, or cannot report, says which', async () => {
  stub(SETTINGS, { ...INSTALL, cpus: { kind: 'noLimit' }, memory: { kind: 'unknown' }, browseRoot: null, cookieSecure: true })
  renderPage()
  const list = (await screen.findByRole('heading', { name: strings.settings.installHeading })).parentElement as HTMLElement
  expect(await within(list).findByText(strings.settings.installNoLimit)).toBeTruthy()
  within(list).getByText(strings.settings.installUnknown)
  within(list).getByText(strings.settings.installBrowseNone)
  within(list).getByText(strings.settings.installCookieSecure)
})

test('a member is shown no install list, and it is not asked for', async () => {
  vi.spyOn(session, 'currentUser').mockReturnValue({
    id: '01931b6e-0000-7000-8000-00000000a002' as never,
    username: 'ayse',
    displayName: null,
    isAdmin: false,
    homeLibrary: null,
  })
  const calls = stub()
  renderPage()
  // The Server section has drawn: its port is fixed in deploy/.env in this stub.
  await screen.findByText(strings.settings.portLocked('LAPIDARY_PORT'))
  expect(screen.queryByRole('heading', { name: strings.settings.installHeading })).toBeNull()
  expect(calls.some((call) => call.url === '/api/settings/install')).toBe(false)
})
