// src/components/ui/Label.tsx
import * as React from "react"

type LabelProps = React.ComponentProps<"label">

export const Label = React.forwardRef<HTMLLabelElement, LabelProps>(
  ({ className = "", ...props }, ref) => {
    return (
      <label
        ref={ref}
        className={`mb-1 block text-sm font-medium text-gray-700 ${className}`}
        {...props}
      />
    )
  }
)
Label.displayName = "Label"
