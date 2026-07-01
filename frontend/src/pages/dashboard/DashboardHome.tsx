import { useEffect, useState } from "react"
import { Link } from "react-router-dom"
import { PawPrint, BarChart3, MessageSquare } from "lucide-react"
import { api } from "@/utils/api"

type UserInfo = {
  id: number
  email: string
  first_name: string
  last_name: string
}

const navItems = [
  {
    to: "/dashboard/animals",
    label: "Animal Detection",
    icon: PawPrint,
    description: "Detect and manage animal sightings in real time.",
  },
  {
    to: "/dashboard/analytics",
    label: "Analytics",
    icon: BarChart3,
    description: "View charts and insights about animal activity.",
  },
  {
    to: "/dashboard/chats",
    label: "Chats",
    icon: MessageSquare,
    description: "Join or view real-time team discussions.",
  },
]

export default function DashboardHome() {
  const [userInfo, setUserInfo] = useState<UserInfo | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true
    api.get<UserInfo>("/api/me")
      .then(res => {
        if (mounted) setUserInfo(res.data)
      })
      .finally(() => setLoading(false))
    return () => { mounted = false }
  }, [])

  const greeting = userInfo && userInfo.first_name
    ? `Welcome ${userInfo.first_name} ${userInfo.last_name}!`
    : "Welcome!"

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">{loading ? "Welcome!" : greeting}</h1>
      <p className="text-gray-700 mb-8">Use the quick actions below to get started.</p>
      <section className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {navItems.map(({ to, label, icon: Icon, description }) => (
          <Link
            key={to}
            to={to}
            className="block rounded-lg border bg-white p-5 hover:shadow-md transition group focus:outline-none focus:ring focus:border-emerald-500"
          >
            <div className="flex items-center gap-3 mb-2">
              <Icon className="size-6 text-emerald-600 group-hover:text-emerald-800" />
              <span className="font-semibold text-lg group-hover:text-emerald-700">{label}</span>
            </div>
            <p className="text-sm text-gray-600">{description}</p>
          </Link>
        ))}
      </section>
    </div>
  )
}
