import { createBrowserRouter } from "react-router-dom"
import Landing from "@/pages/Landing"
import Login from "@/pages/Login"
import Signup from "@/pages/Signup"
import DashboardLayout from "@/pages/dashboard/DshboardLayout"
import DashboardHome from "@/pages/dashboard/DashboardHome"
import Animals from "@/pages/dashboard/Animals"
// import TigerId from "@/pages/dashboard/TigerId"
import Chats from "@/pages/dashboard/Chats"
import ProtectedRoute from "./ProtectedRoute"
import Settings from "@/pages/Settings"
import Analytics from "@/pages/dashboard/Analytics"

export const router = createBrowserRouter([
  { path: "/", element: <Landing /> },
  { path: "/login", element: <Login /> },
  { path: "/signup", element: <Signup /> },

  {
    element: <ProtectedRoute />,
    children: [
      {
        path: "/dashboard",
        element: <DashboardLayout />,
        children: [
          { index: true, element: <DashboardHome /> },
          { path: "animals", element: <Animals /> },
          // { path: "tiger-id", element: <TigerId /> },
          { path: "analytics", element: <Analytics /> },
          { path: "chats", element: <Chats /> },
        ],
      },
      { path: "/settings", element: <Settings /> },
    ],
  },
])
