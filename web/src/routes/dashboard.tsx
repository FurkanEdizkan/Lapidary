import { createFileRoute } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { homeLibrary } from '../lib/session'
import {
  byKey,
  libraryOf,
  loadLayout,
  requestOf,
  resolve,
  saveLayout,
  type StoredLayout,
} from '../lib/dashboard'
import { useAppEvents } from '../lib/events'
import { strings } from '../lib/strings'
import type { LibraryId, WidgetRequest, WidgetResult } from '../lib/types'
import { AppFrame } from '../components/AppFrame'
import { HEADLINE, LEAD, SCOPE, SECTION, STANDING } from '../components/Page'
import { AddGroup, AddWidget } from '../components/dashboard/AddWidget'
import { Board, settleAll } from '../components/dashboard/Board'

/**
 * The dashboard: what every library holds, in one request.
 *
 * **One request, and the whole design turns on it.** Twelve widgets on a page, one
 * `POST /api/dashboard/resolve`, and the answer carries a result per key — `ok`, `timedOut` or
 * `failed` — so a slow key says so in its own panel while the other eleven render. There is no
 * per-widget endpoint and there is no polling: `FEATURES.md` §8 calls per-widget polling a
 * self-inflicted DoS, and at twelve panels it would be one. A test under
 * `components/dashboard/` fails if `refetchInterval` appears anywhere in this feature.
 *
 * What keeps the page current instead is `GET /api/events` (`lib/events.ts`): the server says
 * which library changed, and this route asks again **for that library's keys only, in one
 * call, at most once a second**. A resync — a reconnect, or a subscriber the hub could not keep
 * up with — asks for everything, once.
 *
 * **The arrangement is the person's** (H5): read from their account once a visit, the default until they change
 * something, and kept on their account with every change. A random tile holds still for the visit.
 */
export const Route = createFileRoute('/dashboard')({
  component: RouteComponent,
  /*
    The library travels in the URL as it does on the grid — but only as
    the *first offer* to the Add form. Every widget stores the library it is
    about, so a dashboard is about as many libraries as somebody put on it, and this parameter
    changes nothing already on the page.
  */
  validateSearch: (search: Record<string, unknown>): { library?: string } =>
    typeof search.library === 'string' ? { library: search.library } : {},
})

function RouteComponent() {
  const { library } = Route.useSearch()
  return <DashboardPage library={(library as LibraryId | undefined) ?? homeLibrary()} />
}

export function DashboardPage({ library }: { library: LibraryId }) {
  /*
    The layout, asked for once a visit and drawn only from this visit's answer: one cached from an earlier visit
    predates that visit's changes, so it is not kept at all (`gcTime: 0`) and a failed read says so rather than
    drawing it. The board then holds the layout as state, so nothing arriving later replaces one somebody is in the
    middle of dragging.
  */
  const loaded = useQuery({
    queryKey: ['dashboard', 'layout'],
    queryFn: () => loadLayout(homeLibrary(), strings.dashboard.defaultGroup),
    refetchOnMount: 'always',
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    gcTime: 0,
    retry: false,
  })
  if (loaded.isFetchedAfterMount && loaded.data !== undefined) {
    return <Arranged library={library} initial={loaded.data} />
  }
  return (
    <AppFrame current="dashboard" library={library} skipTo={{ href: '#dashboard', label: strings.dashboard.title }}>
      <title>{strings.titles.dashboard}</title>
      <div id="dashboard">
        <h2 className={HEADLINE}>{strings.dashboard.title}</h2>
        <p className={LEAD}>{strings.dashboard.lead}</p>
        {loaded.isError ? (
          <section className={SECTION}>
            <p role="alert" className="max-w-[70ch] text-sm text-[var(--color-dim)]">
              {strings.dashboard.loadFailed}
            </p>
            <button type="button" className={`${STANDING} mt-4`} onClick={() => void loaded.refetch()}>
              {strings.dashboard.retry}
            </button>
          </section>
        ) : (
          <p className="mt-6 text-xs text-[var(--color-muted)]">{strings.dashboard.loading}</p>
        )}
      </div>
    </AppFrame>
  )
}

function Arranged({ library, initial }: { library: LibraryId; initial: StoredLayout }) {
  const [layout, setLayout] = useState<StoredLayout>(initial)
  const [unsaved, setUnsaved] = useState(false)

  /**
   * The page's one request.
   *
   * The key is constant — `['dashboard', 'resolve']` — and that is the point: a key carrying
   * positions or groups would re-resolve twelve widgets every time somebody nudged one. Adding
   * a widget or changing its settings asks for that key alone, below.
   *
   * `staleTime: Infinity` and no refetch on focus, because the event stream is what keeps this
   * current. Without them, every return to the tab would cost a second resolve of everything —
   * polling by another name, on a schedule set by how often somebody looks at the window.
   *
   * `refetchOnMount: 'always'` is the one exception, and it is not a timer: the `QueryClient` is
   * shared across the whole application and holds this key for five minutes after the page is
   * left. Coming back inside that window would otherwise show the *previous* visit's answer with
   * no request at all — and a widget added during that visit would sit on "Loading" for ever,
   * because its result only ever lived in `later`, which is component state. So each arrival asks
   * once, for the layout as it is now, and the values already cached stay on screen meanwhile.
   */
  const asked = useQuery({
    queryKey: ['dashboard', 'resolve'],
    queryFn: () => resolve(layout.widgets.map(requestOf)),
    // 0 keys is a 422, so an empty dashboard asks nothing at all.
    enabled: layout.widgets.length > 0,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnMount: 'always',
    retry: false,
  })

  /**
   * Later answers, over the first ones.
   *
   * A retry, a new widget and an event all resolve *some* keys, so their results are merged on
   * top of the first load's rather than replacing it — which is what a second `useQuery` per
   * widget would amount to.
   */
  const [later, setLater] = useState<Map<string, WidgetResult>>(new Map())
  const results = useMemo(
    () => new Map<string, WidgetResult>([...byKey(asked.data), ...later]),
    [asked.data, later],
  )

  /** Ask again for some of the keys, in one call. Never on a timer — see the module comment. */
  const askFor = (requests: readonly WidgetRequest[]) => {
    if (requests.length === 0) return
    void resolve(requests)
      .then((answer) => {
        setLater((before) => new Map([...before, ...byKey(answer)]))
      })
      .catch(() => {
        /*
          The widgets keep what they were showing. This is a re-ask of keys that already
          answered — an api that has just gone away is a reason to leave the last true figures
          on screen, not to blank eleven panels that were right a second ago. The first load's
          failure is the one that gets a message, below.
        */
      })
  }

  /**
   * A change to the arrangement: settled, kept on the account, and any widget that is new or
   * newly configured asked for.
   *
   * Every writer goes through here, which is why none of them works out a row: `settleAll` is
   * the one normaliser, so an added widget can say "last, wherever that is" and mean it.
   */
  const save = (next: StoredLayout) => {
    const settled = settleAll(next)
    setLayout(settled)
    saveLayout(settled).then(
      () => setUnsaved(false),
      () => setUnsaved(true),
    )
    /*
      Nothing to ask for when the board was empty **and nothing has ever answered**. The query is
      disabled with no widgets and becomes enabled by this same change, which resolves the whole
      layout by itself — so asking here as well would make the very first widget somebody adds cost
      two requests, which is the one number this page is about.

      Both halves are needed. Somebody who removes every widget and then adds one has an empty
      layout *and* a cached answer under this key, and a cached query that is not stale
      (`staleTime: Infinity`) does not refetch when it is re-enabled. Without `asked.data`, the new
      widget would draw the removed one's figures under its own heading — the same reason its key
      is taken from what the cache holds as well as from the layout.
    */
    if (layout.widgets.length === 0 && asked.data === undefined) return
    askFor(
      settled.widgets
        .filter((widget) => {
          const before = layout.widgets.find((entry) => entry.key === widget.key)
          return before === undefined || JSON.stringify(before.widget) !== JSON.stringify(widget.widget)
        })
        .map(requestOf),
    )
  }

  /*
    The server said something changed. Only that library's keys are asked for — plus every
    widget about the whole store, because a part added to any library moves those figures and
    there is no notification that says "the installation changed". One call for the lot.
  */
  // A random tile holds still for the visit (H5): asked again on every change anywhere in its library, it would
  // reshuffle under somebody reading it.
  const stillForTheVisit = layout.widgets.filter((widget) => widget.widget.kind !== 'random')
  useAppEvents(
    (libraries) => {
      askFor(
        stillForTheVisit
          .filter((widget) => {
            const of = libraryOf(widget.widget)
            return of === null || libraries.has(of)
          })
          .map(requestOf),
      )
    },
    () => askFor(stillForTheVisit.map(requestOf)),
  )

  /*
    Keys already spoken for: the ones on the board, and the ones the answer still holds. A key handed out twice inside
    one page would show the removed widget's cached result.
  */
  const taken = [...layout.widgets.map((widget) => widget.key), ...results.keys()]
  const empty = layout.widgets.length === 0
  return (
    <AppFrame
      current="dashboard"
      library={library}
      skipTo={{ href: '#dashboard', label: strings.dashboard.title }}
      /*
        In the header only once the board has something on it. An empty board carries its own Add a widget, standing,
        where the eye already is (A17's audit found it 1200px away), and one page has one of it.
      */
      actions={empty ? undefined : <AddWidget layout={layout} onLayout={save} library={library} taken={taken} />}
    >
      {/* Rendered, not assigned: React 19 hoists it, so the route that owns the page owns its title. */}
      <title>{strings.titles.dashboard}</title>
      {/*
        No reading measure on the board. The prose above it keeps one — `LEAD` is capped at 70ch
        — but a twelve-column grid inside a `max-w-3xl` would use the left 800px of a 1440
        window and wrap every heading inside it, which is exactly what the rig found on the
        page the duplicates queue used to be.
      */}
      <div id="dashboard">
        <h2 className={HEADLINE}>{strings.dashboard.title}</h2>
        <p className={LEAD}>{strings.dashboard.lead}</p>
        {empty ? (
          <section className={SECTION} aria-labelledby="dashboard-empty">
            <h3 id="dashboard-empty" className={SCOPE}>
              {strings.dashboard.empty}
            </h3>
            <p className={LEAD}>{strings.dashboard.emptyLead}</p>
            <div className="mt-5">
              <AddWidget layout={layout} onLayout={save} library={library} taken={taken} standing />
            </div>
          </section>
        ) : asked.isError ? (
          <section className={SECTION}>
            <p role="alert" className="max-w-[70ch] text-sm text-[var(--color-dim)]">
              {strings.dashboard.loadFailed}
            </p>
            <button type="button" className={`${STANDING} mt-4`} onClick={() => void asked.refetch()}>
              {strings.dashboard.retry}
            </button>
          </section>
        ) : (
          <Board layout={layout} onLayout={save} results={results} onRetry={(key) => {
            const widget = layout.widgets.find((entry) => entry.key === key)
            if (widget !== undefined) askFor([requestOf(widget)])
          }} />
        )}
        {empty ? null : <AddGroup layout={layout} onLayout={save} />}
        {unsaved ? (
          <p role="alert" className="mt-6 max-w-[70ch] text-sm text-[var(--color-dim)]">
            {strings.dashboard.saveFailed}
          </p>
        ) : null}
        {/* A note about the whole page, after it: Graphite at 12px, not a second lead (A17's audit). */}
        <p className="mt-10 max-w-[70ch] text-xs text-[var(--color-muted)]">{strings.dashboard.perAccount}</p>
      </div>
    </AppFrame>
  )
}
