// src/components/layout/Sidebar.tsx
import { NavLink } from "react-router-dom"
import { PawPrint, BarChart3, MessageSquare } from "lucide-react"

const navItems = [
  { to: "/dashboard/animals", label: "Animal Detection", icon: PawPrint },
  { to: "/dashboard/analytics", label: "Analytics", icon: BarChart3 },
  { to: "/dashboard/chats", label: "Chats", icon: MessageSquare },
]

export default function Sidebar() {
  return (
    <aside className="h-full w-64 border-r bg-white">
      <div className="px-4 py-3">
        <h2 className="text-lg font-semibold">WildTrackAI</h2>
        <p className="text-xs text-gray-500">Control Center</p>
      </div>

      <nav className="mt-2 px-2">
        {navItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              [
                "flex items-center gap-2 rounded-md px-3 py-2 text-sm",
                isActive
                  ? "bg-emerald-50 text-emerald-700"
                  : "text-gray-700 hover:bg-gray-50",
              ].join(" ")
            }
          >
            <Icon className="size-4" />
            {label}
          </NavLink>
        ))}
      </nav>
    </aside>
  )
}
