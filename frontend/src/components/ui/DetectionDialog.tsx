
interface DetectionDialogProps {
  open: boolean
  animalName: string | null
  onClose: () => void
}

export function DetectionDialog({ open, animalName, onClose }: DetectionDialogProps) {
  if (!open) return null

  const name = animalName || "Animal"

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-white rounded-lg shadow-lg p-6 w-full max-w-sm">
        <h2 className="text-lg font-semibold mb-2">Detection Alert</h2>
        <p className="text-gray-800 mb-4">{name} is detected</p>
        <button
          onClick={onClose}
          className="px-4 py-2 rounded bg-emerald-600 text-white text-sm hover:bg-emerald-700"
        >
          Close
        </button>
      </div>
    </div>
  )
}
