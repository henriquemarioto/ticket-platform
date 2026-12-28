import * as React from "react"
import { AlertCircle } from "lucide-react"
import { cn } from "@/lib/utils"

interface FieldExtras {
  label?: string
  error?: string
}

const CONTROL =
  "w-full min-h-11 rounded-field border-2 border-ink/50 bg-paper-dim px-3 py-2 text-base text-ink transition-colors duration-150 placeholder:text-muted hover:border-ink focus-visible:border-ink focus-visible:outline-offset-0 disabled:cursor-not-allowed disabled:opacity-50"

const CONTROL_ERROR = "border-danger hover:border-danger"

function useField(id: string | undefined, error: string | undefined, describedBy: string | undefined) {
  const generatedId = React.useId()
  const fieldId = id ?? generatedId
  const errorId = `${fieldId}-error`
  return {
    errorId,
    control: {
      id: fieldId,
      "aria-invalid": error ? true : undefined,
      "aria-describedby": [describedBy, error && errorId].filter(Boolean).join(" ") || undefined,
    },
  }
}

interface FieldProps extends FieldExtras {
  fieldId: string
  errorId: string
  children: React.ReactNode
}

function Field({ label, error, fieldId, errorId, children }: FieldProps) {
  return (
    <div className="flex w-full flex-col gap-1.5">
      {label && (
        <label htmlFor={fieldId} className="text-sm font-bold">
          {label}
        </label>
      )}
      {children}
      {error && (
        <p id={errorId} className="flex items-center gap-1.5 text-sm font-medium text-danger">
          <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
          {error}
        </p>
      )}
    </div>
  )
}

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement>, FieldExtras {
  icon?: React.ReactNode
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, icon, id, "aria-describedby": describedBy, ...props }, ref) => {
    const { control, errorId } = useField(id, error, describedBy)
    return (
      <Field label={label} error={error} fieldId={control.id} errorId={errorId}>
        <div className="relative">
          {icon && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-muted [&>svg]:size-5"
            >
              {icon}
            </span>
          )}
          <input
            ref={ref}
            className={cn(CONTROL, icon && "pl-11", error && CONTROL_ERROR, className)}
            {...props}
            {...control}
          />
        </div>
      </Field>
    )
  }
)
Input.displayName = "Input"

const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement> & FieldExtras
>(({ className, label, error, id, "aria-describedby": describedBy, ...props }, ref) => {
  const { control, errorId } = useField(id, error, describedBy)
  return (
    <Field label={label} error={error} fieldId={control.id} errorId={errorId}>
      <select ref={ref} className={cn(CONTROL, error && CONTROL_ERROR, className)} {...props} {...control} />
    </Field>
  )
})
Select.displayName = "Select"

const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement> & FieldExtras
>(({ className, label, error, id, "aria-describedby": describedBy, ...props }, ref) => {
  const { control, errorId } = useField(id, error, describedBy)
  return (
    <Field label={label} error={error} fieldId={control.id} errorId={errorId}>
      <textarea
        ref={ref}
        className={cn(CONTROL, "min-h-24", error && CONTROL_ERROR, className)}
        {...props}
        {...control}
      />
    </Field>
  )
})
Textarea.displayName = "Textarea"

export { Input, Select, Textarea }
