import { useEffect, useState } from "react"
import Header from "@/components/layout/Header"
import { api } from "@/utils/api"
import { ToastContainer, toast } from "react-toastify"
import "react-toastify/dist/ReactToastify.css"

type Me = {
  id: number
  email: string
  first_name: string
  last_name: string
}

export default function Settings() {
  const [user, setUser] = useState<Me | null>(null)
  const [firstName, setFirstName] = useState("")
  const [lastName, setLastName] = useState("")
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Fetch user info
  useEffect(() => {
    let mounted = true
    api.get<Me>("/api/me")
      .then(res => {
        if (!mounted) return
        setUser(res.data)
        setFirstName(res.data.first_name)
        setLastName(res.data.last_name)
      })
      .catch(() => setError("Failed to load user info"))
      .finally(() => setLoading(false))
    return () => { mounted = false }
  }, [])

  const handleSave = async () => {
    setSaving(true)
    setError(null)
    try {
      await api.put("/api/me/update", {
        first_name: firstName,
        last_name: lastName,
      })
      toast.success("Name Updated Successfully", { position: "top-right" })
      setUser(user => user ? { ...user, first_name: firstName, last_name: lastName } : null)
    } catch (err) {
      setError("Update failed. Try again.")
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 flex flex-col">
      <Header />
      <ToastContainer />
      <main className="flex-1 flex items-center justify-center">
        <div className="w-full max-w-md p-6 bg-white rounded-lg shadow border">
          <h1 className="text-2xl font-bold text-center">Settings</h1>
          <p className="mt-2 text-gray-600 text-center mb-6">Update your profile info below.</p>
          {loading ? (
            <div className="text-center my-10">Loading…</div>
          ) : error ? (
            <div className="rounded bg-red-100 p-2 text-red-700 mb-4 text-center">{error}</div>
          ) : (
            <form
              className="space-y-5"
              onSubmit={e => { e.preventDefault(); handleSave(); }}
            >
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2" htmlFor="firstName">
                  First Name
                </label>
                <input
                  id="firstName"
                  type="text"
                  className="w-full rounded border px-3 py-2 focus:outline-none focus:ring focus:border-emerald-400"
                  value={firstName}
                  onChange={e => setFirstName(e.target.value)}
                  autoComplete="given-name"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2" htmlFor="lastName">
                  Last Name
                </label>
                <input
                  id="lastName"
                  type="text"
                  className="w-full rounded border px-3 py-2 focus:outline-none focus:ring focus:border-emerald-400"
                  value={lastName}
                  onChange={e => setLastName(e.target.value)}
                  autoComplete="family-name"
                />
              </div>
              <button
                type="submit"
                className="w-full mt-4 rounded bg-emerald-600 px-4 py-2 text-white font-semibold hover:bg-emerald-700 transition"
                disabled={saving}
              >
                {saving ? "Saving…" : "Save Info"}
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  )
}
