// src/components/ui/Input.tsx
import * as React from "react"

type InputProps = React.ComponentProps<"input">

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className = "", ...props }, ref) => {
    return (
      <input
        ref={ref}
        className={`block w-full rounded-md border px-3 py-2 text-sm outline-none transition placeholder:text-gray-400 focus:border-emerald-500 ${className}`}
        {...props}
      />
    )
  }
)
Input.displayName = "Input"
