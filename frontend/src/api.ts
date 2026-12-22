import type { Plan, PlanRequest } from './types'

const API_URL = import.meta.env.VITE_API_URL ?? 'http://127.0.0.1:8000'

export class ApiError extends Error {
  /** Names of the form fields the server rejected, with a message for each. */
  fields: Record<string, string>

  constructor(message: string, fields: Record<string, string> = {}) {
    super(message)
    this.fields = fields
  }
}

export async function planTrip(request: PlanRequest, signal: AbortSignal): Promise<Plan> {
  let response: Response
  try {
    response = await fetch(`${API_URL}/api/plan/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
      signal,
    })
  } catch (error) {
    if (signal.aborted) throw error
    throw new ApiError('The planning server could not be reached. Check that it is running.')
  }
  if (response.ok) return response.json()
  throw await readError(response)
}

async function readError(response: Response): Promise<ApiError> {
  const body = await response.json().catch(() => null)
  if (!body?.error) return new ApiError('The planning server had a problem. Try again.')

  const fields: Record<string, string> = {}
  for (const [name, messages] of Object.entries(body.error.fields)) {
    fields[name] = Array.isArray(messages) ? String(messages[0]) : 'Check this value.'
  }
  return new ApiError(body.error.message, fields)
}
