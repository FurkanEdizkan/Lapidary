import { fetchLibraries } from './api'
import type {
  DashboardLayout,
  LibraryId,
  ResolveRequest,
  ResolveResponse,
  Widget,
  WidgetRequest,
  WidgetResult,
} from './types'

/**
 * The dashboard's one request, and the layout each person keeps on their account (H5).
 *
 * Its own module rather than more of `lib/api.ts`: one feature, one vocabulary, and here a rule
 * that has to be kept in one place. **The
 * dashboard costs one request.** There is no per-widget endpoint and there is no polling —
 * `FEATURES.md` §8 calls per-widget polling a self-inflicted DoS, and with twelve widgets on a
 * page it would be one. Twelve widgets settle in one resolve; a key that ran out of time
 * offers the person a retry, and `lib/events.ts` re-resolves on the server saying something
 * changed. Neither is a timer. A test under `components/dashboard/` fails if
 * `refetchInterval` appears anywhere in this feature.
 *
 * **The layout is the person's** (H5), on their account through `/api/dashboard/layout`. Until then it was this
 * browser's, in `localStorage`, which gave two people on one browser each other's tiles; `loadLayout` moves such a
 * layout to the account once.
 */

/** Where a browser kept its layout before H5, versioned by shape as `phase-6.md` fixed it: v1. Read once, to move it. */
export const DASHBOARD_KEY = 'lapidary.dashboard'
export const DASHBOARD_VERSION = 1

/**
 * `ResolveRequest`'s own ceiling, restated here because this is the side that must not exceed
 * it: the route refuses a body of more than 32 keys **whole**, with a 422, so one widget too
 * many would blank the entire dashboard rather than itself. Adding is refused at 32 instead.
 */
export const MAX_WIDGETS = 32

/**
 * The largest `limit` any widget is offered.
 *
 * `phase-6.md` caps `recent` and `savedFilter` at 12 and G4 clamps to `1..=12`. G4 also settled
 * `facet`, which the design left open, at `1..=24` — and the form still offers 12 for it, which is
 * inside that and deliberate: twelve rows is already more than a widget four rows tall shows
 * without scrolling, and one ceiling a person can learn is better than two. It is one number if
 * anybody wants the other twelve.
 */
export const MAX_LIMIT = 12

/**
 * **A widget kind the web draws.** Every kind Rust offers, since R3 — `duplicates` was the one
 * exclusion, and it is gone from the Rust union too now that shape similarity is.
 *
 * Kept as its own name rather than collapsed into `Widget`: `registry` is a mapped type over it,
 * `widgetFrom` answers it, and the next kind the web cannot draw yet goes back in the `Exclude`
 * here rather than being left out of a table — which is what kept `registry[kind]` compiling.
 *
 * `widgetFrom` is the one gate on what `localStorage` holds: a saved layout naming a kind this
 * build does not know drops it, which is how a board saved with a `duplicates` widget still
 * loads, with its other widgets where they were.
 */
export type DrawnWidget = Widget

/** A named group of widgets: one titled `<section>` with its own grid. */
export type Group = { id: string; name: string }

/**
 * One widget as the layout stores it: what it is, where it sits, and which group it is in.
 *
 * `x`/`y`/`w`/`h` are `layout.ts`'s `Tile` by structure, deliberately without importing it —
 * the geometry module is pure and generic over anything carrying those four numbers, so
 * nothing here depends on it and it depends on nothing here.
 *
 * `libraryName` is a **snapshot taken when the widget was added**, and the only reason it is
 * stored is that no `WidgetValue` except `FilteredParts` names its library: two storage
 * widgets for two libraries would otherwise be two identical panels. It goes stale on a
 * rename, which is exactly what `FilteredParts.name` exists to avoid, and the honest trade is
 * that reading `/api/libraries` on load would cost the second request this page does not have.
 */
export type StoredWidget = {
  key: string
  widget: DrawnWidget
  group: string
  x: number
  y: number
  w: number
  h: number
  libraryName: string | null
}

export type StoredLayout = { version: number; groups: Group[]; widgets: StoredWidget[] }

/**
 * `POST /api/dashboard/resolve` — every widget on the page, in one call.
 *
 * Always 200 once the body is valid, so a non-`ok` response here is the body being refused
 * (422: no keys, more than 32, a repeated key) or the api being unreachable — never one
 * widget having failed, which arrives as that key's own `failed` result.
 */
export async function resolve(widgets: readonly WidgetRequest[]): Promise<ResolveResponse> {
  const body: ResolveRequest = { widgets: [...widgets] }
  const response = await fetch('/api/dashboard/resolve', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!response.ok) {
    throw new Error(`resolve returned ${response.status}`)
  }
  const answer = (await response.json()) as ResolveResponse
  // Cast, not validated — so the one field every widget reads is checked before `.find` on it
  // takes the whole page down. Same defence `fetchFolds` applies for the same reason.
  if (answer === null || typeof answer !== 'object' || !Array.isArray(answer.results)) {
    throw new Error('resolve answered something without a results list')
  }
  return answer
}

/** Each key's result, for a widget to look its own up by. */
export function byKey(response: ResolveResponse | undefined): Map<string, WidgetResult> {
  const results = new Map<string, WidgetResult>()
  for (const entry of response?.results ?? []) {
    if (entry !== null && typeof entry === 'object' && typeof entry.key === 'string') {
      results.set(entry.key, entry.result)
    }
  }
  return results
}

/**
 * Which library a widget is about, or `null` for the one that is about the whole installation.
 *
 * Exhaustive over the Rust union, so a kind added there fails `tsc` here as well as in the
 * registry. `lib/events.ts` reads this to re-resolve only the keys of the library that
 * changed.
 */
export function libraryOf(widget: DrawnWidget): LibraryId | null {
  switch (widget.kind) {
    case 'instanceStorage':
      return null
    case 'storage':
    case 'recent':
    case 'savedFilter':
    case 'facet':
    case 'queue':
    case 'random':
    case 'categories':
      return widget.library
  }
}

/** The request for one stored widget. */
export function requestOf(stored: StoredWidget): WidgetRequest {
  return { key: stored.key, widget: stored.widget }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function text(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null
}

function count(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.round(value) : fallback
}

const FACETS = ['format', 'material', 'tag', 'creator'] as const

/**
 * A widget's configuration, built field by field from something loose, or `null`.
 *
 * Both the reader of `localStorage` and the Add form go through it, and that is deliberate: the
 * form must not be able to build a widget the reader would throw away, and neither of them
 * should carry its own copy of "a saved filter needs a filter" or of the `limit` cap.
 *
 * `localStorage` is a trust boundary and this is the one that matters most on this page: the
 * resolve route refuses a body **whole**, so one widget carrying a `kind` the server does not
 * know, or a `limit` past the cap, would answer 422 for all twelve and leave the dashboard
 * blank with nothing to say. Anything unreadable is dropped here instead, where the rest of
 * the board still loads.
 *
 * A `switch` and not a table: it is exhaustive over `Widget['kind']`, so a kind added in Rust
 * fails to compile here until the web can store it.
 */
export function widgetFrom(raw: unknown): DrawnWidget | null {
  if (!isRecord(raw)) return null
  const library = text(raw.library)
  const kind = raw.kind
  switch (kind) {
    case 'instanceStorage':
      return { kind }
    case 'storage':
    case 'queue':
      return library === null ? null : { kind, library }
    case 'recent':
    case 'random':
    case 'categories':
      return library === null ? null : { kind, library, limit: clampLimit(raw.limit) }
    case 'savedFilter': {
      const filter = text(raw.filter)
      if (library === null || filter === null) return null
      return { kind, library, filter, limit: clampLimit(raw.limit) }
    }
    case 'facet': {
      const facet = FACETS.find((known) => known === raw.facet)
      if (library === null || facet === undefined) return null
      return { kind, library, facet, limit: clampLimit(raw.limit) }
    }
    default:
      return null
  }
}

/** 1 to {@link MAX_LIMIT}. A widget asking for more is corrected, not dropped. */
export function clampLimit(value: unknown): number {
  return Math.min(MAX_LIMIT, Math.max(1, count(value, MAX_LIMIT)))
}

/** The group every new dashboard starts with, and the one orphaned widgets fall back to. */
function firstGroup(name: string): Group {
  return { id: 'g1', name }
}

export function sanitise(raw: unknown, defaultGroupName: string): StoredLayout {
  const empty: StoredLayout = { version: DASHBOARD_VERSION, groups: [firstGroup(defaultGroupName)], widgets: [] }
  if (!isRecord(raw) || raw.version !== DASHBOARD_VERSION) return empty

  const groups: Group[] = []
  for (const entry of Array.isArray(raw.groups) ? raw.groups : []) {
    if (!isRecord(entry)) continue
    const id = text(entry.id)
    const name = text(entry.name)
    if (id === null || name === null || groups.some((group) => group.id === id)) continue
    groups.push({ id, name })
  }
  if (groups.length === 0) groups.push(firstGroup(defaultGroupName))
  const home = groups[0]?.id ?? 'g1'

  const widgets: StoredWidget[] = []
  for (const entry of Array.isArray(raw.widgets) ? raw.widgets : []) {
    if (!isRecord(entry) || widgets.length >= MAX_WIDGETS) continue
    const key = text(entry.key)
    const widget = widgetFrom(entry.widget)
    if (key === null || widget === null || widgets.some((stored) => stored.key === key)) continue
    widgets.push({
      key,
      widget,
      // A widget whose group was dropped goes to the first one rather than disappearing:
      // this is somebody's arrangement, and losing a panel silently is the worse failure.
      group: groups.some((group) => group.id === entry.group) ? String(entry.group) : home,
      x: count(entry.x, 0),
      y: count(entry.y, 0),
      w: count(entry.w, 4),
      h: count(entry.h, 2),
      libraryName: text(entry.libraryName),
    })
  }
  return { version: DASHBOARD_VERSION, groups, widgets }
}

/**
 * What somebody sees before they have arranged anything (H5): their library's newest parts, a few at random, its
 * categories, its tags, what it occupies and what the worker is doing with it. **Computed, never stored** until they
 * change something, so a later release can improve it for everybody who never touched theirs.
 */
export function defaultLayout(library: LibraryId, defaultGroupName: string): StoredLayout {
  const tile = (key: string, widget: DrawnWidget, x: number, y: number, w: number, h: number): StoredWidget => ({
    key,
    widget,
    group: 'g1',
    x,
    y,
    w,
    h,
    libraryName: null,
  })
  return {
    version: DASHBOARD_VERSION,
    groups: [firstGroup(defaultGroupName)],
    widgets: [
      tile('w1', { kind: 'recent', library, limit: MAX_LIMIT }, 0, 0, 4, 4),
      tile('w2', { kind: 'random', library, limit: 8 }, 4, 0, 4, 4),
      tile('w3', { kind: 'categories', library, limit: MAX_LIMIT }, 8, 0, 4, 4),
      tile('w4', { kind: 'facet', library, facet: 'tag', limit: MAX_LIMIT }, 0, 4, 4, 4),
      tile('w7', { kind: 'facet', library, facet: 'creator', limit: MAX_LIMIT }, 4, 4, 4, 4),
      tile('w5', { kind: 'storage', library }, 8, 4, 4, 2),
      tile('w6', { kind: 'queue', library }, 8, 6, 4, 2),
    ],
  }
}

/** `GET /api/dashboard/layout`: the person's kept layout as the server holds it, or `null` while they have none. */
async function fetchLayout(): Promise<unknown> {
  await saving
  const response = await fetch('/api/dashboard/layout')
  if (!response.ok) throw new Error(`the dashboard layout answered ${response.status}`)
  const answer = (await response.json()) as DashboardLayout | null
  return answer === null || typeof answer !== 'object' ? null : (answer.layout ?? null)
}

/** The saves sent so far, one after another, so an older arrangement can never land last and be the one kept. */
let saving: Promise<unknown> = Promise.resolve()

/** `PUT /api/dashboard/layout`: keeps the arrangement on the person's account, after every save before it. */
export function saveLayout(layout: StoredLayout): Promise<void> {
  const sent = saving.then(async () => {
    const response = await fetch('/api/dashboard/layout', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(layout),
    })
    if (!response.ok) throw new Error(`saving the dashboard layout answered ${response.status}`)
  })
  saving = sent.catch(() => undefined)
  return sent
}

/**
 * The arrangement this browser kept under `lapidary.dashboard` before H5, if it holds a version-1 layout. Every read
 * is wrapped: `localStorage` throws in a private window rather than coming back empty.
 */
function browserLayout(defaultGroupName: string): StoredLayout | null {
  try {
    const stored = window.localStorage.getItem(DASHBOARD_KEY)
    if (stored === null) return null
    const raw: unknown = JSON.parse(stored)
    return isRecord(raw) && raw.version === DASHBOARD_VERSION ? sanitise(raw, defaultGroupName) : null
  } catch {
    return null
  }
}

/**
 * The layout to draw, and how it came: the one the person keeps; else, once, the one this browser kept before
 * layouts were per person, moved to their account; else the default.
 *
 * The move drops every widget about a library that is not theirs, because two people shared this browser's one key
 * and the other's tiles would only say "No library with that id exists". When that leaves nothing about a library of
 * theirs, the arrangement is somebody else's: it stays in the browser for them and this person gets the default. The
 * browser's key is removed only after the server has kept the layout, so a move that failed is tried again next visit.
 */
export async function loadLayout(home: LibraryId, defaultGroupName: string): Promise<StoredLayout> {
  const kept = await fetchLayout()
  if (kept !== null) return sanitise(kept, defaultGroupName)
  const browser = browserLayout(defaultGroupName)
  if (browser === null) return defaultLayout(home, defaultGroupName)
  const theirs = new Set((await fetchLibraries()).map((library) => library.id))
  const moved: StoredLayout = {
    ...browser,
    widgets: browser.widgets.filter((stored) => {
      const library = libraryOf(stored.widget)
      return library === null || theirs.has(library)
    }),
  }
  const somebodyElses =
    moved.widgets.length < browser.widgets.length &&
    !moved.widgets.some((stored) => libraryOf(stored.widget) !== null)
  if (somebodyElses) return defaultLayout(home, defaultGroupName)
  try {
    await saveLayout(moved)
    window.localStorage.removeItem(DASHBOARD_KEY)
  } catch {
    // Kept in this browser for the next visit to try again; drawn now regardless.
  }
  return moved
}

/**
 * The next free widget key, and the next free group id.
 *
 * Counted rather than `crypto.randomUUID()`, which exists **only in a secure context**: an
 * air-gapped installation reached over plain `http://10.0.0.7:8080` — which is most of them —
 * has no `randomUUID`, and a dashboard that throws on Add on exactly the deployments this
 * product is for would be a poor trade for an identifier nobody sees.
 *
 * It only promises to avoid what it is *shown*, which is why the caller passes the keys the cached
 * answer still holds as well as the ones on the board. Given `['w1']` it answers `w2`; given `[]`
 * it answers `w1` again, and a page that had just removed `w1` would then draw its old result.
 */
export function nextKey(taken: readonly string[], prefix: string): string {
  const highest = taken.reduce((top, key) => {
    const match = new RegExp(`^${prefix}(\\d+)$`).exec(key)
    const number = match === null ? 0 : Number.parseInt(match[1] ?? '0', 10)
    return Math.max(top, number)
  }, 0)
  return `${prefix}${highest + 1}`
}
