// src/routes/ProtectedRoute.tsx
import { Navigate, Outlet, useLocation } from "react-router-dom"
import { useAppSelector } from "@/store/hook"

export default function ProtectedRoute() {
  const { token } = useAppSelector((s) => s.auth)
  const location = useLocation()

  if (!token) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }
  return <Outlet />
}
