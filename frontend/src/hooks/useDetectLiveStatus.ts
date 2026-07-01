import * as React from "react"
import { api } from "@/utils/api"

type Status = {
  running: boolean
  // optionally include processId, startedAt, etc. if your API returns them
}

export function useDetectLiveStatus(pollMs = 4000) {
  const [status, setStatus] = React.useState<Status>({ running: false })
  const [loading, setLoading] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

  const fetchStatus = React.useCallback(async () => {
    try {
      setError(null)
      const res = await api.get("/api/detect-live/status")
      setStatus(res.data as Status)
    } catch (e: any) {
      setError(e?.response?.data?.detail || "Failed to fetch status")
    }
  }, [])

  React.useEffect(() => {
    let timer: number | undefined
    let mounted = true

    const tick = async () => {
      if (!mounted) return
      await fetchStatus()
      timer = window.setTimeout(tick, pollMs)
    }

    setLoading(true)
    fetchStatus()
      .catch(() => {})
      .finally(() => setLoading(false))

    timer = window.setTimeout(tick, pollMs)
    return () => {
      mounted = false
      if (timer) window.clearTimeout(timer)
    }
  }, [fetchStatus, pollMs])

  return { status, loading, error, refetch: fetchStatus, setStatus }
}
