import Header from "@/components/layout/Header"
import { Camera, BarChart3, MessageSquare } from "lucide-react"
import { Link } from "react-router-dom"

export default function Landing() {
  return (
    <div className="min-h-screen bg-gray-50 text-gray-900">
      <Header />

      <main className="mx-auto max-w-6xl px-4 py-12">
        <section className="text-center">
          <h1 className="text-3xl font-bold sm:text-4xl">
            WildTrackAI – Next-Generation Animal Monitoring
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-gray-600">
            Empower researchers and rangers with real-time animal detection, expert chats, and actionable analytics. Built for fast, field-ready decisions.
          </p>

          <div className="mt-6 flex items-center justify-center gap-3">
            <Link
              to="/signup"
              className="inline-flex items-center rounded-md bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
            >
              Get started
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center rounded-md border px-4 py-2 text-sm font-medium hover:bg-gray-50"
            >
              Log in
            </Link>
          </div>
        </section>

        <section className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <Feature
            icon={<Camera className="size-5 text-emerald-600" />}
            title="Live Detection"
            description="Recognize and track animals instantly from camera feeds and field devices. Supports real-time monitoring and alerts."
          />
          <Feature
            icon={<MessageSquare className="size-5 text-sky-600" />}
            title="Real-time Chat"
            description="Facilitate seamless communication between rangers and experts for urgent collaboration, advice, and field support."
          />
          <Feature
            icon={<BarChart3 className="size-5 text-violet-600" />}
            title="Analytics"
            description="Get actionable insights about animal activity, population trends, and system performance to guide conservation efforts."
          />
        </section>
      </main>
    </div>
  )
}

function Feature({
  icon,
  title,
  description,
}: {
  icon: React.ReactNode
  title: string
  description: string
}) {
  return (
    <div className="rounded-lg border bg-white p-4">
      <div className="flex items-center gap-2">
        {icon}
        <h3 className="font-semibold">{title}</h3>
      </div>
      <p className="mt-2 text-sm text-gray-600">{description}</p>
    </div>
  )
}
