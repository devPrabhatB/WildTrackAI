// src/components/ui/Button.tsx
import * as React from "react"

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "outline"
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className = "", variant = "primary", ...props }, ref) => {
    const base =
      "inline-flex items-center justify-center rounded-md text-sm font-medium transition focus:outline-none disabled:opacity-50 disabled:pointer-events-none"
    const variants = {
      primary: "bg-emerald-600 text-white hover:bg-emerald-700",
      outline: "border hover:bg-gray-50",
    }
    return (
      <button
        ref={ref}
        className={`${base} ${variants[variant]} px-4 py-2 ${className}`}
        {...props}
      />
    )
  }
)
Button.displayName = "Button"
