import { Trash2 } from 'lucide-react'
import { useEffect } from 'react'

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Delete',
  busy = false,
  onConfirm,
  onCancel,
}: {
  open: boolean
  title: string
  message: string
  confirmLabel?: string
  busy?: boolean
  onConfirm: () => void
  onCancel: () => void
}) {
  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !busy) onCancel()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open, busy, onCancel])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-[70] grid place-items-center bg-ink/50 p-5 backdrop-blur-sm"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !busy) onCancel()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        className="paper-card w-full max-w-md animate-pop p-6 sm:p-7"
      >
        <span className="grid size-11 place-items-center rounded-full bg-[#f6dfd8] text-[#a53625]">
          <Trash2 className="size-5" />
        </span>
        <h2 id="confirm-title" className="mt-4 font-serif text-[30px] leading-none text-ink">
          {title}
        </h2>
        <p className="mt-3 text-sm leading-6 text-ink-2">{message}</p>
        <div className="mt-6 flex justify-end gap-2.5">
          <button type="button" className="btn btn-soft" onClick={onCancel} disabled={busy} autoFocus>
            Keep it
          </button>
          <button type="button" className="btn btn-danger" onClick={onConfirm} disabled={busy}>
            {busy ? 'Deleting…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
