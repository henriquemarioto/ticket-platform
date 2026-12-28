import * as React from "react"
import { cn } from "@/lib/utils"

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "success" | "warning" | "danger" | "neutral"
}

const VARIANTS = {
  success: "bg-success text-paper",
  warning: "bg-warning text-ink",
  danger: "bg-danger text-paper",
  neutral: "bg-paper-dim text-ink",
}

const Badge = React.forwardRef<HTMLDivElement, BadgeProps>(
  ({ className, variant = "neutral", ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        "inline-flex items-center whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold leading-tight",
        VARIANTS[variant],
        className
      )}
      {...props}
    />
  )
)
Badge.displayName = "Badge"

export { Badge }
