import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import {
  DASHBOARD_KEY,
  DASHBOARD_VERSION,
  MAX_LIMIT,
  MAX_WIDGETS,
  byKey,
  clampLimit,
  libraryOf,
  defaultLayout,
  loadLayout,
  nextKey,
  requestOf,
  resolve,
  sanitise,
  saveLayout,
  widgetFrom,
  type StoredLayout,
} from './dashboard'
import type { LibraryId, Widget } from './types'

/**
 * The dashboard's one request, and the arrangement each person keeps (H5).
 *
 * Two things are load-bearing here and neither is visible on screen. The resolve route refuses a
 * body **whole**, with a 422 — no keys, more than 32, a repeated key, a widget it cannot parse —
 * so a single bad entry in a kept layout would blank all twelve panels rather than its own.
 * That makes `sanitise` a trust boundary, for the account's layout and a browser's alike, and
 * everything below the line is about what survives it. The other is that there is exactly one request: the module has no timer and no
 * per-widget call, which `components/dashboard/no-polling.test.ts` holds it to.
 */

const LIBRARY = '01931b6e-0000-7000-8000-000000000001' as LibraryId
const OTHER = '01931b6e-0000-7000-8000-000000000002' as LibraryId

const GROUP = 'Overview'

function stub(answer: unknown, ok = true, status = 200) {
  const calls: { url: string; method: string; body: unknown }[] = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: RequestInit) => {
      calls.push({
        url,
        method: init?.method ?? 'GET',
        body: init?.body === undefined ? undefined : JSON.parse(String(init.body)),
      })
      return { ok, status, json: async () => answer }
    }),
  )
  return calls
}

beforeEach(() => {
  window.localStorage.clear()
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

test('every widget on the page is asked for in one POST', async () => {
  const calls = stub({ results: [{ key: 'w1', result: { status: 'timedOut' } }] })
  const widgets: Widget[] = [
    { kind: 'storage', library: LIBRARY },
    { kind: 'instanceStorage' },
    { kind: 'queue', library: OTHER },
  ]
  const answer = await resolve(widgets.map((widget, index) => ({ key: `w${index + 1}`, widget })))
  expect(calls).toHaveLength(1)
  expect(calls[0]).toMatchObject({
    url: '/api/dashboard/resolve',
    method: 'POST',
    body: {
      widgets: [
        { key: 'w1', widget: { kind: 'storage', library: LIBRARY } },
        { key: 'w2', widget: { kind: 'instanceStorage' } },
        { key: 'w3', widget: { kind: 'queue', library: OTHER } },
      ],
    },
  })
  expect(answer.results).toHaveLength(1)
})

test('a refused body is an error, not a page of empty widgets', async () => {
  stub({}, false, 422)
  await expect(resolve([{ key: 'w1', widget: { kind: 'instanceStorage' } }])).rejects.toThrow('422')
})

/**
 * The body is cast, not validated. A 200 carrying something else would reach `.results.map` and
 * take the whole page down, so it is refused here, where the query turns it into a failed load
 * with a message.
 */
test('a 200 without a results list is refused', async () => {
  stub({ widgets: [] })
  await expect(resolve([{ key: 'w1', widget: { kind: 'instanceStorage' } }])).rejects.toThrow(/results/)
})

test('results are looked up by key, and a malformed entry is ignored', () => {
  const results = byKey({
    results: [
      { key: 'w1', result: { status: 'timedOut' } },
      { key: 'w2', result: { status: 'failed', message: 'no such library' } },
      // Not a shape the wire promises; ignored rather than stored under `undefined`.
      null as never,
    ],
  })
  expect(results.get('w1')).toEqual({ status: 'timedOut' })
  expect(results.get('w2')).toMatchObject({ status: 'failed' })
  expect(results.size).toBe(2)
  expect(byKey(undefined).size).toBe(0)
})

/** What `lib/events.ts`'s changed-library rule reads. `null` is the whole installation. */
test('every kind says which library it is about', () => {
  expect(libraryOf({ kind: 'storage', library: LIBRARY })).toBe(LIBRARY)
  expect(libraryOf({ kind: 'recent', library: LIBRARY, limit: 6 })).toBe(LIBRARY)
  expect(libraryOf({ kind: 'savedFilter', library: LIBRARY, filter: 'f', limit: 6 })).toBe(LIBRARY)
  expect(libraryOf({ kind: 'facet', library: LIBRARY, facet: 'tag', limit: 6 })).toBe(LIBRARY)
  expect(libraryOf({ kind: 'queue', library: LIBRARY })).toBe(LIBRARY)
  expect(libraryOf({ kind: 'instanceStorage' })).toBeNull()
})

test('a limit is kept inside the cap the route enforces', () => {
  expect(clampLimit(6)).toBe(6)
  expect(clampLimit(40)).toBe(MAX_LIMIT)
  expect(clampLimit(0)).toBe(1)
  expect(clampLimit(-3)).toBe(1)
  expect(clampLimit('eight')).toBe(MAX_LIMIT)
  expect(clampLimit(undefined)).toBe(MAX_LIMIT)
})

test('a widget is built from loose fields, or refused', () => {
  expect(widgetFrom({ kind: 'instanceStorage' })).toEqual({ kind: 'instanceStorage' })
  expect(widgetFrom({ kind: 'storage', library: LIBRARY })).toEqual({ kind: 'storage', library: LIBRARY })
  expect(widgetFrom({ kind: 'recent', library: LIBRARY, limit: 99 })).toEqual({
    kind: 'recent',
    library: LIBRARY,
    limit: MAX_LIMIT,
  })
  expect(widgetFrom({ kind: 'facet', library: LIBRARY, facet: 'material', limit: 3 })).toEqual({
    kind: 'facet',
    library: LIBRARY,
    facet: 'material',
    limit: 3,
  })
  // C2's fourth facet, so a kept creator tile comes back.
  expect(widgetFrom({ kind: 'facet', library: LIBRARY, facet: 'creator', limit: 8 })).toEqual({
    kind: 'facet',
    library: LIBRARY,
    facet: 'creator',
    limit: 8,
  })
  // Each of these would be a 422 for the whole page if it reached the route.
  expect(widgetFrom({ kind: 'storage' })).toBeNull()
  expect(widgetFrom({ kind: 'savedFilter', library: LIBRARY, limit: 4 })).toBeNull()
  expect(widgetFrom({ kind: 'facet', library: LIBRARY, facet: 'colour', limit: 4 })).toBeNull()
  expect(widgetFrom({ kind: 'sparkline', library: LIBRARY })).toBeNull()
  expect(widgetFrom(null)).toBeNull()
  expect(widgetFrom('storage')).toBeNull()
})

/** The account's layout, and a `fetch` that answers what `loadLayout` asks. */
function account(layout: unknown) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) => {
      if (url.includes('/api/dashboard/layout')) return { ok: true, status: 200, json: async () => ({ layout }) }
      if (url.includes('/api/libraries')) return { ok: true, status: 200, json: async () => [{ id: LIBRARY, name: 'Fixtures' }] }
      return { ok: true, status: 204, json: async () => null }
    }),
  )
}

test('nothing kept and nothing in this browser draws the default, with one group', async () => {
  account(null)
  const layout = await loadLayout(LIBRARY, GROUP)
  expect(layout).toEqual(defaultLayout(LIBRARY, GROUP))
  expect(layout.groups).toEqual([{ id: 'g1', name: GROUP }])
})

test('what the account kept comes back, group and place and all', async () => {
  const stored: StoredLayout = {
    version: DASHBOARD_VERSION,
    groups: [{ id: 'g1', name: GROUP }],
    widgets: [
      {
        key: 'w1',
        widget: { kind: 'queue', library: LIBRARY },
        group: 'g1',
        x: 4,
        y: 2,
        w: 4,
        h: 2,
        libraryName: 'Fixtures',
      },
    ],
  }
  account(JSON.parse(JSON.stringify(stored)))
  expect(await loadLayout(LIBRARY, GROUP)).toEqual(stored)
})

/**
 * **A board saved before the pivot still loads.** The duplicates widget is gone — the owner's
 * decision that duplicates are not a feature — out of the web first (R1) and out of Rust with the
 * rest of shape similarity (R3), and somebody's `localStorage` has one in it with a place on the
 * grid. The rule a kept layout is held to here is the one it has always been held to: a widget
 * this build cannot read is dropped, and the rest of the board loads where it was.
 *
 * Through `sanitise` and not `widgetFrom`: the throw this guards against would happen later,
 * when `registry[kind]` is indexed for a kind the table has no entry for, so the assertion has to
 * be that nothing with that kind comes *out* of the read.
 */
test('a board saved with the duplicates widget loads without it, and keeps the rest', () => {
  const read = sanitise(
    {
      version: DASHBOARD_VERSION,
      groups: [{ id: 'g1', name: GROUP }],
      widgets: [
        { key: 'w1', widget: { kind: 'duplicates', library: LIBRARY }, group: 'g1', x: 0, y: 0, w: 4, h: 2 },
        { key: 'w2', widget: { kind: 'queue', library: LIBRARY }, group: 'g1', x: 4, y: 0, w: 4, h: 2 },
      ],
    },
    GROUP,
  )
  expect(read.widgets.map((entry) => entry.key)).toEqual(['w2'])
  expect(read.widgets.map((entry) => entry.widget.kind)).toEqual(['queue'])
  expect(read.groups).toHaveLength(1)
})

/**
 * A version names what the values *mean*, so a shape this one does not understand is left alone
 * rather than repaired — the same rule `preferences.ts` picked, and for the same reason.
 */
test('a layout from another version is ignored, not guessed at', () => {
  expect(sanitise({ version: 2, groups: [], widgets: [{ key: 'w1' }] }, GROUP).widgets).toEqual([])
})

test('a browser holding something that is not a layout gets the default, and keeps what it holds', async () => {
  account(null)
  for (const held of ['not json at all', JSON.stringify([1, 2, 3]), JSON.stringify({ version: 2, widgets: [] })]) {
    window.localStorage.setItem(DASHBOARD_KEY, held)
    expect(await loadLayout(LIBRARY, GROUP)).toEqual(defaultLayout(LIBRARY, GROUP))
    expect(window.localStorage.getItem(DASHBOARD_KEY)).toBe(held)
  }
})

/**
 * The accessor itself throws in a private window or with site data blocked — it does not merely
 * come back empty. A dashboard that failed to render because somebody turned cookies off would be
 * a poor trade for a layout this browser kept before H5.
 */
test('a browser that refuses storage still opens the page', async () => {
  account(null)
  vi.spyOn(window.localStorage, 'getItem').mockImplementation(() => {
    throw new Error('blocked')
  })
  expect(await loadLayout(LIBRARY, GROUP)).toEqual(defaultLayout(LIBRARY, GROUP))
})

/**
 * Every one of these entries would make the resolve route answer 422 for the whole body, so each
 * is dropped on the way in and the rest of the board still loads. This is the test that matters
 * most in the file.
 */
test('an entry the route would refuse is dropped, and the others survive', () => {
  const layout = sanitise(
    {
      version: DASHBOARD_VERSION,
      groups: [
        { id: 'g1', name: GROUP },
        { id: 'g2', name: 'Storage' },
        // A group with no id, and a second g1: neither can be told apart from something real.
        { name: 'Nameless' },
        { id: 'g1', name: 'Overview again' },
      ],
      widgets: [
        { key: 'w1', widget: { kind: 'storage', library: LIBRARY }, group: 'g2', x: 0, y: 0, w: 4, h: 2 },
        // A kind the server does not know.
        { key: 'w2', widget: { kind: 'sparkline', library: LIBRARY }, group: 'g1' },
        // A saved filter with no filter.
        { key: 'w3', widget: { kind: 'savedFilter', library: LIBRARY, limit: 4 }, group: 'g1' },
        // The same key twice: the route refuses a repeated key.
        { key: 'w1', widget: { kind: 'queue', library: LIBRARY }, group: 'g1' },
        // A limit past the cap, corrected rather than dropped.
        { key: 'w4', widget: { kind: 'recent', library: LIBRARY, limit: 500 }, group: 'g1' },
        // A group that is not there any more: the widget moves home rather than disappearing.
        { key: 'w5', widget: { kind: 'queue', library: LIBRARY }, group: 'g9' },
        // Places that are not numbers.
        { key: 'w6', widget: { kind: 'instanceStorage' }, group: 'g1', x: 'left', y: null, w: {}, h: [] },
      ],
    },
    GROUP,
  )
  expect(layout.groups.map((group) => group.id)).toEqual(['g1', 'g2'])
  expect(layout.widgets.map((widget) => widget.key)).toEqual(['w1', 'w4', 'w5', 'w6'])
  expect(layout.widgets.find((widget) => widget.key === 'w4')?.widget).toMatchObject({ limit: MAX_LIMIT })
  expect(layout.widgets.find((widget) => widget.key === 'w5')?.group).toBe('g1')
  expect(layout.widgets.find((widget) => widget.key === 'w6')).toMatchObject({ x: 0, y: 0, w: 4, h: 2 })
})

test('a layout with no readable group still has one', () => {
  const layout = sanitise({ version: DASHBOARD_VERSION, groups: 'Overview', widgets: [] }, GROUP)
  expect(layout.groups).toEqual([{ id: 'g1', name: GROUP }])
})

/** 33 keys is a 422 for the whole body, so the 33rd never leaves this function. */
test('more widgets than the route accepts are cut to what it accepts', () => {
  const widgets = Array.from({ length: MAX_WIDGETS + 8 }, (_, index) => ({
    key: `w${index}`,
    widget: { kind: 'queue', library: LIBRARY },
    group: 'g1',
    x: 0,
    y: index,
    w: 4,
    h: 2,
  }))
  const layout = sanitise({ version: DASHBOARD_VERSION, groups: [{ id: 'g1', name: GROUP }], widgets }, GROUP)
  expect(layout.widgets).toHaveLength(MAX_WIDGETS)
})

/**
 * Counted, not `crypto.randomUUID()`, which exists only in a secure context: an air-gapped
 * installation reached over plain `http://10.0.0.7:8080` has no `randomUUID`, and Add would throw
 * on exactly the deployments this product is for.
 */
test('the next key follows the highest one taken, and never needs a secure context', () => {
  expect(nextKey([], 'w')).toBe('w1')
  expect(nextKey(['w1', 'w2'], 'w')).toBe('w3')
  // A gap is not reused: the highest wins, so a key cannot be handed out twice.
  expect(nextKey(['w1', 'w7'], 'w')).toBe('w8')
  expect(nextKey(['w1', 'something-else'], 'w')).toBe('w2')
  expect(nextKey(['g1', 'g2'], 'g')).toBe('g3')
})

test('a stored widget becomes exactly the request for it', () => {
  expect(
    requestOf({
      key: 'w1',
      widget: { kind: 'queue', library: LIBRARY },
      group: 'g1',
      x: 0,
      y: 0,
      w: 4,
      h: 2,
      libraryName: null,
    }),
  ).toEqual({ key: 'w1', widget: { kind: 'queue', library: LIBRARY } })
})

/**
 * H5: every change is its own `PUT`, and a quick run of them — arrow keys, a resize — must not land out of order, or an
 * older arrangement finishing last would be the one kept. Reading the layout waits for them as well, so leaving and
 * coming straight back cannot read the arrangement from before the last change.
 */
test('saves go one after another, and reading the layout waits for them', async () => {
  let release = () => {}
  const held = new Promise<void>((done) => {
    release = done
  })
  const sent: string[] = []
  const board = (widgets: number): StoredLayout => ({
    version: DASHBOARD_VERSION,
    groups: [{ id: 'g1', name: GROUP }],
    widgets: Array.from({ length: widgets }, (_, index) => ({
      key: `w${index + 1}`,
      widget: { kind: 'queue', library: LIBRARY },
      group: 'g1',
      x: 0,
      y: index * 2,
      w: 4,
      h: 2,
      libraryName: null,
    })),
  })
  vi.stubGlobal(
    'fetch',
    vi.fn(async (_url: string, init?: RequestInit) => {
      if (init?.method !== 'PUT') {
        sent.push('GET')
        return { ok: true, status: 200, json: async () => ({ layout: board(2) }) }
      }
      sent.push(`PUT ${(JSON.parse(String(init.body)) as StoredLayout).widgets.length}`)
      if (sent.length === 1) await held
      return { ok: true, status: 204, json: async () => null }
    }),
  )
  const first = saveLayout(board(1))
  const second = saveLayout(board(2))
  const read = loadLayout(LIBRARY, GROUP)
  await new Promise((done) => setTimeout(done, 10))
  expect(sent).toEqual(['PUT 1'])
  release()
  await Promise.all([first, second])
  expect((await read).widgets).toHaveLength(2)
  expect(sent).toEqual(['PUT 1', 'PUT 2', 'GET'])
})
