import type { Plan, PlanRequest, Trip } from './types'

const API_URL = (import.meta.env.VITE_API_URL ?? 'http://127.0.0.1:8000').replace(/\/$/, '')
const WAIT_MS = 2000

export class ApiError extends Error {
  /** Names of the form fields the server rejected, with a message for each. */
  fields: Record<string, string>

  constructor(message: string, fields: Record<string, string> = {}) {
    super(message)
    this.fields = fields
  }
}

export async function serverIsUp(signal?: AbortSignal): Promise<boolean> {
  try {
    return (await fetch(`${API_URL}/api/health/`, { signal })).ok
  } catch {
    return false
  }
}

/** Plans a trip. If the server is off or still waking up, waits for it and tries once more. */
export async function planTrip(trip: Trip, signal: AbortSignal): Promise<Plan> {
  const request = toRequest(trip)
  let response = await post(request, signal)
  if (!response) {
    while (!(await serverIsUp(signal))) {
      signal.throwIfAborted()
      await new Promise((resolve) => setTimeout(resolve, WAIT_MS))
    }
    response = await post(request, signal)
  }
  if (!response) throw new ApiError('The connection to the planning server dropped. Try again.')
  if (response.ok) return response.json()
  throw await readError(response)
}

export function toRequest({ origin, destination, storm, storm_start, ...rest }: Trip): PlanRequest {
  return {
    ...rest,
    origin: { lat: origin.lat, lon: origin.lon },
    destination: { lat: destination.lat, lon: destination.lon },
    scenario: storm ? 'storm' : 'live',
    ...(storm && storm_start ? { storm_start } : {}),
  }
}

/** Returns null when the server cannot be reached at all. */
async function post(request: PlanRequest, signal: AbortSignal): Promise<Response | null> {
  try {
    return await fetch(`${API_URL}/api/plan/`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
      signal,
    })
  } catch (error) {
    if (signal.aborted) throw error
    return null
  }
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
