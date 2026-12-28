import * as React from "react"
import { Loader2 } from "lucide-react"
import { cn } from "@/lib/utils"

const VARIANTS = {
  primary: "bg-lime text-ink hover:bg-lime-hover",
  secondary: "bg-ink text-paper hover:bg-smoke on-ink:bg-paper on-ink:text-ink on-ink:hover:bg-line",
  danger: "bg-danger text-paper hover:bg-danger-dark",
  outline:
    "border-2 border-current bg-transparent text-ink hover:border-ink hover:bg-ink hover:text-paper on-ink:text-paper on-ink:hover:border-paper on-ink:hover:bg-paper on-ink:hover:text-ink",
  ghost: "bg-transparent text-ink underline-offset-4 hover:underline hover:decoration-2 on-ink:text-paper",
}

const SIZES = {
  sm: "min-h-11 px-4 text-[13px]",
  md: "min-h-11 px-6 text-[13px]",
  lg: "min-h-12 px-8 text-sm",
  icon: "size-11",
}

interface ButtonStyleOptions {
  variant?: keyof typeof VARIANTS
  size?: keyof typeof SIZES
  className?: string
}

/** Aparência de botão para links, que não podem conter um <button>. */
export function buttonClasses({ variant = "primary", size = "md", className }: ButtonStyleOptions = {}) {
  return cn(
    "inline-flex items-center justify-center gap-2 rounded-full text-center font-bold uppercase leading-tight transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-50",
    VARIANTS[variant],
    SIZES[size],
    className
  )
}

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, ButtonStyleOptions {
  loading?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, loading = false, disabled, children, ...props }, ref) => (
    <button
      ref={ref}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonClasses({ variant, size, className })}
      {...props}
    >
      {loading && <Loader2 className="size-4 shrink-0 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  )
)
Button.displayName = "Button"

export { Button }
