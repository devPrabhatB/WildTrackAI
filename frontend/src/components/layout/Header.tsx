import * as React from "react"
import { Link, useNavigate } from "react-router-dom"
import { Cat, User as UserIcon, ChevronDown, LayoutDashboard } from "lucide-react"
import { useAppSelector, useAppDispatch } from "@/store/hook"
import { logout } from "@/store/slices/authSlice"
import { api } from "@/utils/api"

function UserMenu() {
  const [open, setOpen] = React.useState(false)
  const ref = React.useRef<HTMLDivElement>(null)
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const email = useAppSelector((s) => s.auth.user?.email)
  const [name, setName] = React.useState<{ first: string; last: string } | null>(null)

  // Fetch first & last name from /api/me when menu opens (or on mount)
  React.useEffect(() => {
    if (email && !name) {
      api.get("/api/me")
        .then(res => {
          setName({ first: res.data.first_name, last: res.data.last_name })
        }).catch(() => setName(null))
    }
  }, [email, name])

  React.useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener("mousedown", onClickOutside)
    return () => document.removeEventListener("mousedown", onClickOutside)
  }, [])

  function handleLogout() {
    dispatch(logout())
    navigate("/", { replace: true })
  }

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-2 rounded-md border bg-white px-3 py-1.5 text-sm hover:bg-gray-50"
      >
        <span className="inline-flex size-6 items-center justify-center rounded-full bg-emerald-600 text-white">
          <UserIcon className="size-4" />
        </span>
        <span className="hidden sm:block max-w-[200px] truncate text-left">
          {name
            ? <>Welcome! {name.first} {name.last} <span className="block text-xs text-gray-600">{email}</span></>
            : email ?? "Account"}
        </span>
        <ChevronDown className="size-4 text-gray-500" />
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-48 overflow-hidden rounded-md border bg-white shadow-lg">
          <button
            onClick={() => {
              setOpen(false)
              navigate("/settings")
            }}
            className="block w-full px-4 py-2 text-left text-sm hover:bg-gray-50"
          >
            Settings
          </button>
          <button
            onClick={handleLogout}
            className="block w-full px-4 py-2 text-left text-sm text-red-600 hover:bg-red-50"
          >
            Logout
          </button>
        </div>
      )}
    </div>
  )
}

export default function Header() {
  const { user, token } = useAppSelector((s) => s.auth)
  const isAuthed = Boolean(user || token)

  return (
    <header className="sticky top-0 z-40 w-full border-b bg-white/80 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-4">
        <Link to="/" className="flex items-center gap-2">
          <Cat className="size-6 text-emerald-600" />
          <span className="font-semibold">WildTrackAI</span>
        </Link>

        {!isAuthed ? (
          <nav className="flex items-center gap-2">
            <Link
              to="/login"
              className="inline-flex items-center rounded-md border px-3 py-1.5 text-sm font-medium hover:bg-gray-50"
            >
              Log in
            </Link>
            <Link
              to="/signup"
              className="inline-flex items-center rounded-md bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-700"
            >
              Sign up
            </Link>
          </nav>
        ) : (
          <nav className="flex items-center gap-2">
            <Link
              to="/dashboard"
              className="inline-flex items-center rounded-md border px-3 py-1.5 text-sm font-medium hover:bg-gray-50"
            >
              <LayoutDashboard className="size-4 mr-1" />
              Dashboard
            </Link>
            <UserMenu />
          </nav>
        )}
      </div>
    </header>
  )
}
