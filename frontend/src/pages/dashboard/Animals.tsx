// src/pages/dashboard/Animals.tsx
import * as React from "react"
import { api } from "@/utils/api"
import { toast } from "react-toastify"
import { Button } from "@/components/ui/Button"
import { DetectionDialog } from "@/components/ui/DetectionDialog"

type Status = { running: boolean; pid?: number; started_at?: string }

type LatestDetection = {
  id: number
  animal_id: string
  animal_name: string
  confidence_score: number
  created_at: string
}

export default function Animals() {
  const [status, setStatus] = React.useState<Status>({ running: false })
  const [loading, setLoading] = React.useState(true)
  const [starting, setStarting] = React.useState(false)
  const [stopping, setStopping] = React.useState(false)

  const audioRef = React.useRef<HTMLAudioElement>(null)
  const [lastDetectionId, setLastDetectionId] = React.useState<number | null>(null)

  const [dialogOpen, setDialogOpen] = React.useState(false)
  const [dialogAnimalName, setDialogAnimalName] = React.useState<string | null>(null)

  const fetchStatus = React.useCallback(async () => {
    try {
      const res = await api.get("/api/detect-live/status")
      setStatus(res.data as Status)
    } catch (e: any) {
      // optional toast
    } finally {
      setLoading(false)
    }
  }, [])

  React.useEffect(() => {
    let tm = 0 as unknown as number
    const tick = async () => {
      await fetchStatus()
      tm = window.setTimeout(tick, 4000)
    }
    fetchStatus()
    tm = window.setTimeout(tick, 4000)
    return () => window.clearTimeout(tm)
  }, [fetchStatus])

  async function handleStart() {
    try {
      setStarting(true)

      // Prime audio with user gesture
      const el = audioRef.current
      if (el) {
        try {
          await el.play()
          el.pause()
          el.currentTime = 0
        } catch {
          // ignore
        }
      }

      await api.post("/api/detect-live/start")
      toast.success("Live detection started")
      fetchStatus()

      // After 2 seconds, play sound for 3 seconds
      if (el) {
        window.setTimeout(() => {
          el.currentTime = 0
          el.play().catch((err) => {
            console.warn("Audio play blocked", err)
          })
          window.setTimeout(() => {
            el.pause()
            el.currentTime = 0
          }, 3000)
        }, 5000)
      }
    } catch (err: any) {
      const msg = err?.response?.data?.detail || "Failed to start live detection"
      toast.error(msg)
    } finally {
      setStarting(false)
    }
  }

  async function handleStop() {
    try {
      setStopping(true)
      await api.post("/api/detect-live/stop")
      toast.info("Live detection stopped")
      fetchStatus()
    } catch (err: any) {
      const msg = err?.response?.data?.detail || "Failed to stop live detection"
      toast.error(msg)
    } finally {
      setStopping(false)
    }
  }

  // Poll the latest detection; show dialog (no sound) when a new one appears
  React.useEffect(() => {
    if (!status.running) return

    let timer: number

    const pollLatest = async () => {
      try {
        const res = await api.get<LatestDetection | void>("/api/animals/latest")
        if (res.status === 204) return

        const data = res.data as LatestDetection
        if (data && typeof data.id === "number") {
          if (lastDetectionId === null) {
            setLastDetectionId(data.id)
          } else if (data.id !== lastDetectionId) {
            setLastDetectionId(data.id)
            const name = data.animal_name || "Animal"
            setDialogAnimalName(name)
            setDialogOpen(true)
          }
        }
      } catch (err) {
        console.warn("[latest-detection] poll error", err)
      }
    }

    pollLatest()
    timer = window.setInterval(pollLatest, 4000) as unknown as number

    return () => {
      if (timer) window.clearInterval(timer)
    }
  }, [status.running, lastDetectionId])

  return (
    <div className="space-y-4">
      <audio ref={audioRef} src="/sounds/animal-detected.mp3" preload="auto" />

      <DetectionDialog
        open={dialogOpen}
        animalName={dialogAnimalName}
        onClose={() => setDialogOpen(false)}
      />

      <h1 className="text-2xl font-bold">Animal Detection</h1>
      <p className="text-gray-700">
        Click “Detect Live Animals” to open the webcam on the backend machine. All detections with
        sufficient confidence are saved automatically to the server.
      </p>

      <div className="rounded-lg border bg-white p-4">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <p className="text-sm">
              Status:{" "}
              <span className={status.running ? "text-emerald-700 font-medium" : "text-gray-700"}>
                {loading ? "Checking..." : status.running ? "Running" : "Stopped"}
              </span>
            </p>
            {status.pid && <p className="text-xs text-gray-500">PID: {status.pid}</p>}
            {status.started_at && (
              <p className="text-xs text-gray-500">Started: {status.started_at}</p>
            )}
          </div>
          <div className="flex gap-2">
            <Button onClick={handleStart} disabled={starting || status.running}>
              {starting ? "Starting..." : "Detect Live Animals"}
            </Button>
            <Button
              onClick={handleStop}
              disabled={stopping || !status.running}
              variant="outline"
            >
              {stopping ? "Stopping..." : "Stop"}
            </Button>
          </div>
        </div>
        <p className="mt-3 text-xs text-gray-500">
          Detections are saved automatically by the backend while this is running.
        </p>
      </div>
    </div>
  )
}
