import { useEffect, useRef, useState } from 'react'
import { Button } from './ui/button'
import {
  CANCEL_BUTTON,
  CONFIRM_DELETE_BUTTON,
  CONFIRM_DELETE_TITLE,
  DEACTIVATE_BUTTON,
  DELETE_BUTTON,
  DELETE_DIALOG_DEACTIVATE_HINT,
  DELETE_DIALOG_TITLE,
  SIMPLE_DELETE_TITLE,
  confirmDeleteBody,
  confirmDeletePrompt,
  deleteDialogBody,
  simpleDeleteBody,
} from '@/lib/user-admin-copy'

type Props = {
  username: string
  // How many contact pages this user created. 0 → plain confirmation; > 0 →
  // warning + deactivate alternative + type-to-confirm before delete.
  pageCount: number
  busy: boolean
  error: string | null
  onDeactivate: () => void
  onConfirmDelete: () => void
  onClose: () => void
}

function WarningTriangle({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" />
      <line x1="12" y1="9" x2="12" y2="13" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  )
}

// Confirmation dialog for removing a user. When the user owns contact pages we
// explain the destructive consequence in plain Hebrew, offer a non-destructive
// "deactivate" alternative, and gate the actual delete behind a type-the-name
// step (GitHub/Vercel style). With no contact pages it's a calm one-click
// confirm. Styled after SaveCollisionModal: light blurred backdrop, RTL,
// Escape-to-close, no toast library.
export function DeleteUserDialog({
  username,
  pageCount,
  busy,
  error,
  onDeactivate,
  onConfirmDelete,
  onClose,
}: Props) {
  const hasPages = pageCount > 0
  const [step, setStep] = useState<'choose' | 'confirm'>('choose')
  const [typed, setTyped] = useState('')
  const dialogRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    dialogRef.current?.focus()
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const onConfirmStep = step === 'confirm'
  const canDelete = typed.trim() === username && !busy

  return (
    <div
      role="presentation"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/20 px-4 backdrop-blur-sm"
      onClick={busy ? undefined : onClose}
    >
      <div
        ref={dialogRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-user-title"
        tabIndex={-1}
        className="w-full max-w-md rounded-xl border border-border bg-background p-5 shadow-2xl outline-none"
        dir="rtl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-600 dark:bg-red-950/40 dark:text-red-300">
            <WarningTriangle className="size-5" />
          </span>
          <div className="flex-1">
            <h2
              id="delete-user-title"
              className="text-base font-semibold text-foreground"
            >
              {!hasPages
                ? SIMPLE_DELETE_TITLE
                : onConfirmStep
                  ? CONFIRM_DELETE_TITLE
                  : DELETE_DIALOG_TITLE}
            </h2>

            {!hasPages ? (
              <p className="mt-1.5 text-sm text-foreground/90">
                {simpleDeleteBody(username)}
              </p>
            ) : onConfirmStep ? (
              <div className="mt-1.5 space-y-2">
                <p className="text-sm text-foreground/90">
                  {confirmDeleteBody(pageCount)}
                </p>
                <label className="block text-xs text-muted-foreground">
                  {confirmDeletePrompt(username)}
                </label>
                <input
                  autoFocus
                  value={typed}
                  onChange={(e) => setTyped(e.target.value)}
                  dir="ltr"
                  autoComplete="off"
                  className="w-full rounded-md border border-destructive/40 bg-white px-3 py-2 text-sm outline-none focus:border-destructive"
                  placeholder={username}
                />
              </div>
            ) : (
              <div className="mt-1.5 space-y-2">
                <p className="text-sm text-foreground/90">
                  {deleteDialogBody(username, pageCount)}
                </p>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {DELETE_DIALOG_DEACTIVATE_HINT}
                </p>
              </div>
            )}

            {error && (
              <p role="alert" className="mt-3 text-sm text-destructive">
                {error}
              </p>
            )}
          </div>
        </div>

        <div className="mt-5 flex flex-wrap justify-start gap-2">
          {!hasPages ? (
            <>
              <Button
                variant="destructive"
                onClick={onConfirmDelete}
                disabled={busy}
              >
                {busy ? '...מוחק' : DELETE_BUTTON}
              </Button>
              <Button variant="outline" onClick={onClose} disabled={busy}>
                {CANCEL_BUTTON}
              </Button>
            </>
          ) : onConfirmStep ? (
            <>
              <Button
                variant="destructive"
                onClick={onConfirmDelete}
                disabled={!canDelete}
              >
                {busy ? '...מוחק' : CONFIRM_DELETE_BUTTON}
              </Button>
              <Button
                variant="outline"
                onClick={onClose}
                disabled={busy}
              >
                {CANCEL_BUTTON}
              </Button>
            </>
          ) : (
            <>
              <Button onClick={onDeactivate} disabled={busy}>
                {busy ? '...משבית' : DEACTIVATE_BUTTON}
              </Button>
              <Button
                variant="destructive"
                onClick={() => setStep('confirm')}
                disabled={busy}
              >
                {DELETE_BUTTON}
              </Button>
              <Button variant="outline" onClick={onClose} disabled={busy}>
                {CANCEL_BUTTON}
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
