'use client'

import { useEffect, useRef } from 'react'
import { actionButton } from './action-button'

type ConfirmDialogProps = {
  open: boolean
  title: string
  description: string
  confirmLabel: string
  cancelLabel?: string
  destructive?: boolean
  onConfirm: () => void
  onCancel: () => void
}

/** Native <dialog> gives focus trapping, Escape-to-close and inert background for free. */
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = 'Cancel',
  destructive,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault()
        onCancel()
      }}
      aria-labelledby="confirm-title"
      aria-describedby="confirm-desc"
      className="m-auto w-[calc(100%-2.5rem)] max-w-sm rounded-3xl border border-border bg-card p-6 text-card-foreground backdrop:bg-background/80 backdrop:backdrop-blur-sm"
    >
      <h2 id="confirm-title" className="text-lg font-bold">
        {title}
      </h2>
      <p id="confirm-desc" className="mt-2 text-sm leading-relaxed text-muted-foreground">
        {description}
      </p>
      <div className="mt-6 flex flex-col gap-2.5">
        <button type="button" onClick={onConfirm} className={actionButton(destructive ? 'sos' : 'primary')}>
          {confirmLabel}
        </button>
        <button type="button" onClick={onCancel} className={actionButton('secondary')} autoFocus>
          {cancelLabel}
        </button>
      </div>
    </dialog>
  )
}
