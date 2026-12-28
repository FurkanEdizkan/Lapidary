import { useState } from 'react'
import { strings } from '../lib/strings'
import { DIALOG_FOOT, DIALOG_QUIET, Dialog } from './Dialog'
import { LEAD, STANDING } from './Page'

/** Who made the selected parts (C1): one name for all of them, or none to clear it. */
export function SetCreatorDialog({
  count,
  onSet,
  onCancel,
}: {
  count: number
  onSet: (name: string | null) => void
  onCancel: () => void
}) {
  const [name, setName] = useState('')
  const trimmed = name.trim()
  return (
    <Dialog title={strings.creator.setTitle(count)} onClose={onCancel}>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          onSet(trimmed === '' ? null : trimmed)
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
          <button type="submit" className={STANDING}>
            {strings.creator.set}
          </button>
        </div>
      </form>
    </Dialog>
  )
}
