// src/App.tsx
import { Camera, Cat, Activity, Play } from "lucide-react"

export default function App() {
  return (
    <div className="min-h-screen p-6 bg-gray-50 text-gray-900">
      <header className="flex items-center gap-3">
        <Camera className="size-6 text-blue-600" />
        <h1 className="text-2xl font-bold">WildTrackAI Frontend</h1>
      </header>

      <section className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-lg border bg-white p-4">
          <div className="flex items-center gap-2">
            <Cat className="size-5 text-emerald-600" />
            <h2 className="font-semibold">Animal Detection</h2>
          </div>
          <p className="mt-2 text-sm text-gray-600">
            Live, image, and video detection pipelines.
          </p>
        </div>

        <div className="rounded-lg border bg-white p-4">
          <div className="flex items-center gap-2">
            <Activity className="size-5 text-violet-600" />
            <h2 className="font-semibold">Telemetry</h2>
          </div>
          <p className="mt-2 text-sm text-gray-600">
            Model runs, confidence, and performance metrics.
          </p>
        </div>

        <button className="rounded-md border bg-white px-4 py-2 inline-flex items-center gap-2 hover:bg-gray-50">
          <Play className="size-4" />
          Start Live Detect
        </button>
      </section>
    </div>
  )
}
