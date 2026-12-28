import { createFileRoute, Link } from '@tanstack/react-router'
import { useQuery } from '@tanstack/react-query'
import { homeLibrary } from '../lib/session'
import { strings } from '../lib/strings'
import { HEADLINE, LEAD, STANDING } from '../components/Page'
import { AppFrame } from '../components/AppFrame'
import { LETTER_JUMP_AT, OTHER_INITIAL, byCount, byInitial, letterId } from '../lib/tags'
import { fetchCreators } from '../lib/creators'
import type { LibraryId } from '../lib/types'

/**
 * Who made the models in one library (C2), by how many they made or A to Z: `/tags`'s page for creators, and read the
 * same way. A creator is the person's in every library; this counts one, and lists only those with a model in it.
 */
export const Route = createFileRoute('/creators')({
  component: RouteComponent,
  validateSearch: (search: Record<string, unknown>): { library?: string; order?: 'name' } => ({
    ...(typeof search.library === 'string' && search.library.length > 0 ? { library: search.library } : {}),
    ...(search.order === 'name' ? { order: 'name' as const } : {}),
  }),
})

function RouteComponent() {
  const { library, order } = Route.useSearch()
  return <CreatorsPage library={(library as LibraryId | undefined) ?? homeLibrary()} order={order} />
}

/** A creator as the list helpers read it: its name as `value`, for `byCount` and `byInitial`. */
type Row = { id: string; value: string; count: number }

export function CreatorsPage({ library, order }: { library: LibraryId; order?: 'name' }) {
  const creators = useQuery({ queryKey: ['creators', library], queryFn: () => fetchCreators(library) })
  const rows: Row[] = (creators.data ?? [])
    .filter(({ count }) => count > 0)
    .map(({ id, name, count }) => ({ id, value: name, count }))
  const here = library === homeLibrary() ? {} : { library }
  const byLetter = order === 'name'
  return (
    <AppFrame current="creators" library={library} skipTo={{ href: '#creators', label: strings.creators.heading }}>
      <title>{strings.creators.title}</title>
      <div id="creators" tabIndex={-1} className="min-w-0 flex-1">
        <h2 className={HEADLINE}>{strings.creators.heading}</h2>
        <p className={LEAD}>{strings.creators.lead}</p>
        {creators.isError ? (
          <p role="alert" className="mt-6 max-w-[70ch] text-sm text-[var(--color-muted)]">
            {strings.creators.failed}
          </p>
        ) : creators.data === undefined ? (
          <p role="status" className="mt-6 text-sm text-[var(--color-muted)]">
            {strings.creators.loading}
          </p>
        ) : rows.length === 0 ? (
          <div className="mt-6 flex flex-col items-start gap-4">
            <p className="max-w-[70ch] text-sm text-[var(--color-dim)]">{strings.creators.none}</p>
            <Link to="/" search={here} className={STANDING}>
              {strings.creators.openModels}
            </Link>
          </div>
        ) : (
          <>
            <Order library={library} order={order} />
            {byLetter ? (
              <ByLetter library={library} rows={rows} />
            ) : (
              <div className="mt-3">
                <Rows library={library} rows={byCount(rows)} />
              </div>
            )}
          </>
        )}
      </div>
    </AppFrame>
  )
}

/** The two readings, as links: the order is in the URL, for the reason `/tags` gives. */
function Order({ library, order }: { library: LibraryId; order?: 'name' }) {
  const search = (next?: 'name') => ({
    ...(library === homeLibrary() ? {} : { library }),
    ...(next === undefined ? {} : { order: next }),
  })
  const quiet =
    'ease-mechanical rounded-[var(--radius-ctl)] px-2 py-1 text-xs text-[var(--color-muted)] duration-[var(--duration-fast)] hover:text-[var(--color-text)]'
  const here = `${quiet} bg-[var(--color-raised)] font-semibold text-[var(--color-bright)]`
  return (
    <div role="group" aria-label={strings.creators.order} className="mt-6 flex items-center gap-1">
      <Link
        to="/creators"
        search={search()}
        activeOptions={{ exact: true, includeSearch: true }}
        className={order === undefined ? here : quiet}
      >
        {strings.creators.byCount}
      </Link>
      <Link
        to="/creators"
        search={search('name')}
        activeOptions={{ exact: true, includeSearch: true }}
        className={order === 'name' ? here : quiet}
      >
        {strings.creators.byName}
      </Link>
    </div>
  )
}

/** A to Z in letter groups, with a jump bar once the list is long, as `/tags` draws it. */
function ByLetter({ library, rows }: { library: LibraryId; rows: readonly Row[] }) {
  const groups = byInitial(rows)
  return (
    <>
      {rows.length <= LETTER_JUMP_AT ? null : (
        <nav aria-label={strings.creators.jump} className="mt-4 flex flex-wrap gap-x-1 gap-y-0.5">
          {groups.map(({ initial }) => (
            <a
              key={initial}
              href={`#${letterId(initial)}`}
              className="ease-mechanical tabular min-h-6 min-w-6 rounded-sm px-1 text-center text-xs text-[var(--color-muted)] duration-[var(--duration-fast)] hover:bg-[var(--color-raised)] hover:text-[var(--color-bright)]"
            >
              {initial}
            </a>
          ))}
        </nav>
      )}
      {groups.map(({ initial, tags: group }) => (
        <section key={initial} aria-labelledby={letterId(initial)} className="mt-6">
          <h3
            id={letterId(initial)}
            className="mb-2 border-b border-[var(--color-border)] pb-1 text-xs font-medium tracking-wider text-[var(--color-muted)] uppercase"
          >
            {initial === OTHER_INITIAL ? strings.creators.otherInitial : initial}
          </h3>
          <Rows library={library} rows={group} />
        </section>
      ))}
    </>
  )
}

/** The creators, each a link to its page; the name and the count are the link's whole name, as on `/tags`. */
function Rows({ library, rows }: { library: LibraryId; rows: readonly Row[] }) {
  return (
    <ul role="list" className="grid grid-cols-[repeat(auto-fill,minmax(13rem,1fr))] gap-x-6 gap-y-0.5">
      {rows.map(({ id, value, count }) => (
        <li key={id}>
          <Link
            to="/creators/$creator"
            params={{ creator: id }}
            search={library === homeLibrary() ? {} : { library }}
            className="ease-mechanical flex min-h-7 items-baseline justify-between gap-3 rounded-sm px-2 text-sm duration-[var(--duration-fast)] hover:bg-[var(--color-raised)] hover:text-[var(--color-bright)]"
          >
            <span className="min-w-0 break-words">{value}</span>{' '}
            <span className="tabular flex-none text-xs text-[var(--color-muted)]">{strings.creators.models(count)}</span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
