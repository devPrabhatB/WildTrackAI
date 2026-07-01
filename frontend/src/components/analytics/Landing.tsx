import { useEffect, useState } from "react"
import { api } from "@/utils/api"
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  Legend,
  CartesianGrid,
  XAxis,
  YAxis,
  BarChart,
  Bar,
} from "recharts"
import { Loader2 } from "lucide-react"

// ---------------------
// Type definitions
// ---------------------
type AnimalDetection = {
  id: number
  animal_id: string
  animal_name: string
  confidence_score: number
  created_at: string
}

type SpeciesStat = {
  species: string
  count: number
  population_density?: string
  remark?: string
}

type DensityStat = {
  date: string
  total: number
}

// Pie colors
const COLORS = [
  "#16a34a",
  "#22c55e",
  "#0ea5e9",
  "#6366f1",
  "#f97316",
  "#e11d48",
  "#a855f7",
  "#facc15",
  "#14b8a6",
  "#64748b",
]

// Aggregate by species
function aggregateBySpecies(data: AnimalDetection[]): SpeciesStat[] {
  const map = new Map<string, number>()
  for (const d of data) {
    const key = d.animal_name.toLowerCase()
    map.set(key, (map.get(key) || 0) + 1)
  }
  return Array.from(map.entries()).map(([species, count]) => ({ species, count }))
}

// Aggregate by date
function aggregateByDate(data: AnimalDetection[]): DensityStat[] {
  const map = new Map<string, number>()
  for (const d of data) {
    const dateOnly = d.created_at.slice(0, 10)
    map.set(dateOnly, (map.get(dateOnly) || 0) + 1)
  }
  return Array.from(map.entries())
    .map(([date, total]) => ({ date, total }))
    .sort((a, b) => (a.date < b.date ? -1 : 1))
}

// ---------------------
// Main Component
// ---------------------
export default function AnalyticsLanding() {
  const [detections, setDetections] = useState<AnimalDetection[]>([])
  const [speciesStats, setSpeciesStats] = useState<SpeciesStat[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let mounted = true

    const fetchAndPredict = async () => {
      setLoading(true)
      setError(null)
      try {
        // Step 1: Get all detected animals
        const res = await api.get<AnimalDetection[]>("/api/animals")
        if (!mounted) return
        setDetections(res.data)

        // Step 2: Aggregate counts per species
        const stats = aggregateBySpecies(res.data)

        // Step 3: For each species, get density label and remark from backend
        const statsWithDensity = await Promise.all(
          stats.map(async (row) => {
            try {
              const r = await api.post("/api/api/predict-density/", {
                species: row.species,
                count: row.count,
              })
              return {
                ...row,
                population_density: r.data.label,
                remark: r.data.remark,
              }
            } catch (err) {
              return {
                ...row,
                population_density: "UNKNOWN",
                remark: "No prediction available."
              }
            }
          })
        )
        if (mounted) setSpeciesStats(statsWithDensity)
      } catch (err: any) {
        if (!mounted) return
        setError("Failed to load animals data")
      } finally {
        if (mounted) setLoading(false)
      }
    }

    fetchAndPredict()
    return () => {
      mounted = false
    }
  }, [])

  const totalDetections = detections.length
  const byDate = aggregateByDate(detections)

  // ---------------------
  // Rendering
  // ---------------------
  if (loading) {
    return (
      <div className="flex h-40 items-center justify-center">
        <div className="flex items-center gap-2 text-sm text-gray-600">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Loading analytics…</span>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        {error}
      </div>
    )
  }

  if (!detections.length) {
    return (
      <div className="rounded-lg border bg-white p-4 text-sm text-gray-600">
        No detection data available yet.
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* KPI cards */}
      <section className="grid gap-4 md:grid-cols-3">
        <div className="rounded-lg border bg-white p-4">
          <p className="text-xs font-medium text-gray-500">Total Detections</p>
          <p className="mt-2 text-2xl font-semibold text-gray-900">
            {totalDetections.toLocaleString()}
          </p>
        </div>
        <div className="rounded-lg border bg-white p-4">
          <p className="text-xs font-medium text-gray-500">Tracked Species</p>
          <p className="mt-2 text-2xl font-semibold text-gray-900">
            {speciesStats.length}
          </p>
        </div>
        <div className="rounded-lg border bg-white p-4">
          <p className="text-xs font-medium text-gray-500">Max Daily Detections</p>
          <p className="mt-2 text-2xl font-semibold text-gray-900">
            {byDate.length ? Math.max(...byDate.map((d) => d.total)) : 0}
          </p>
        </div>
      </section>

      {/* Charts */}
      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-lg border bg-white p-4">
          <h2 className="text-sm font-medium text-gray-900">Animal Distribution</h2>
          <div className="h-72">
            <ResponsiveContainer>
              <PieChart>
                <Pie
                  data={speciesStats}
                  dataKey="count"
                  nameKey="species"
                  innerRadius={50}
                  outerRadius={80}
                  paddingAngle={2}
                >
                  {speciesStats.map((entry, index) => (
                    <Cell
                      key={entry.species}
                      fill={COLORS[index % COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="rounded-lg border bg-white p-4">
          <h2 className="text-sm font-medium text-gray-900">Detections Over Time</h2>
          <div className="h-72">
            <ResponsiveContainer>
              <BarChart data={byDate}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="date" tickLine={false} axisLine={false} tick={{ fontSize: 10 }} />
                <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 10 }} />
                <Tooltip />
                <Bar dataKey="total" fill="#22c55e" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Table with Density and Remarks */}
      <section className="rounded-lg border bg-white p-4">
        <h2 className="text-sm font-medium text-gray-900">Per-Species Breakdown</h2>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-xs">
            <thead className="border-b bg-gray-50 text-[11px] uppercase tracking-wide text-gray-500">
              <tr>
                <th className="px-3 py-2">Species</th>
                <th className="px-3 py-2 text-right">Detections</th>
                <th className="px-3 py-2 text-right">Population Density</th>
                <th className="px-3 py-2 text-right">Remarks</th>
              </tr>
            </thead>
            <tbody className="divide-y text-[12px]">
              {speciesStats.map((row) => (
                <tr key={row.species}>
                  <td className="px-3 py-2">{row.species}</td>
                  <td className="px-3 py-2 text-right">
                    {row.count.toLocaleString()}
                  </td>
                  <td className="px-3 py-2 text-right">
                    {row.population_density === "CRITICAL" ? (
                      <span className="font-semibold text-red-600 bg-red-50 px-2 py-1 rounded">
                        CRITICAL
                      </span>
                    ) : row.population_density}
                  </td>
                  <td className="px-3 py-2 text-right">
                    {row.remark}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
