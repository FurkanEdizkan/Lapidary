import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider, createMemoryHistory, createRootRoute, createRouter } from '@tanstack/react-router'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { DashboardPage } from './dashboard'
import {
  DASHBOARD_KEY,
  DASHBOARD_VERSION,
  defaultLayout,
  type DrawnWidget,
  type StoredLayout,
  type StoredWidget,
} from '../lib/dashboard'
import { strings } from '../lib/strings'
import { openMenu } from '../test-menu'
import type { KeyResult, LibraryId, PartCard, PartId, WidgetResult } from '../lib/types'

/**
 * The dashboard, whole.
 *
 * **The one assertion this file exists for is the fetch count.** `phase-6.md`'s first Phase 6 exit
 * is twelve widgets settling in one round trip, and `FEATURES.md` §8 calls the alternative — a
 * query per widget, each on a timer — a self-inflicted DoS. A render test cannot see a timer that
 * has not fired, so the count is taken directly: twelve widgets on the page, one `fetch`, and it
 * goes to `/api/dashboard/resolve`. `components/dashboard/no-polling.test.ts` guards the source
 * beside it, because the two failures look nothing alike.
 *
 * The rest is what the page does when one key comes back badly, and what moving a widget costs —
 * which is nothing, because the arrangement lives in this browser and never in a request.
 */

const LIBRARY = '01931b6e-0000-7000-8000-000000000001' as LibraryId
const OTHER = '01931b6e-0000-7000-8000-000000000002' as LibraryId
const NAME = 'Fixtures'
const OTHER_NAME = 'Spares'

/** An `EventSource` that opens nothing, so a test drives the stream itself. */
class FakeSource {
  static made: FakeSource[] = []
  readonly listeners = new Map<string, ((event: unknown) => void)[]>()
  constructor(readonly url: string) {
    FakeSource.made.push(this)
  }
  addEventListener(type: string, listener: (event: unknown) => void): void {
    this.listeners.set(type, [...(this.listeners.get(type) ?? []), listener])
  }
  close(): void {}
  send(data: string): void {
    for (const listener of this.listeners.get('message') ?? []) listener({ data })
  }
}

function widget(key: string, config: DrawnWidget, at: { x: number; y: number; w: number; h: number }, group = 'g1'): StoredWidget {
  return {
    key,
    widget: config,
    group,
    // The name stored beside the widget, as the Add form would have taken it. Two libraries get
    // two names on purpose: that is the whole reason it is stored, since no widget's value names
    // its library and two storage panels would otherwise be the same panel twice.
    libraryName:
      config.kind === 'instanceStorage' ? null : config.library === LIBRARY ? NAME : OTHER_NAME,
    ...at,
  }
}

function card(suffix: string, name: string, path: string): PartCard {
  return {
    id: `01931b6e-0000-7000-8000-0000000a${suffix}` as PartId,
    library: LIBRARY,
    revision: `01931b6e-0000-7000-8000-0000000b${suffix}` as PartCard['revision'],
    name,
    partNumber: name.slice(name.lastIndexOf(' ') + 1),
    sourcePath: path,
    sourceFormat: 'stl',
    image: null,
    imageCount: 0,
    triangleCount: 48112,
    approximate: true,
    sourceHash: null,
    sourceBytes: 204800,
    storedBytes: 91204,
    compressed: true,
    directory: null,
    storagePath: null,
    fileRoot: 'store',
    createdAt: '2026-09-26T09:05:00Z',
    updatedAt: '2026-09-26T09:05:00Z',
    }
}

const BRACKET = card('0001', 'Bracket, LP-1042-03', 'mounting/LP-1042-03.stl')
const HOUSING = card('0002', 'Housing, LP-2201-07', 'housings/LP-2201-07.step')

/**
 * Twelve widgets, as the phase exit measures them: every kind the web draws, and six of them twice.
 *
 * Six kinds since R1, not seven: the duplicates widget is gone with the duplicates queue, so
 * `w12` is the second library's saved filter. Its name is the one figure on this board that only
 * exists once the resolve has answered and appears exactly once, which is what the awaits below
 * wait on — a heading from the stored layout is on the page before the request lands.
 */
const TWELVE: StoredWidget[] = [
  widget('w1', { kind: 'storage', library: LIBRARY }, { x: 0, y: 0, w: 4, h: 2 }),
  widget('w2', { kind: 'storage', library: OTHER }, { x: 4, y: 0, w: 4, h: 2 }),
  widget('w3', { kind: 'instanceStorage' }, { x: 0, y: 2, w: 8, h: 2 }),
  widget('w4', { kind: 'recent', library: LIBRARY, limit: 6 }, { x: 0, y: 4, w: 4, h: 4 }),
  widget('w5', { kind: 'recent', library: OTHER, limit: 6 }, { x: 4, y: 4, w: 4, h: 4 }),
  widget('w6', { kind: 'savedFilter', library: LIBRARY, filter: 'f1', limit: 6 }, { x: 8, y: 4, w: 4, h: 4 }),
  widget('w7', { kind: 'facet', library: LIBRARY, facet: 'format', limit: 6 }, { x: 0, y: 8, w: 3, h: 4 }),
  widget('w8', { kind: 'facet', library: LIBRARY, facet: 'material', limit: 6 }, { x: 3, y: 8, w: 3, h: 4 }),
  widget('w9', { kind: 'facet', library: LIBRARY, facet: 'tag', limit: 6 }, { x: 6, y: 8, w: 3, h: 4 }),
  widget('w10', { kind: 'queue', library: LIBRARY }, { x: 9, y: 8, w: 3, h: 2 }),
  widget('w11', { kind: 'queue', library: OTHER }, { x: 0, y: 12, w: 4, h: 2 }),
  widget('w12', { kind: 'savedFilter', library: OTHER, filter: 'f2', limit: 6 }, { x: 4, y: 12, w: 4, h: 2 }),
]

/** The `ok` value each kind answers with, so every one of the twelve has something to draw. */
function valueFor(config: DrawnWidget): WidgetResult {
  switch (config.kind) {
    case 'storage':
      return {
        status: 'ok',
        value: {
          kind: 'storage',
          value: { sourceBytes: 4_194_304, derivativeBytes: 314_572, derivativeRatio: 0.075 },
        },
      }
    case 'instanceStorage':
      return {
        status: 'ok',
        value: {
          kind: 'instanceStorage',
          value: {
            sourceBytes: 8_388_608,
            derivativeBytes: 629_145,
            quarantinedBytes: 0,
            hostIngestRoot: null,
            hostInboxRoot: null,
            renderCacheBytes: 0,
            onDiskBytes: null,
            hostStorageRoot: null,
          },
        },
      }
    case 'recent':
      return { status: 'ok', value: { kind: 'recent', value: [BRACKET, HOUSING] } }
    case 'savedFilter':
      // Named per library, so the second one is a figure that appears once on the board.
      return {
        status: 'ok',
        value: {
          kind: 'savedFilter',
          value: { name: config.library === LIBRARY ? FILTER_NAME : OTHER_FILTER_NAME, parts: [BRACKET] },
        },
      }
    case 'facet':
      return {
        status: 'ok',
        value: { kind: 'facet', value: [{ value: 'stl', count: 112 }, { value: 'step', count: 44 }] },
      }
    case 'queue':
      return { status: 'ok', value: { kind: 'queue', value: { pending: 3, running: 1, failed: 0 } } }
    case 'random':
      return { status: 'ok', value: { kind: 'random', value: [HOUSING] } }
    case 'categories':
      return {
        status: 'ok',
        value: {
          kind: 'categories',
          value: [{ id: '01931b6e-0000-7000-8000-0000000c0001' as never, name: 'Mounting brackets', parts: 96 }],
        },
      }
  }
}

/** The saved filters' names, as the server answers them: one per library, both on the board. */
const FILTER_NAME = 'Brackets over 40 mm'
const OTHER_FILTER_NAME = 'Housings in steel'

/**
 * A figure on the board that exists only once the resolve has answered, and exists once.
 *
 * Every panel's heading is drawn from the stored layout before the request lands, so waiting on
 * one proves nothing; a saved filter's heading is the exception, because it is the name the server
 * just sent (`FilteredParts.name`). Two filters in two libraries make it unambiguous.
 */
const settled = () =>
  screen.findByRole('heading', { name: strings.dashboard.inLibrary(OTHER_FILTER_NAME, OTHER_NAME) })

type Call = { url: string; method: string; body: { widgets?: { key: string }[] } | undefined }

/**
 * What the account keeps (H5): `GET /api/dashboard/layout` answers it and a `PUT` replaces it, so `stored()` reads
 * what the page last sent. Each test starts with an account whose board is empty; `null` is one never arranged.
 */
let kept: unknown = null
/** What a `PUT` answers, and what a `GET` does. */
let keeps = 204
let reads = 200
/** The layout requests, apart from `calls`: every count in this file is of the requests the board itself makes. */
let layoutCalls: Call[] = []

/**
 * `fetch`, counted. Every request the page makes lands here, and most tests assert how many there
 * were — which is the whole point of the design.
 */
function stub(widgets: readonly StoredWidget[], override: Record<string, WidgetResult> = {}) {
  const calls: Call[] = []
  // The override is the *first* answer only, so a retry of a timed-out key can be seen to replace
  // it. A server that answered `timedOut` for ever would make the retry untestable.
  let answered = 0
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: RequestInit) => {
      const body = init?.body === undefined ? undefined : JSON.parse(String(init.body))
      if (url.includes('/api/dashboard/layout')) {
        layoutCalls.push({ url, method: init?.method ?? 'GET', body })
        if (init?.method !== 'PUT') {
          if (reads >= 400) return { ok: false, status: reads, json: async () => ({ message: 'refused' }) }
          return { ok: true, status: 200, json: async () => ({ layout: kept }) }
        }
        if (keeps >= 400) return { ok: false, status: keeps, json: async () => ({ message: 'refused' }) }
        kept = body
        return { ok: true, status: 204, json: async () => null }
      }
      calls.push({ url, method: init?.method ?? 'GET', body })
      if (url.includes('/api/dashboard/resolve')) {
        const asked: { key: string }[] = body?.widgets ?? []
        const first = answered === 0
        answered += 1
        const results: KeyResult[] = asked.map((request) => {
          const stored = widgets.find((entry) => entry.key === request.key)
          const fallback: WidgetResult = stored === undefined ? { status: 'timedOut' } : valueFor(stored.widget)
          return { key: request.key, result: (first ? override[request.key] : undefined) ?? fallback }
        })
        return { ok: true, status: 200, json: async () => ({ results }) }
      }
      if (url.includes('/api/libraries')) {
        return {
          ok: true,
          status: 200,
          json: async () => [
            { id: LIBRARY, name: NAME, partCount: 156 },
            { id: OTHER, name: OTHER_NAME, partCount: 12 },
          ],
        }
      }
      return { ok: true, status: 200, json: async () => [] }
    }),
  )
  return calls
}

function seed(
  widgets: readonly StoredWidget[],
  groups: { id: string; name: string }[] = [{ id: 'g1', name: strings.dashboard.defaultGroup }],
) {
  const layout: StoredLayout = { version: DASHBOARD_VERSION, groups, widgets: [...widgets] }
  kept = layout
}

function renderPage(
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } }),
  library: LibraryId = LIBRARY,
) {
  const rootRoute = createRootRoute({ component: () => <DashboardPage library={library} /> })
  const router = createRouter({
    routeTree: rootRoute,
    history: createMemoryHistory({ initialEntries: ['/'] }),
  })
  return render(
    <QueryClientProvider client={client}>
      <RouterProvider router={router as never} />
    </QueryClientProvider>,
  )
}

function resolves(calls: readonly Call[]): Call[] {
  return calls.filter((call) => call.url.includes('/api/dashboard/resolve'))
}

/** The live region, by the name it carries so this is never an ambiguous query. */
function announced(): string {
  return screen.getByRole('status', { name: strings.dashboard.positions }).textContent ?? ''
}

function stored(): StoredLayout {
  return kept as StoredLayout
}

beforeEach(() => {
  window.localStorage.clear()
  kept = { version: DASHBOARD_VERSION, groups: [{ id: 'g1', name: strings.dashboard.defaultGroup }], widgets: [] }
  keeps = 204
  reads = 200
  layoutCalls = []
  FakeSource.made = []
  vi.stubGlobal('EventSource', FakeSource)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

test('the page is titled and says what it is and whose arrangement it is', async () => {
  stub([])
  renderPage()
  await screen.findByRole('heading', { name: strings.dashboard.title, level: 2 })
  expect(document.title).toBe(strings.titles.dashboard)
  screen.getByText(strings.dashboard.lead)
  await screen.findByText(strings.dashboard.perAccount)
})

/** 0 keys is a 422, so an emptied dashboard must not ask — and it has something to say instead. */
test('a dashboard somebody emptied asks for nothing but its layout', async () => {
  const calls = stub([])
  renderPage()
  await screen.findByText(strings.dashboard.empty)
  screen.getByText(strings.dashboard.emptyLead)
  expect(calls).toEqual([])
  expect(layoutCalls.map((call) => call.method)).toEqual(['GET'])
})

/**
 * The phase exit, as far as a test can take it: twelve widgets, **one** `fetch`, and every panel
 * drawn from that one answer. The lead measures the round trip against a stack; this measures that
 * there is one of it.
 */
test('twelve widgets settle in exactly one request', async () => {
  seed(TWELVE)
  const calls = stub(TWELVE)
  renderPage()
  // Waited on a figure from the answer, not on a heading: the twelve panels are drawn from the
  // stored layout before the resolve lands, so a heading is on the page while every body still
  // says it is loading.
  await settled()

  expect(calls).toHaveLength(1)
  expect(calls[0]?.url).toBe('/api/dashboard/resolve')
  expect(calls[0]?.method).toBe('POST')
  expect(calls[0]?.body?.widgets?.map((request) => request.key)).toEqual(TWELVE.map((entry) => entry.key))

  // Twelve panels, each named, and every kind's value on the page.
  expect(screen.getAllByRole('article')).toHaveLength(12)
  expect(screen.getAllByText(strings.dashboard.queueLine(3, 1, 0))).toHaveLength(2)
  expect(screen.getAllByRole('link', { name: BRACKET.name }).length).toBeGreaterThan(0)
  // A saved filter is titled by the name the server just sent, not by the kind's label.
  screen.getByRole('heading', { name: strings.dashboard.inLibrary(FILTER_NAME, NAME) })
  // Two libraries, two storage panels, told apart by the name stored beside each widget.
  screen.getByRole('heading', { name: strings.dashboard.inLibrary(strings.dashboard.storageLabel, NAME) })
  screen.getByRole('heading', { name: strings.dashboard.inLibrary(strings.dashboard.storageLabel, OTHER_NAME) })
  // And the three facet widgets name their facet, not their kind: all three are one library's, so
  // the kind's label would put "Value counts — Fixtures" on the board three times.
  screen.getByRole('heading', { name: strings.dashboard.inLibrary(strings.dashboard.facetFormatLabel, NAME) })
  screen.getByRole('heading', { name: strings.dashboard.inLibrary(strings.dashboard.facetMaterialLabel, NAME) })
  screen.getByRole('heading', { name: strings.dashboard.inLibrary(strings.dashboard.facetTagLabel, NAME) })
})

test('every list on the page carries a role', async () => {
  seed(TWELVE)
  stub(TWELVE)
  renderPage()
  await settled()
  for (const list of Array.from(document.querySelectorAll('article ul, article ol'))) {
    expect(list.getAttribute('role')).toBe('list')
  }
})

/**
 * The resolve always answers 200 once the body is valid, so a key that ran out of time says so in
 * its own panel **while the other eleven render**. That is the whole reason the route answers per
 * key instead of failing, and it is what a per-widget endpoint would have bought at the cost of
 * twelve requests.
 */
test('a key that ran out of time offers its own retry while the rest render', async () => {
  seed(TWELVE)
  const calls = stub(TWELVE, { w10: { status: 'timedOut' } })
  renderPage()
  await screen.findByText(strings.dashboard.timedOut)
  // The other eleven are fine.
  expect(screen.getAllByRole('article')).toHaveLength(12)

  const title = strings.dashboard.inLibrary(strings.dashboard.queueLabel, NAME)
  const retry = screen.getByRole('button', { name: strings.dashboard.retryLabel(title) })
  // WCAG 2.5.3: the name a screen reader hears begins with the words on the button.
  expect(retry.textContent).toBe(strings.dashboard.retry)
  expect(retry.getAttribute('aria-label')?.startsWith(strings.dashboard.retry)).toBe(true)

  fireEvent.click(retry)
  await waitFor(() => expect(resolves(calls)).toHaveLength(2))
  // One key, not twelve: the retry asks about the widget that failed and nothing else.
  expect(resolves(calls)[1]?.body?.widgets?.map((request) => request.key)).toEqual(['w10'])
  await waitFor(() => expect(screen.queryByText(strings.dashboard.timedOut)).toBeNull())
})

/**
 * A saved filter whose category was deleted **fails its key**, and the tile has to say so.
 *
 * G4 decided it rather than answering an empty `FilteredParts`, because `filters.rs` already
 * promises the grid says the category is gone instead of showing nothing, and an empty tile reads
 * as "nothing matches" — a different claim about the same library. So the tile must show the
 * server's sentence and must not draw the empty-list line, which is the thing it would be confused
 * with.
 */
test('a saved filter whose category was deleted says so, and does not read as empty', async () => {
  seed([TWELVE[5] as StoredWidget])
  stub(TWELVE, {
    w6: { status: 'failed', message: 'The category this filter names was deleted.' },
  })
  renderPage()
  await screen.findByText(strings.dashboard.widgetFailed)
  screen.getByText('The category this filter names was deleted.')
  expect(screen.queryByText(strings.dashboard.noParts)).toBeNull()
  // And the heading falls back to the kind, because no `FilteredParts` came to name it.
  screen.getByRole('heading', {
    name: strings.dashboard.inLibrary(strings.dashboard.savedFilterLabel, NAME),
  })
})

test("a key that failed says so, and shows the server's reason", async () => {
  seed([TWELVE[0] as StoredWidget])
  stub(TWELVE, { w1: { status: 'failed', message: 'That library is not here any more.' } })
  renderPage()
  await screen.findByText(strings.dashboard.widgetFailed)
  screen.getByText('That library is not here any more.')
})

test('a resolve that was refused outright says so once, for the page', async () => {
  seed(TWELVE)
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => ({ ok: false, status: 503, json: async () => ({}) })),
  )
  renderPage()
  await screen.findByText(strings.dashboard.loadFailed)
  expect(screen.queryByRole('article')).toBeNull()
})

/**
 * Moving a widget is free. The arrangement is this browser's, so there is nothing to tell a server
 * about — and a board that re-resolved on every nudge would be the polling this design refuses,
 * arriving through the back door.
 */
test('the arrow keys move a widget, say where it went, and cost no request', async () => {
  const two = [
    widget('w1', { kind: 'queue', library: LIBRARY }, { x: 0, y: 0, w: 4, h: 2 }),
    widget('w2', { kind: 'storage', library: LIBRARY }, { x: 0, y: 2, w: 4, h: 2 }),
  ]
  seed(two)
  const calls = stub(two)
  renderPage()
  const title = strings.dashboard.inLibrary(strings.dashboard.queueLabel, NAME)
  await screen.findByText(strings.dashboard.queueLine(3, 1, 0))
  const handle = screen.getByRole('button', { name: strings.dashboard.moveLabel(title) })
  expect(announced()).toBe('')

  fireEvent.keyDown(handle, { key: 'ArrowDown' })
  // Past the widget below it: rows are computed, so "down" is a reorder and the two swap.
  expect(announced()).toBe(strings.dashboard.moved(title, strings.dashboard.defaultGroup, 1, 3))
  await waitFor(() => expect(stored().widgets.find((entry) => entry.key === 'w1')?.y).toBe(2))

  fireEvent.keyDown(handle, { key: 'ArrowRight' })
  expect(announced()).toBe(strings.dashboard.moved(title, strings.dashboard.defaultGroup, 2, 3))

  fireEvent.keyDown(handle, { key: 'ArrowUp' })
  await waitFor(() => expect(stored().widgets.find((entry) => entry.key === 'w1')?.y).toBe(0))

  // Shift resizes, inside the kind's limits, and says the new size rather than the place.
  fireEvent.keyDown(handle, { key: 'ArrowRight', shiftKey: true })
  expect(announced()).toBe(strings.dashboard.resized(title, 5, 2))
  await waitFor(() => expect(stored().widgets.find((entry) => entry.key === 'w1')?.w).toBe(5))

  // Four moves and a resize, and the page has still made one request in its life.
  expect(resolves(calls)).toHaveLength(1)
})

/**
 * Focus survives a move down, which is the one direction that can lose it.
 *
 * Moving down reorders the group, and React reconciles a reorder by relocating this widget's DOM
 * node — which takes focus off whatever was inside it. Moving *up* relocates the other node
 * instead, so the loss is one-directional and would have been the kind of bug nobody reproduces.
 * A keyboard user who pressed Down twice would be moving nothing the second time.
 */
test('the grip keeps focus after moving down, which is where it would be lost', async () => {
  const two = [
    widget('w1', { kind: 'queue', library: LIBRARY }, { x: 0, y: 0, w: 12, h: 2 }),
    widget('w2', { kind: 'storage', library: LIBRARY }, { x: 0, y: 2, w: 12, h: 2 }),
  ]
  seed(two)
  stub(two)
  renderPage()
  const title = strings.dashboard.inLibrary(strings.dashboard.queueLabel, NAME)
  await screen.findByText(strings.dashboard.queueLine(3, 1, 0))
  const handle = screen.getByRole('button', { name: strings.dashboard.moveLabel(title) })
  handle.focus()
  expect(document.activeElement).toBe(handle)

  fireEvent.keyDown(handle, { key: 'ArrowDown' })
  await waitFor(() => expect(stored().widgets.find((entry) => entry.key === 'w1')?.y).toBe(2))
  expect((document.activeElement as HTMLElement | null)?.getAttribute('aria-label')).toBe(
    strings.dashboard.moveLabel(title),
  )
})

test('a widget can be taken off the page, and nothing else asks again', async () => {
  seed(TWELVE.slice(0, 2))
  const calls = stub(TWELVE)
  renderPage()
  const title = strings.dashboard.inLibrary(strings.dashboard.storageLabel, NAME)
  await screen.findAllByText(/in your folders/)
  const menu = await openMenu(strings.dashboard.widgetMenu(title))
  fireEvent.click(within(menu).getByRole('button', { name: strings.dashboard.removeWidget }))
  await waitFor(() => expect(screen.getAllByRole('article')).toHaveLength(1))
  expect(stored().widgets.map((entry) => entry.key)).toEqual(['w2'])
  expect(resolves(calls)).toHaveLength(1)
})

/**
 * A new widget is one more key, asked for on its own. The library list is read here and only here
 * — a `useQuery` for it beside the board would make the page's one request two.
 */
test('adding a widget reads the libraries only when the form opens, and asks for that key alone', async () => {
  // Across the whole board, so "last" is a row below and not the space beside it.
  seed([{ ...(TWELVE[9] as StoredWidget), x: 0, w: 12 }])
  const calls = stub(TWELVE)
  renderPage()
  await screen.findByText(strings.dashboard.queueLine(3, 1, 0))
  expect(calls.filter((call) => call.url.includes('/api/libraries'))).toHaveLength(0)

  fireEvent.click(screen.getByRole('button', { name: strings.dashboard.add }))
  const dialog = await screen.findByRole('dialog')
  await waitFor(() => expect(calls.filter((call) => call.url.includes('/api/libraries'))).toHaveLength(1))
  fireEvent.click(within(dialog).getByRole('button', { name: strings.dashboard.addConfirm }))

  await waitFor(() => expect(resolves(calls)).toHaveLength(2))
  expect(resolves(calls)[1]?.body?.widgets).toHaveLength(1)
  expect(stored().widgets).toHaveLength(2)
  // Added last, under what was already there, and its library's name stored beside it. The key
  // follows the highest one taken — `w10` was seeded, so this is `w11` — which is what keeps a
  // key from being handed out twice after something in the middle was removed.
  const added = stored().widgets.find((entry) => entry.key !== 'w10')
  expect(added?.key).toBe('w11')
  expect(added?.libraryName).toBe(NAME)
  expect(added?.y).toBe(2)
  expect(resolves(calls)[1]?.body?.widgets?.[0]?.key).toBe('w11')
})

/**
 * The server says which library changed; the page asks again for that library's keys **in one
 * call**. Widgets about another library are left alone, and the one about the whole store comes
 * along, because a part added anywhere moves its figures and no notification says "the
 * installation changed".
 */
test('a changed library re-resolves its own keys and the whole-store widget, in one call', async () => {
  const mixed = [
    widget('w1', { kind: 'storage', library: LIBRARY }, { x: 0, y: 0, w: 4, h: 2 }),
    widget('w2', { kind: 'queue', library: OTHER }, { x: 4, y: 0, w: 4, h: 2 }),
    widget('w3', { kind: 'instanceStorage' }, { x: 0, y: 2, w: 8, h: 2 }),
  ]
  seed(mixed)
  const calls = stub(mixed)
  renderPage()
  await screen.findByText(strings.dashboard.queueLine(3, 1, 0))
  expect(FakeSource.made).toHaveLength(1)
  expect(FakeSource.made[0]?.url).toBe('/api/events')
  expect(resolves(calls)).toHaveLength(1)

  FakeSource.made[0]?.send(JSON.stringify({ type: 'changed', library: LIBRARY }))
  await waitFor(() => expect(resolves(calls)).toHaveLength(2), { timeout: 3000 })
  expect(resolves(calls)[1]?.body?.widgets?.map((request) => request.key)).toEqual(['w1', 'w3'])
})

test('a resync asks for everything, once', async () => {
  seed(TWELVE)
  const calls = stub(TWELVE)
  renderPage()
  await settled()
  FakeSource.made[0]?.send(JSON.stringify({ type: 'resync' }))
  await waitFor(() => expect(resolves(calls)).toHaveLength(2), { timeout: 3000 })
  expect(resolves(calls)[1]?.body?.widgets).toHaveLength(12)
})

/** Groups are titled sections with their own grids, and a widget moves between them. */
test('a widget moves to another group, and says which group it is in now', async () => {
  const groups = [
    { id: 'g1', name: strings.dashboard.defaultGroup },
    { id: 'g2', name: 'Housekeeping' },
  ]
  seed([TWELVE[9] as StoredWidget], groups)
  stub(TWELVE)
  renderPage()
  const title = strings.dashboard.inLibrary(strings.dashboard.queueLabel, NAME)
  await screen.findByText(strings.dashboard.queueLine(3, 1, 0))
  screen.getByRole('heading', { name: title })
  expect(screen.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent)).toEqual([
    strings.dashboard.defaultGroup,
    'Housekeeping',
  ])

  const menu = await openMenu(strings.dashboard.widgetMenu(title))
  fireEvent.click(within(menu).getByRole('button', { name: strings.dashboard.moveToGroup('Housekeeping') }))
  await waitFor(() => expect(stored().widgets[0]?.group).toBe('g2'))
  expect(announced()).toBe(strings.dashboard.moved(title, 'Housekeeping', 1, 1))
})

/**
 * A group is a heading, and its widgets have to be somewhere — so removing one moves them rather
 * than taking them with it, and the dialog says so. Nothing on this page deletes anything.
 */
test('removing a group keeps its widgets, and says where they went', async () => {
  const groups = [
    { id: 'g1', name: strings.dashboard.defaultGroup },
    { id: 'g2', name: 'Housekeeping' },
  ]
  seed([{ ...(TWELVE[9] as StoredWidget), group: 'g2' }], groups)
  stub(TWELVE)
  renderPage()
  await screen.findByText(strings.dashboard.queueLine(3, 1, 0))

  const menu = await openMenu(strings.dashboard.groupMenu('Housekeeping'))
  fireEvent.click(within(menu).getByRole('button', { name: strings.dashboard.removeGroup('Housekeeping') }))
  const dialog = await screen.findByRole('dialog')
  within(dialog).getByText(strings.dashboard.removeGroupKeeps('Housekeeping', strings.dashboard.defaultGroup))
  fireEvent.click(within(dialog).getByRole('button', { name: strings.dashboard.removeGroupConfirm }))

  await waitFor(() => expect(stored().groups).toHaveLength(1))
  expect(stored().widgets).toHaveLength(1)
  expect(stored().widgets[0]?.group).toBe('g1')
  // Still on the page, in the group it moved to, with the figures it already had.
  screen.getByText(strings.dashboard.queueLine(3, 1, 0))
})

/** The last group cannot go: a widget has to be in one. */
test('the only group cannot be removed', async () => {
  seed([TWELVE[9] as StoredWidget])
  stub(TWELVE)
  renderPage()
  await screen.findByText(strings.dashboard.queueLine(3, 1, 0))
  const menu = await openMenu(strings.dashboard.groupMenu(strings.dashboard.defaultGroup))
  const remove = within(menu).getByRole('button', { name: strings.dashboard.removeGroup(strings.dashboard.defaultGroup) })
  expect(remove.hasAttribute('disabled')).toBe(true)
  expect(remove.getAttribute('title')).toBe(strings.dashboard.lastGroup)
})

test('a new group can be added and a widget put in it', async () => {
  seed([TWELVE[9] as StoredWidget])
  stub(TWELVE)
  renderPage()
  await screen.findByText(strings.dashboard.queueLine(3, 1, 0))
  fireEvent.click(screen.getByRole('button', { name: strings.dashboard.addGroup }))
  const dialog = await screen.findByRole('dialog')
  fireEvent.change(within(dialog).getByLabelText(strings.dashboard.groupNameLabel), {
    target: { value: 'Housekeeping' },
  })
  fireEvent.click(within(dialog).getByRole('button', { name: strings.dashboard.addGroupConfirm }))
  await waitFor(() => expect(stored().groups).toHaveLength(2))
  expect(stored().groups[1]).toEqual({ id: 'g2', name: 'Housekeeping' })
  await screen.findByRole('heading', { name: 'Housekeeping', level: 3 })
})

/**
 * Coming back to the tab is not a reason to ask again.
 *
 * This is polling by another name, on a schedule set by how often somebody looks at the window —
 * and it is what TanStack Query does by default, with `staleTime: 0` and `refetchOnWindowFocus`.
 * The event stream is what keeps this page current, so both are turned off and this holds them
 * off: twelve widgets, one request, however many times the tab is focused.
 */
test('coming back to the tab does not re-resolve the dashboard', async () => {
  seed(TWELVE)
  const calls = stub(TWELVE)
  renderPage()
  await settled()
  // On `window`, which is where TanStack Query's focus manager listens. An `Event` dispatched on
  // `document` does not reach it, and the mutation that turns the two options back on survived
  // this test until it was sent to the right target.
  window.dispatchEvent(new Event('visibilitychange'))
  window.dispatchEvent(new Event('focus'))
  await new Promise((settle) => {
    setTimeout(settle, 60)
  })
  expect(resolves(calls)).toHaveLength(1)
})

/**
 * Leaving the dashboard and coming back asks once more, for the layout as it is now.
 *
 * The `QueryClient` is the application's, not the page's, and it holds this key for five minutes
 * after the page unmounts. Without `refetchOnMount: 'always'` the second visit would show the
 * first visit's answer with no request at all — and the widget added during the first visit would
 * sit on "Loading" for ever, because its result only ever lived in component state. Anything the
 * event stream said in between would be missed too.
 */
test('coming back to the page asks again, and nothing is left on Loading', async () => {
  seed([{ ...(TWELVE[9] as StoredWidget), x: 0, w: 12 }])
  const calls = stub(TWELVE)
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const first = renderPage(client)
  await screen.findByText(strings.dashboard.queueLine(3, 1, 0))

  // Add one, the way somebody would, so the second visit has a widget the first answer never held.
  fireEvent.click(screen.getByRole('button', { name: strings.dashboard.add }))
  const dialog = await screen.findByRole('dialog')
  fireEvent.click(within(dialog).getByRole('button', { name: strings.dashboard.addConfirm }))
  await waitFor(() => expect(resolves(calls)).toHaveLength(2))
  first.unmount()

  renderPage(client)
  await waitFor(() => expect(resolves(calls)).toHaveLength(3))
  expect(resolves(calls)[2]?.body?.widgets).toHaveLength(2)
  await waitFor(() => expect(screen.queryByText(strings.dashboard.loading)).toBeNull())
})

/**
 * The very first widget on an empty dashboard is one request, not two. The query is disabled while
 * there are no widgets and becomes enabled by the same change that adds one, so asking for the new
 * key as well would resolve it twice.
 */
test('the first widget on an empty dashboard costs one resolve', async () => {
  const calls = stub(TWELVE)
  renderPage()
  await screen.findByText(strings.dashboard.empty)
  fireEvent.click(screen.getByRole('button', { name: strings.dashboard.add }))
  const dialog = await screen.findByRole('dialog')
  fireEvent.click(within(dialog).getByRole('button', { name: strings.dashboard.addConfirm }))
  await waitFor(() => expect(resolves(calls)).toHaveLength(1))
  expect(resolves(calls)[0]?.body?.widgets).toHaveLength(1)
  // The empty state's opener went with the empty state; focus lands on the header's Add a widget, not on <body>.
  expect(document.activeElement).toBe(screen.getByRole('button', { name: strings.dashboard.add }))
  // And no second one arrives a tick later.
  await new Promise((settle) => {
    setTimeout(settle, 80)
  })
  expect(resolves(calls)).toHaveLength(1)
})

/**
 * Emptying the board and starting again.
 *
 * The one path where "the board was empty, so the query will ask for everything" is false: the
 * query holds an answer under this key already, and a cached query that is not stale — which
 * `staleTime: Infinity` makes it — does not refetch when it is re-enabled. So the new widget would
 * show the removed one's figures under its own heading, for as long as it took an event to arrive.
 * Two things stop it: `askFor` runs when there is cached data, and the new key is chosen against
 * what the answer still holds as well as against the board.
 */
test('a widget added after the board was emptied is asked for, under a key of its own', async () => {
  seed([TWELVE[9] as StoredWidget])
  const calls = stub(TWELVE)
  renderPage()
  await screen.findByText(strings.dashboard.queueLine(3, 1, 0))
  expect(resolves(calls)).toHaveLength(1)

  const title = strings.dashboard.inLibrary(strings.dashboard.queueLabel, NAME)
  const menu = await openMenu(strings.dashboard.widgetMenu(title))
  fireEvent.click(within(menu).getByRole('button', { name: strings.dashboard.removeWidget }))
  await screen.findByText(strings.dashboard.empty)
  expect(resolves(calls)).toHaveLength(1)

  fireEvent.click(screen.getByRole('button', { name: strings.dashboard.add }))
  const dialog = await screen.findByRole('dialog')
  // The library list has to have landed, or the form stores the id as the name and the heading
  // below is about a library called `01931b6e-…`.
  await within(dialog).findByRole('option', { name: NAME })
  fireEvent.click(within(dialog).getByRole('button', { name: strings.dashboard.addConfirm }))

  await waitFor(() => expect(resolves(calls)).toHaveLength(2))
  const asked = resolves(calls)[1]?.body?.widgets ?? []
  expect(asked).toHaveLength(1)
  // Not `w10` again: that key's result is still in the answer, and reusing it would draw the
  // removed widget's figures under the new widget's heading.
  expect(asked[0]?.key).not.toBe('w10')
  expect(stored().widgets[0]?.key).toBe(asked[0]?.key)
  await waitFor(() => expect(screen.queryByText(strings.dashboard.loading)).toBeNull())
  // And what is on the page is the new widget's kind, not the removed one's.
  screen.getByRole('heading', { name: strings.dashboard.inLibrary(strings.dashboard.storageLabel, NAME) })
  expect(screen.queryByRole('heading', { name: title })).toBeNull()
})

/**
 * And the key still matters when the second ask does not arrive.
 *
 * A fresh answer overwrites a reused key, so on the happy path the collision lasts one round trip.
 * When that round trip fails — the api has just gone away — a reused key leaves the *removed*
 * widget's figures on screen under the new widget's heading, indefinitely: a queue's counts titled
 * "Library storage", or one library's bytes labelled with another's name. So the key is taken from
 * what the answer holds as well as from the board, and the honest state is a panel still loading.
 */
test('a key is never reused, so a failed ask cannot leave the old widget on screen', async () => {
  // `w1` deliberately: it is the key a board emptied of everything would hand out next, so this is
  // the arrangement where the collision actually happens rather than one where it cannot.
  seed([{ ...(TWELVE[0] as StoredWidget), widget: { kind: 'storage', library: OTHER }, libraryName: OTHER_NAME }])
  const calls = stub(TWELVE)
  renderPage()
  await screen.findAllByText(/in your folders/)

  const title = strings.dashboard.inLibrary(strings.dashboard.storageLabel, OTHER_NAME)
  const menu = await openMenu(strings.dashboard.widgetMenu(title))
  fireEvent.click(within(menu).getByRole('button', { name: strings.dashboard.removeWidget }))
  await screen.findByText(strings.dashboard.empty)

  fireEvent.click(screen.getByRole('button', { name: strings.dashboard.add }))
  const dialog = await screen.findByRole('dialog')
  await within(dialog).findByRole('option', { name: NAME })
  // From here the api is gone. The widget being added can have no value of its own.
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => ({ ok: false, status: 503, url, json: async () => ({}) })),
  )
  fireEvent.click(within(dialog).getByRole('button', { name: strings.dashboard.addConfirm }))

  await screen.findByRole('heading', {
    name: strings.dashboard.inLibrary(strings.dashboard.storageLabel, NAME),
  })
  // Still loading, which is true — and emphatically not the removed widget's figures, which under
  // a reused key would be another library's bytes carrying this one's name.
  screen.getByText(strings.dashboard.loading)
  expect(screen.queryByText(/in your folders/)).toBeNull()
  expect(calls.length).toBeGreaterThan(0)
})

/**
 * The drag, which is the half of a hand-rolled grid no unit test reaches: the pointer's offset
 * inside the group's grid, turned into a column and a row by `layout.ts`.
 *
 * jsdom measures every element as zero, so the grid is given a rectangle the way `flip.test.ts`
 * gives one to an element. Without it the arithmetic is a division by zero, which `columnAt`
 * answers as column 0 — a silent answer that would make this test pass on a broken drag.
 */
test('dragging the grip puts the widget in the cell under the pointer', async () => {
  const two = [
    widget('w1', { kind: 'queue', library: LIBRARY }, { x: 0, y: 0, w: 4, h: 2 }),
    widget('w2', { kind: 'storage', library: LIBRARY }, { x: 4, y: 0, w: 4, h: 2 }),
  ]
  seed(two)
  const calls = stub(two)
  renderPage()
  const title = strings.dashboard.inLibrary(strings.dashboard.queueLabel, NAME)
  await screen.findByText(strings.dashboard.queueLine(3, 1, 0))
  const grid = document.querySelector('section div.grid') as HTMLElement
  Object.defineProperty(grid, 'getBoundingClientRect', {
    value: () => ({ left: 0, top: 0, width: 1200, height: 400 }) as DOMRect,
  })

  const handle = screen.getByRole('button', { name: strings.dashboard.moveLabel(title) })
  const w1 = () => stored().widgets.find((entry) => entry.key === 'w1')
  fireEvent.pointerDown(handle, { button: 0, pointerId: 1 })
  // 850px across a 1200px board is column 8; 90px down, at an 80px pitch, is row 1. Dropped in
  // columns 8–12 it shares none with the other widget, so compaction pulls it back to the top row
  // — the row is a position among the others, never a value the drag gets to keep.
  fireEvent.pointerMove(handle, { pointerId: 1, clientX: 850, clientY: 90 })
  await waitFor(() => expect(w1()?.x).toBe(8))
  expect(w1()?.y).toBe(0)

  // Now into columns 5–9, which do overlap the other widget, at the same row: it lands under it.
  fireEvent.pointerMove(handle, { pointerId: 1, clientX: 520, clientY: 90 })
  await waitFor(() => expect(w1()?.x).toBe(5))
  expect(w1()?.y).toBe(2)
  expect(stored().widgets.find((entry) => entry.key === 'w2')?.y).toBe(0)

  fireEvent.pointerUp(handle, { pointerId: 1 })
  expect(resolves(calls)).toHaveLength(1)
})

/**
 * The corner, and that it obeys the same limits Shift+arrow does — one definition of how large a
 * widget may be, in the pure module, reached by both.
 */
test('dragging the corner resizes the widget, inside its kind limits', async () => {
  const one = [widget('w1', { kind: 'queue', library: LIBRARY }, { x: 0, y: 0, w: 4, h: 2 })]
  seed(one)
  stub(one)
  renderPage()
  const title = strings.dashboard.inLibrary(strings.dashboard.queueLabel, NAME)
  await screen.findByText(strings.dashboard.queueLine(3, 1, 0))
  const grid = document.querySelector('section div.grid') as HTMLElement
  Object.defineProperty(grid, 'getBoundingClientRect', {
    value: () => ({ left: 0, top: 0, width: 1200, height: 400 }) as DOMRect,
  })

  const corner = screen.getByRole('button', { name: strings.dashboard.resizeLabel(title) })
  fireEvent.pointerDown(corner, { button: 0, pointerId: 1 })
  // Column 5 is the far corner, so six columns wide — and `queue` is capped at six.
  fireEvent.pointerMove(corner, { pointerId: 1, clientX: 550, clientY: 170 })
  await waitFor(() => expect(stored().widgets[0]?.w).toBe(6))
  expect(announced()).toBe(strings.dashboard.resized(title, 6, 3))

  // Past the cap, and it stops there rather than growing.
  fireEvent.pointerMove(corner, { pointerId: 1, clientX: 1150, clientY: 170 })
  await waitFor(() => expect(stored().widgets[0]?.w).toBe(6))
  fireEvent.pointerUp(corner, { pointerId: 1 })
})

/** The route the resolve was refused by is the one the page reports; a widget never reads its own. */
test('nothing on the page asks for a per-widget endpoint', async () => {
  seed(TWELVE)
  const calls = stub(TWELVE)
  renderPage()
  await settled()
  expect(calls.every((call) => call.url === '/api/dashboard/resolve')).toBe(true)
})

/**
 * H5: somebody who never arranged theirs sees the default, drawn in one resolve, and nothing is kept for them yet.
 * It is about their home library (`homeLibrary()`, the seeded one here) even when the link came from another, so
 * it is the same board every visit.
 */
test('a first visit draws the default in one resolve, and keeps nothing until something changes', async () => {
  kept = null
  const shown = defaultLayout(LIBRARY, strings.dashboard.defaultGroup).widgets
  const calls = stub(shown)
  renderPage(undefined, OTHER)
  await screen.findByText('Mounting brackets')
  expect(resolves(calls)).toHaveLength(1)
  const asked = (resolves(calls)[0]?.body?.widgets ?? []) as unknown as { widget: DrawnWidget }[]
  expect(asked.map((request) => request.widget.kind)).toEqual([
    'recent',
    'random',
    'categories',
    'facet',
    'facet',
    'storage',
    'queue',
  ])
  expect(asked.every((request) => 'library' in request.widget && request.widget.library === LIBRARY)).toBe(true)
  for (const label of [
    strings.dashboard.recentLabel,
    strings.dashboard.randomLabel,
    strings.dashboard.categoriesLabel,
    strings.dashboard.facetTagLabel,
    strings.dashboard.facetCreatorLabel,
    strings.dashboard.storageLabel,
    strings.dashboard.queueLabel,
  ]) {
    screen.getByRole('heading', { name: label })
  }
  expect(layoutCalls.filter((call) => call.method === 'PUT')).toHaveLength(0)
})

/** C2: the creator tile names each creator, and the models nobody is recorded as having made. */
test('the creator tile names its creators', async () => {
  kept = null
  const shown = defaultLayout(LIBRARY, strings.dashboard.defaultGroup).widgets
  const tile = shown.find((entry) => entry.widget.kind === 'facet' && entry.widget.facet === 'creator')
  expect(tile).toBeDefined()
  stub(shown, {
    [tile?.key ?? '']: {
      status: 'ok',
      value: {
        kind: 'facet',
        value: [
          { value: '01a2bde5-4d9b-7231-8d3a-b6ecd36f9102', count: 41, label: 'Fotis Mint' },
          { value: 'none', count: 12 },
        ],
      },
    },
  })
  renderPage()
  const panel = (await screen.findByRole('heading', { name: strings.dashboard.facetCreatorLabel })).closest('article')
  expect(panel).not.toBeNull()
  await within(panel as HTMLElement).findByText('Fotis Mint')
  within(panel as HTMLElement).getByText(strings.facets.noCreator)
})

test('the default is kept on the account the first time somebody changes it', async () => {
  kept = null
  const shown = defaultLayout(LIBRARY, strings.dashboard.defaultGroup).widgets
  stub(shown)
  renderPage()
  await screen.findByText('Mounting brackets')
  const menu = await openMenu(strings.dashboard.widgetMenu(strings.dashboard.queueLabel))
  fireEvent.click(within(menu).getByRole('button', { name: strings.dashboard.removeWidget }))
  await waitFor(() => expect(layoutCalls.filter((call) => call.method === 'PUT')).toHaveLength(1))
  expect(stored().widgets.map((entry) => entry.widget.kind)).toEqual(['recent', 'random', 'categories', 'facet', 'facet', 'storage'])
})

/** H5: two people shared this browser's one key, so the move keeps only widgets about a library of the person's own. */
test("a browser's layout moves to the account once, without anybody else's library", async () => {
  kept = null
  const FOREIGN = '01931b6e-0000-7000-8000-0000000000ee' as LibraryId
  const browser: StoredLayout = {
    version: DASHBOARD_VERSION,
    groups: [{ id: 'g1', name: 'Workshop' }],
    widgets: [
      widget('w1', { kind: 'storage', library: LIBRARY }, { x: 0, y: 0, w: 4, h: 2 }),
      widget('w2', { kind: 'recent', library: FOREIGN, limit: 6 }, { x: 4, y: 0, w: 4, h: 4 }),
      widget('w3', { kind: 'instanceStorage' }, { x: 0, y: 2, w: 8, h: 2 }),
    ],
  }
  window.localStorage.setItem(DASHBOARD_KEY, JSON.stringify(browser))
  const calls = stub(browser.widgets)
  renderPage()
  await waitFor(() => expect(screen.getAllByRole('article')).toHaveLength(2))
  expect(layoutCalls.filter((call) => call.method === 'PUT')).toHaveLength(1)
  expect(stored().widgets.map((entry) => entry.key)).toEqual(['w1', 'w3'])
  expect(stored().groups).toEqual([{ id: 'g1', name: 'Workshop' }])
  expect(window.localStorage.getItem(DASHBOARD_KEY)).toBeNull()
  expect(resolves(calls)).toHaveLength(1)
})

test('a move the server did not keep stays in the browser to try again', async () => {
  kept = null
  keeps = 500
  const browser: StoredLayout = {
    version: DASHBOARD_VERSION,
    groups: [{ id: 'g1', name: 'Workshop' }],
    widgets: [widget('w1', { kind: 'storage', library: LIBRARY }, { x: 0, y: 0, w: 4, h: 2 })],
  }
  window.localStorage.setItem(DASHBOARD_KEY, JSON.stringify(browser))
  stub(browser.widgets)
  renderPage()
  await waitFor(() => expect(screen.getAllByRole('article')).toHaveLength(1))
  expect(window.localStorage.getItem(DASHBOARD_KEY)).not.toBeNull()
})

/** H5: a random tile holds still for the visit; a change in its library, or a resync, asks again for everything else. */
test('a random tile is not asked again when the server says something changed', async () => {
  const shown = [
    widget('w1', { kind: 'random', library: LIBRARY, limit: 8 }, { x: 0, y: 0, w: 4, h: 4 }),
    widget('w2', { kind: 'queue', library: LIBRARY }, { x: 4, y: 0, w: 4, h: 2 }),
  ]
  seed(shown)
  const calls = stub(shown)
  renderPage()
  await screen.findByText(strings.dashboard.queueLine(3, 1, 0))
  expect(resolves(calls)[0]?.body?.widgets?.map((request) => request.key)).toEqual(['w1', 'w2'])

  FakeSource.made[0]?.send(JSON.stringify({ type: 'changed', library: LIBRARY }))
  await waitFor(() => expect(resolves(calls)).toHaveLength(2), { timeout: 3000 })
  expect(resolves(calls)[1]?.body?.widgets?.map((request) => request.key)).toEqual(['w2'])
  FakeSource.made[0]?.send(JSON.stringify({ type: 'resync' }))
  await waitFor(() => expect(resolves(calls)).toHaveLength(3), { timeout: 3000 })
  expect(resolves(calls)[2]?.body?.widgets?.map((request) => request.key)).toEqual(['w2'])
})

test('a change the account did not keep says so', async () => {
  const shown = TWELVE.slice(0, 2)
  seed(shown)
  stub(TWELVE)
  keeps = 500
  renderPage()
  const title = strings.dashboard.inLibrary(strings.dashboard.storageLabel, NAME)
  await screen.findAllByText(/in your folders/)
  const menu = await openMenu(strings.dashboard.widgetMenu(title))
  fireEvent.click(within(menu).getByRole('button', { name: strings.dashboard.removeWidget }))
  await screen.findByText(strings.dashboard.saveFailed)
})

/**
 * H5: a browser whose tiles are all about somebody else's libraries holds somebody else's arrangement. Moving it would
 * hand this person an empty board and take it from its owner, so it stays where it is and they get the default.
 */
test("a browser holding only somebody else's tiles is left for them, and the default drawn", async () => {
  kept = null
  const FOREIGN = '01931b6e-0000-7000-8000-0000000000ee' as LibraryId
  const browser: StoredLayout = {
    version: DASHBOARD_VERSION,
    groups: [{ id: 'g1', name: 'Workshop' }],
    widgets: [
      widget('w1', { kind: 'recent', library: FOREIGN, limit: 6 }, { x: 0, y: 0, w: 4, h: 4 }),
      widget('w2', { kind: 'instanceStorage' }, { x: 4, y: 0, w: 8, h: 2 }),
    ],
  }
  window.localStorage.setItem(DASHBOARD_KEY, JSON.stringify(browser))
  stub(defaultLayout(LIBRARY, strings.dashboard.defaultGroup).widgets)
  renderPage()
  await screen.findByText('Mounting brackets')
  expect(layoutCalls.filter((call) => call.method === 'PUT')).toHaveLength(0)
  expect(window.localStorage.getItem(DASHBOARD_KEY)).toBe(JSON.stringify(browser))
})

/**
 * The client outlives the page. A return whose layout cannot be read must not draw the one this client read on the
 * first visit: it predates that visit's changes, and the next change would put it back over them.
 */
test("a return visit whose layout cannot be read says so, rather than drawing the first visit's", async () => {
  seed(TWELVE.slice(0, 2))
  stub(TWELVE)
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const first = renderPage(client)
  const title = strings.dashboard.inLibrary(strings.dashboard.storageLabel, NAME)
  await screen.findAllByText(/in your folders/)
  const menu = await openMenu(strings.dashboard.widgetMenu(title))
  fireEvent.click(within(menu).getByRole('button', { name: strings.dashboard.removeWidget }))
  await waitFor(() => expect(layoutCalls.filter((call) => call.method === 'PUT')).toHaveLength(1))
  first.unmount()
  await new Promise((done) => setTimeout(done, 10))
  reads = 500
  renderPage(client)
  await screen.findByText(strings.dashboard.loadFailed)
  expect(screen.queryAllByRole('article')).toHaveLength(0)
})
