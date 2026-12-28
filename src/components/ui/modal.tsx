"use client"

import * as React from "react"
import { createPortal } from "react-dom"
import { X } from "lucide-react"
import { cn } from "@/lib/utils"

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

const subscribeToNothing = () => () => {}

export interface ModalProps {
  isOpen: boolean
  onClose: () => void
  title?: string
  children: React.ReactNode
  className?: string
  role?: "dialog" | "alertdialog"
  "aria-describedby"?: string
}

export function Modal({
  isOpen,
  onClose,
  title,
  children,
  className,
  role = "dialog",
  "aria-describedby": describedBy,
}: ModalProps) {
  const dialogRef = React.useRef<HTMLDivElement>(null)
  const titleId = React.useId()
  const isClient = React.useSyncExternalStore(subscribeToNothing, () => true, () => false)

  const handleKeyDown = React.useEffectEvent((event: KeyboardEvent) => {
    const dialog = dialogRef.current
    const openDialogs = document.querySelectorAll('[aria-modal="true"]')
    if (!dialog || openDialogs[openDialogs.length - 1] !== dialog) return

    if (event.key === "Escape") {
      event.stopImmediatePropagation()
      onClose()
      return
    }

    if (event.key !== "Tab") return
    const focusable = [...dialog.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
      (element) => element.getClientRects().length > 0
    )
    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    const active = document.activeElement
    const isOutside = !dialog.contains(active) || active === dialog

    if (event.shiftKey && (isOutside || active === first)) {
      event.preventDefault()
      last?.focus()
    } else if (!event.shiftKey && ((isOutside && active !== dialog) || active === last)) {
      event.preventDefault()
      first?.focus()
    }
  })

  React.useEffect(() => {
    if (!isOpen) return

    const previousFocus = document.activeElement
    const previousOverflow = document.body.style.overflow
    const onKeyDown = (event: KeyboardEvent) => handleKeyDown(event)

    document.body.style.overflow = "hidden"
    document.addEventListener("keydown", onKeyDown)
    if (!dialogRef.current?.contains(previousFocus)) dialogRef.current?.focus()

    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener("keydown", onKeyDown)
      if (previousFocus instanceof HTMLElement) previousFocus.focus()
    }
  }, [isOpen])

  if (!isOpen || !isClient) return null

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-end justify-center sm:items-center sm:p-6">
      <div className="fixed inset-0 bg-ink/70" onClick={onClose} aria-hidden="true" />
      <div
        ref={dialogRef}
        role={role}
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        aria-label={title ? undefined : "Aviso"}
        aria-describedby={describedBy}
        tabIndex={-1}
        className={cn(
          "relative flex max-h-[92dvh] w-full max-w-lg flex-col rounded-t-block bg-paper text-ink outline-none sm:rounded-block",
          className
        )}
      >
        <div className="flex shrink-0 items-center justify-between gap-4 py-3 pl-6 pr-3">
          {title && (
            <h2 id={titleId} className="text-2xl leading-none">
              {title}
            </h2>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="ml-auto flex size-11 shrink-0 items-center justify-center rounded-full transition-colors duration-150 hover:bg-paper-dim"
          >
            <X className="size-6" aria-hidden="true" />
          </button>
        </div>
        {/* Focável para rolar pelo teclado quando o conteúdo não tem controles, como no QR code. */}
        <div tabIndex={0} className="min-h-0 overflow-y-auto px-6 pb-6 pt-2">
          {children}
        </div>
      </div>
    </div>,
    document.body
  )
}
