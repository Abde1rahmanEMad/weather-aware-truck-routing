import { useCallback, useState } from 'react'
import { MapView } from './components/MapView'
import { RiskLegend } from './components/RiskLegend'
import { RouteSign } from './components/RouteSign'
import { TripForm } from './components/TripForm'
import { usePlan } from './hooks/usePlan'
import type { Plan } from './types'

export function App() {
  const { state, submit } = usePlan()
  const plan = state.status === 'success' ? state.plan : null

  // A picked route only counts for the plan it belongs to. A new plan starts at its best route.
  const [picked, setPicked] = useState<{ plan: Plan | null; id: string } | null>(null)
  const selectedId = plan && picked?.plan === plan ? picked.id : (plan?.recommended_id ?? '')
  const selectRoute = useCallback((id: string) => setPicked({ plan, id }), [plan])

  return (
    <div className="md:grid md:h-dvh md:grid-cols-[24rem_1fr]">
      <aside className="border-line bg-white p-6 md:overflow-y-auto md:border-r">
        <h1 className="mb-6 text-2xl leading-tight font-extrabold">Weather-Aware Truck Routing</h1>
        <TripForm
          busy={state.status === 'loading'}
          serverErrors={state.status === 'error' ? state.error.fields : {}}
          onSubmit={submit}
        />
      </aside>

      <main className="relative">
        <div className="p-4 md:absolute md:top-0 md:left-0 md:z-10 md:max-w-md" aria-live="polite">
          {state.status === 'idle' && (
            <p className="rounded-md bg-white p-4 shadow">
              Enter a trip to see which route has the safest weather.
            </p>
          )}
          {state.status === 'loading' && (
            <p className="rounded-md bg-white p-4 shadow">Checking the weather on each route…</p>
          )}
          {state.status === 'error' && (
            <p role="alert" className="rounded-md border-l-4 border-danger bg-white p-4 shadow">
              {state.error.message}
            </p>
          )}
          {plan && <RouteSign plan={plan} />}
        </div>

        <div className="h-[70dvh] md:h-full">
          <MapView plan={plan} selectedId={selectedId} onSelect={selectRoute} />
        </div>

        <div className="p-3 md:absolute md:bottom-0 md:left-0 md:z-10 md:max-w-[calc(100%-4rem)]">
          <RiskLegend />
        </div>
      </main>
    </div>
  )
}
