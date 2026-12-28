import type { Creator, CreatorCount, LibraryId, MergeCreator, RenameCreator } from './types'
import { RefusedError, refusalReason } from './api'

/**
 * The creators' reads and writes (C2): a library's creators, one creator's page, rename and merge. Its own module for
 * the reason `lib/tags.ts` is. A creator is its owner's, in every library they have; the index counts one library.
 */

/** Every creator of the library's owner, with how many of this library's models each made. */
export async function fetchCreators(library: LibraryId): Promise<CreatorCount[]> {
  const response = await fetch(`/api/libraries/${encodeURIComponent(library)}/creators`)
  if (!response.ok) {
    throw new RefusedError(`creator index returned ${response.status}`, await refusalReason(response))
  }
  const body: unknown = await response.json()
  if (!Array.isArray(body)) throw new RefusedError('creator index answered without a list', undefined)
  return body as CreatorCount[]
}

/** One creator. A creator that is not the person's, or is gone, is `null`: the same 404 either way. */
export async function fetchCreator(id: string): Promise<Creator | null> {
  const response = await fetch(`/api/creators/${encodeURIComponent(id)}`)
  if (response.status === 404) return null
  if (!response.ok) throw new RefusedError(`creator returned ${response.status}`, await refusalReason(response))
  return (await response.json()) as Creator
}

/** A rename: done, with the creator as kept; or the name is another creator's, which is a merge; or refused. */
export type Renamed = { kind: 'saved'; creator: Creator } | { kind: 'taken'; creator: string } | { kind: 'refused' }

export async function renameCreator(id: string, name: string): Promise<Renamed> {
  const response = await fetch(`/api/creators/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ name } satisfies RenameCreator),
  })
  if (response.ok) return { kind: 'saved', creator: (await response.json()) as Creator }
  if (response.status === 409) {
    const body = (await response.json()) as { creator?: unknown }
    if (typeof body.creator === 'string') return { kind: 'taken', creator: body.creator }
  }
  if (response.status >= 400 && response.status < 500) return { kind: 'refused' }
  throw new RefusedError(`rename returned ${response.status}`, await refusalReason(response))
}

/** Fold `id` into `into`. `false` for a creator that is not the person's or is gone. */
export async function mergeCreator(id: string, into: string): Promise<boolean> {
  const response = await fetch(`/api/creators/${encodeURIComponent(id)}/merge`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ into } satisfies MergeCreator),
  })
  if (response.ok) return true
  if (response.status === 404) return false
  throw new RefusedError(`merge returned ${response.status}`, await refusalReason(response))
}
