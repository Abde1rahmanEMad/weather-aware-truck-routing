import { useCallback, useEffect, useRef, useState } from 'react'
import { ApiError, planTrip } from '../api'
import type { Plan, PlanRequest } from '../types'

export type PlanState =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'success'; plan: Plan }
  | { status: 'error'; error: ApiError }

/** Sends a trip to the server. A new trip cancels the one still in progress. */
export function usePlan() {
  const [state, setState] = useState<PlanState>({ status: 'idle' })
  const current = useRef<AbortController | null>(null)

  const submit = useCallback(async (request: PlanRequest) => {
    current.current?.abort()
    const controller = new AbortController()
    current.current = controller
    setState({ status: 'loading' })
    try {
      const plan = await planTrip(request, controller.signal)
      if (!controller.signal.aborted) setState({ status: 'success', plan })
    } catch (error) {
      if (controller.signal.aborted) return
      const shown = error instanceof ApiError ? error : new ApiError('Something went wrong. Try again.')
      setState({ status: 'error', error: shown })
    }
  }, [])

  useEffect(() => () => current.current?.abort(), [])

  return { state, submit }
}
