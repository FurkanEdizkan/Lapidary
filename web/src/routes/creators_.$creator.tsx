import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { homeLibrary } from '../lib/session'
import { strings } from '../lib/strings'
import { HEADLINE, HINT, LEAD, QUIET, SECTION, SECTION_TITLE, STANDING } from '../components/Page'
import { AppFrame } from '../components/AppFrame'
import { Dialog } from '../components/Dialog'
import { fetchCreator, fetchCreators, mergeCreator, renameCreator } from '../lib/creators'
import type { Creator, LibraryId } from '../lib/types'

const CONTROL =
  'mt-0.5 block w-full rounded-[var(--radius-ctl)] border border-[var(--color-edge)] bg-[var(--color-raised)] px-2 py-1 text-sm'

/**
 * One creator (C2): its name, the other ways it is written, the sites its models came from, and the way to its models.
 * Rename and "Merge into…" are here because this is where a person sees that two names are one maker.
 *
 * `creators_.` for the reason `tags_.$tag` gives. `library` rides along so the way back and "Show the models" land in
 * the library a person came from; the creator itself is theirs in every library.
 */
export const Route = createFileRoute('/creators_/$creator')({
  component: RouteComponent,
  validateSearch: (search: Record<string, unknown>): { library?: string } =>
    typeof search.library === 'string' && search.library.length > 0 ? { library: search.library } : {},
})

function RouteComponent() {
  const { creator } = Route.useParams()
  const { library } = Route.useSearch()
  return <CreatorPage id={creator} library={(library as LibraryId | undefined) ?? homeLibrary()} />
}

export function CreatorPage({ id, library }: { id: string; library: LibraryId }) {
  const creator = useQuery({ queryKey: ['creator', id], queryFn: () => fetchCreator(id) })
  const here = library === homeLibrary() ? {} : { library }
  return (
    <AppFrame current="creators" library={library} skipTo={{ href: '#creator', label: strings.creators.heading }}>
      <title>{creator.data ? strings.creators.creatorTitle(creator.data.name) : strings.creators.title}</title>
      <div id="creator" tabIndex={-1} className="min-w-0 flex-1">
        <Link
          to="/creators"
          search={here}
          className="ease-mechanical text-xs text-[var(--color-muted)] duration-[var(--duration-fast)] hover:text-[var(--color-bright)]"
        >
          {strings.creators.back}
        </Link>
        {creator.isError ? (
          <p role="alert" className="mt-6 max-w-[70ch] text-sm text-[var(--color-muted)]">
            {strings.creators.failed}
          </p>
        ) : creator.data === undefined ? (
          <p role="status" className="mt-6 text-sm text-[var(--color-muted)]">
            {strings.creators.loading}
          </p>
        ) : creator.data === null ? (
          <p className="mt-6 max-w-[70ch] text-sm text-[var(--color-dim)]">{strings.creators.gone}</p>
        ) : (
          <Found creator={creator.data} library={library} />
        )}
      </div>
    </AppFrame>
  )
}

function Found({ creator, library }: { creator: Creator; library: LibraryId }) {
  const [renaming, setRenaming] = useState(false)
  const [merging, setMerging] = useState(false)
  const others = creator.aliases.filter((alias) => alias !== creator.name.trim().toLowerCase())
  return (
    <>
      {renaming ? (
        <Rename creator={creator} onDone={() => setRenaming(false)} />
      ) : (
        <h2 className={`${HEADLINE} mt-2`}>{creator.name}</h2>
      )}
      <p className={LEAD}>{strings.creators.parts(creator.parts)}</p>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Link
          to="/"
          search={{ ...(library === homeLibrary() ? {} : { library }), creator: creator.id }}
          className={STANDING}
        >
          {strings.creators.showParts}
        </Link>
        {renaming ? null : (
          <button type="button" className={QUIET} onClick={() => setRenaming(true)}>
            {strings.creators.rename}
          </button>
        )}
        <button type="button" className={QUIET} onClick={() => setMerging(true)}>
          {strings.creators.merge}
        </button>
      </div>
      {others.length === 0 ? null : (
        <section className={SECTION}>
          <h3 className={SECTION_TITLE}>{strings.creators.aliases}</h3>
          <ul role="list" className="mt-2 flex flex-wrap gap-2 text-sm">
            {others.map((alias) => (
              <li key={alias} className="rounded-sm bg-[var(--color-raised)] px-2 py-0.5">
                {alias}
              </li>
            ))}
          </ul>
        </section>
      )}
      {creator.sites.length === 0 ? null : (
        <section className={SECTION}>
          <h3 className={SECTION_TITLE}>{strings.creators.sites}</h3>
          <ul role="list" className="mt-2 flex flex-wrap gap-2 text-sm">
            {creator.sites.map((site) => (
              <li key={site} className="rounded-sm bg-[var(--color-raised)] px-2 py-0.5">
                {site}
              </li>
            ))}
          </ul>
        </section>
      )}
      {merging ? <Merge creator={creator} library={library} onClose={() => setMerging(false)} /> : null}
    </>
  )
}

/** Everything a creator's name is shown in: its page, the index, the facets, the grid's cards, a part's page. */
function invalidateCreators(queryClient: ReturnType<typeof useQueryClient>) {
  // A merge rewrites the saved filters that named the merged creator, too.
  for (const key of ['creator', 'creators', 'facets', 'parts', 'part', 'dashboard', 'savedFilters']) {
    void queryClient.invalidateQueries({ queryKey: [key] })
  }
}

function Rename({ creator, onDone }: { creator: Creator; onDone: () => void }) {
  const queryClient = useQueryClient()
  const [name, setName] = useState(creator.name)
  const [said, setSaid] = useState<string | null>(null)
  const save = useMutation({
    mutationFn: () => renameCreator(creator.id, name),
    onSuccess: (answer) => {
      if (answer.kind === 'saved') {
        invalidateCreators(queryClient)
        onDone()
      } else {
        setSaid(answer.kind === 'taken' ? strings.creators.taken : strings.creators.renameRefused)
      }
    },
    onError: () => setSaid(strings.creators.renameFailed),
  })
  return (
    <form
      className="mt-2 flex max-w-md flex-col gap-2"
      onSubmit={(event) => {
        event.preventDefault()
        setSaid(null)
        save.mutate()
      }}
    >
      <label className="text-xs text-[var(--color-muted)]">
        {strings.creators.renameLabel}
        <input value={name} onChange={(event) => setName(event.target.value)} maxLength={120} autoFocus className={CONTROL} />
      </label>
      {said === null ? null : (
        <p role="alert" className={HINT}>
          {said}
        </p>
      )}
      <div className="flex gap-2">
        <button type="submit" className={STANDING} disabled={save.isPending}>
          {strings.creators.save}
        </button>
        <button type="button" className={QUIET} onClick={onDone}>
          {strings.creators.cancel}
        </button>
      </div>
    </form>
  )
}

function Merge({ creator, library, onClose }: { creator: Creator; library: LibraryId; onClose: () => void }) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  // Every one of the person's creators, those with nothing in this library too: a merge is across libraries.
  const all = useQuery({ queryKey: ['creators', library], queryFn: () => fetchCreators(library) })
  const choices = (all.data ?? [])
    .filter(({ id }) => id !== creator.id)
    .sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }))
  // Nothing chosen until the person chooses: a merge has no undo, and the first name A to Z is nobody's answer.
  const [into, setInto] = useState<string>('')
  const [said, setSaid] = useState<string | null>(null)
  const chosen = into === '' ? undefined : into
  const merge = useMutation({
    mutationFn: (target: string) => mergeCreator(creator.id, target),
    onSuccess: (merged, target) => {
      if (!merged) {
        setSaid(strings.creators.mergeGone)
        return
      }
      invalidateCreators(queryClient)
      onClose()
      // The merged creator is gone; its page would only say so.
      void navigate({
        to: '/creators/$creator',
        params: { creator: target },
        search: library === homeLibrary() ? {} : { library },
        replace: true,
      })
    },
    onError: () => setSaid(strings.creators.mergeFailed),
  })
  return (
    <Dialog title={strings.creators.mergeTitle(creator.name)} onClose={onClose}>
      <p className="text-sm text-[var(--color-dim)]">{strings.creators.mergeLead(creator.name)}</p>
      {all.data !== undefined && choices.length === 0 ? (
        <p className={`${HINT} mt-4`}>{strings.creators.mergeNone}</p>
      ) : (
        <form
          className="mt-4 flex flex-col gap-3"
          onSubmit={(event) => {
            event.preventDefault()
            setSaid(null)
            if (chosen !== undefined) merge.mutate(chosen)
          }}
        >
          <label className="text-xs text-[var(--color-muted)]">
            {strings.creators.mergeInto}
            <select value={into} onChange={(event) => setInto(event.target.value)} className={CONTROL}>
              <option value="" disabled>
                {strings.creators.mergeChoose}
              </option>
              {choices.map(({ id, name }) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          {said === null ? null : (
            <p role="alert" className={HINT}>
              {said}
            </p>
          )}
          <div className="flex gap-2">
            <button type="submit" className={STANDING} disabled={merge.isPending || chosen === undefined}>
              {strings.creators.mergeConfirm}
            </button>
            <button type="button" className={QUIET} onClick={onClose}>
              {strings.creators.cancel}
            </button>
          </div>
        </form>
      )}
    </Dialog>
  )
}
