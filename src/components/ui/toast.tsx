"use client"

import * as React from "react"
import { CheckCircle2, XCircle, AlertTriangle, Info, X } from "lucide-react"

export type ToastType = "success" | "error" | "warning" | "info"

export interface ToastMessage {
  id: string
  type: ToastType
  message: string
}

interface ToastContextType {
  toast: (type: ToastType, message: string) => void
  success: (message: string) => void
  error: (message: string) => void
  warning: (message: string) => void
  info: (message: string) => void
}

const ToastContext = React.createContext<ToastContextType | undefined>(undefined)

const DURATION_MS = 4000
const ERROR_DURATION_MS = 5000

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = React.useState<ToastMessage[]>([])

  const removeToast = React.useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const addToast = React.useCallback((type: ToastType, message: string) => {
    const id = typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : String(Date.now())
    setToasts((prev) => [...prev, { id, type, message }])
    setTimeout(() => removeToast(id), type === "error" ? ERROR_DURATION_MS : DURATION_MS)
  }, [removeToast])

  const contextValue = React.useMemo(() => ({
    toast: addToast,
    success: (msg: string) => addToast("success", msg),
    error: (msg: string) => addToast("error", msg),
    warning: (msg: string) => addToast("warning", msg),
    info: (msg: string) => addToast("info", msg),
  }), [addToast])

  return (
    <ToastContext.Provider value={contextValue}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-4 top-20 z-[200] flex flex-col gap-2 sm:left-auto sm:w-96"
      >
        {toasts.map((t) => (
          <ToastItem key={t.id} toast={t} onClose={() => removeToast(t.id)} />
        ))}
      </div>
    </ToastContext.Provider>
  )
}

const ICONS = {
  success: <CheckCircle2 className="size-6 shrink-0 fill-success text-paper" aria-hidden="true" />,
  error: <XCircle className="size-6 shrink-0 fill-danger text-paper" aria-hidden="true" />,
  warning: <AlertTriangle className="size-6 shrink-0 fill-warning text-ink" aria-hidden="true" />,
  info: <Info className="size-6 shrink-0 fill-cobalt text-paper" aria-hidden="true" />,
}

function ToastItem({ toast, onClose }: { toast: ToastMessage; onClose: () => void }) {
  return (
    <div
      role={toast.type === "error" ? "alert" : undefined}
      data-surface="ink"
      className="pointer-events-auto flex items-center gap-3 rounded-block bg-ink py-2 pl-4 pr-2 text-paper shadow-lg ring-1 ring-paper/20"
    >
      {ICONS[toast.type]}
      <p className="min-w-0 flex-1 break-words py-2 text-sm font-medium leading-snug">{toast.message}</p>
      <button
        type="button"
        onClick={onClose}
        aria-label="Fechar notificação"
        className="flex size-11 shrink-0 items-center justify-center rounded-full transition-colors duration-150 hover:bg-ink-raised"
      >
        <X className="size-5" aria-hidden="true" />
      </button>
    </div>
  )
}

export function useToast() {
  const context = React.useContext(ToastContext)
  if (!context) {
    throw new Error("useToast must be used within a ToastProvider")
  }
  return context
}
