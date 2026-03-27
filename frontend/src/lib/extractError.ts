/**
 * Extract a human-readable error message from an Axios error.
 * Handles all ASP.NET response formats:
 *  - { message: "..." }                          (GlobalExceptionMiddleware / manual BadRequest)
 *  - { title: "...", errors: { field: ["..."] } } (ASP.NET model validation / FluentValidation auto)
 *  - { detail: "..." }                           (ProblemDetails)
 *  - plain string body
 */
export function extractError(err: unknown, fallback: string): string {
  if (!err || typeof err !== 'object') return fallback

  const axiosErr = err as any
  const data = axiosErr?.response?.data

  if (!data) {
    // Network error / no response
    if (axiosErr?.message) return axiosErr.message
    return fallback
  }

  // { message: "..." }
  if (typeof data.message === 'string' && data.message) return data.message

  // { title: "...", errors: { field: ["msg"] } }
  if (data.errors && typeof data.errors === 'object') {
    const firstMessages = Object.values(data.errors).flat() as string[]
    if (firstMessages.length > 0) return firstMessages[0]
    if (typeof data.title === 'string' && data.title) return data.title
  }

  // { detail: "..." } (ProblemDetails)
  if (typeof data.detail === 'string' && data.detail) return data.detail

  // { title: "..." }
  if (typeof data.title === 'string' && data.title) return data.title

  // Plain string body
  if (typeof data === 'string' && data) return data

  return fallback
}
