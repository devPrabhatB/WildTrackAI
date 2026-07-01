import * as React from "react"

export function Badge({
  color = "gray",
  children,
  className = "",
}: { color?: "gray" | "green" | "red"; children: React.ReactNode; className?: string }) {
  const map: Record<string, string> = {
    gray: "bg-gray-100 text-gray-700",
    green: "bg-emerald-100 text-emerald-700",
    red: "bg-red-100 text-red-700",
  }
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs ${map[color]} ${className}`}>
      {children}
    </span>
  )
}
