import { useCallback, useEffect, useRef, useState } from 'react'
import { ApiError, planTrip } from '../api'
import type { Plan, Trip } from '../types'

export interface PlanState {
  status: 'idle' | 'loading' | 'success' | 'error'
  trip: Trip | null
  /** Stays on screen while the next one loads. */
  plan: Plan | null
  error: ApiError | null
}

/** Sends a trip to the server. A new trip cancels the one still in progress. */
export function usePlan() {
  const [state, setState] = useState<PlanState>({
    status: 'idle',
    trip: null,
    plan: null,
    error: null,
  })
  const current = useRef<AbortController | null>(null)

  const submit = useCallback(async (trip: Trip) => {
    current.current?.abort()
    const controller = new AbortController()
    current.current = controller
    setState((old) => ({ ...old, status: 'loading', trip, error: null }))
    try {
      const plan = await planTrip(trip, controller.signal)
      if (!controller.signal.aborted) setState({ status: 'success', trip, plan, error: null })
    } catch (reason) {
      if (controller.signal.aborted) return
      const error =
        reason instanceof ApiError ? reason : new ApiError('Something went wrong. Try again.')
      setState({ status: 'error', trip, plan: null, error })
    }
  }, [])

  useEffect(() => () => current.current?.abort(), [])

  return { state, submit }
}
