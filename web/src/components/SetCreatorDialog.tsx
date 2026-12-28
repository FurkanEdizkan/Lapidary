import { useState } from 'react'
import { strings } from '../lib/strings'
import { DIALOG_FOOT, DIALOG_QUIET, Dialog } from './Dialog'
import { LEAD, STANDING } from './Page'

/**
 * Who made the selected parts (C1): one name for all of them. Never a way to clear them: an empty name could wipe what
 * was typed on hundreds of parts with one stray Enter, so clearing is the part page's, one part at a time.
 */
export function SetCreatorDialog({
  count,
  onSet,
  onCancel,
}: {
  count: number
  onSet: (name: string) => void
  onCancel: () => void
}) {
  const [name, setName] = useState('')
  const trimmed = name.trim()
  return (
    <Dialog title={strings.creator.setTitle(count)} onClose={onCancel}>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          if (trimmed !== '') onSet(trimmed)
        }}
      >
        <p className={LEAD}>{strings.creator.setLead}</p>
        <input
          value={name}
          maxLength={120}
          onChange={(event) => setName(event.target.value)}
          aria-label={strings.creator.label}
          placeholder={strings.creator.placeholder}
          autoFocus
          className="mt-4 w-full rounded-[var(--radius-ctl)] border border-[var(--color-edge)] bg-[var(--color-raised)] px-2 py-1.5 text-sm text-[var(--color-text)]"
        />
        <div className={DIALOG_FOOT}>
          <button type="button" onClick={onCancel} className={DIALOG_QUIET}>
            {strings.folders.cancel}
          </button>
          <button type="submit" disabled={trimmed === ''} className={trimmed === '' ? DIALOG_QUIET : STANDING}>
            {strings.creator.set}
          </button>
        </div>
      </form>
    </Dialog>
  )
}
