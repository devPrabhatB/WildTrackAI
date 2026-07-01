// src/utils/errors.ts

// Attempts to extract a human-readable message from common API error shapes
// (Django REST Framework, generic JSON errors, or plain strings).
export function extractApiError(err: any, fallback = "Request failed") {
  // If no response object, likely network error or CORS (already fixed) — fall back
  const d = err?.response?.data ?? err?.data ?? err
  if (!d) return fallback

  // Plain string error
  if (typeof d === "string") return d

  // DRF-style "detail" field
  if (typeof d.detail === "string") return d.detail

  // Common patterns:
  // { message: "..." }
  if (typeof d.message === "string") return d.message

  // Field errors: { field: ["msg1", "msg2"], other: ["msg"] }
  // Return the first field's first message for brevity.
  const keys = Object.keys(d)
  if (keys.length > 0) {
    const k = keys[0]
    const val = d[k]
    if (Array.isArray(val) && val.length > 0 && typeof val === "string") {
      return `${k}: ${val}`
    }
    if (typeof val === "string") {
      return `${k}: ${val}`
    }
  }

  // Last resort: JSON stringify in dev contexts
  try {
    return JSON.stringify(d)
  } catch {
    return fallback
  }
}
