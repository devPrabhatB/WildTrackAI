// src/pages/dashboard/DashboardLayout.tsx
import Header from "@/components/layout/Header"
import Sidebar from "@/components/layout/Sidebar"
import { Outlet } from "react-router-dom"

export default function DashboardLayout() {
  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <Header />
      <div className="mx-auto grid max-w-7xl grid-cols-1 md:grid-cols-[16rem_1fr]">
        <div className="hidden md:block">
          <Sidebar />
        </div>

        {/* On small screens, sidebar can be hidden for now; later we can add a drawer */}
        <main className="min-h-[calc(100vh-56px)] p-4">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
