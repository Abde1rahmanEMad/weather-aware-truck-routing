import { useCallback, useState } from 'react'
import { DepartureAdvisor } from './components/DepartureAdvisor'
import { MapView } from './components/MapView'
import { RouteCard } from './components/RouteCard'
import { ServerBanner } from './components/ServerBanner'
import { TimeDock } from './components/TimeDock'
import { TripForm } from './components/TripForm'
import { TripSummary } from './components/TripSummary'
import { nextHour } from './format'
import { usePlan } from './hooks/usePlan'
import { useServerUp } from './hooks/useServerUp'
import type { Plan, Trip } from './types'

/** What the user is looking at. It belongs to one plan and starts fresh with the next. */
interface View {
  plan: Plan
  routeId: string
  time: number
}

function firstView(plan: Plan): View {
  const time = Date.parse(plan.routes[0]!.checkpoints[0]!.eta)
  return { plan, routeId: plan.recommended_id, time }
}

const exampleTrip = (): Trip => ({
  origin: { label: 'Dallas, Texas, US', lat: 32.78306, lon: -96.80667 },
  destination: { label: 'Denver, Colorado, US', lat: 39.73915, lon: -104.9847 },
  departure: nextHour().toISOString(),
  load_lb: 35000,
  interval_miles: 25,
  storm: true,
})

export function App() {
  const { state, submit } = usePlan()
  const { status, trip, plan, error } = state
  const serverUp = useServerUp()
  const [editing, setEditing] = useState(true)
  const [saved, setSaved] = useState<View | null>(null)

  const view = plan && (saved?.plan === plan ? saved : firstView(plan))
  const change = useCallback(
    (part: Partial<View>) => {
      if (!plan) return
      setSaved((old) => ({ ...(old?.plan === plan ? old : firstView(plan)), ...part }))
    },
    [plan],
  )
  const selectRoute = useCallback((routeId: string) => change({ routeId }), [change])
  const setTime = useCallback((time: number) => change({ time }), [change])

  function planTrip(next: Trip) {
    setEditing(false)
    submit(next)
  }

  const busy = status === 'loading'
  const showForm = editing || !trip || status === 'error'
  const selected = plan?.routes.find((route) => route.id === view?.routeId)

  return (
    <div className="flex flex-col md:grid md:h-dvh md:grid-cols-[26rem_1fr]">
      <aside className="md:overflow-y-auto">
        <header className="bg-petrol px-6 pt-6 pb-4 text-frost">
          <h1 className="font-sign text-4xl leading-[0.95] font-black">
            Weather-Aware
            <br />
            Truck Routing
          </h1>
        </header>
        <div className="tape" />
        {!serverUp && <ServerBanner />}

        <div className="space-y-4 p-6">
          {error && (
            <p role="alert" className="rounded-lg border-2 border-danger bg-white p-3">
              {error.message}
            </p>
          )}

          {showForm ? (
            <>
              <TripForm
                initial={trip}
                busy={busy}
                serverErrors={error?.fields ?? {}}
                onSubmit={planTrip}
              />
              {!trip && (
                <button
                  type="button"
                  onClick={() => planTrip(exampleTrip())}
                  className="rounded font-bold underline underline-offset-4"
                >
                  Or try an example: Dallas to Denver in a storm
                </button>
              )}
            </>
          ) : (
            <TripSummary trip={trip} onEdit={() => setEditing(true)} />
          )}

          {busy && <p role="status">Checking the weather on every route…</p>}

          {plan && view && !showForm && (
            <div className={`space-y-4 ${busy ? 'opacity-50' : ''}`}>
              {plan.simulated && (
                <p className="font-bold">This storm is made up. It is not real weather.</p>
              )}
              <p
                className={
                  plan.all_blocked ? 'rounded-lg bg-danger p-3 font-bold text-white' : 'text-lg'
                }
              >
                {plan.explanation}
              </p>
              {plan.routes.map((route) => (
                <RouteCard
                  key={route.id}
                  route={route}
                  recommended={route.id === plan.recommended_id && !plan.all_blocked}
                  selected={route === selected}
                  time={route === selected ? view.time : 0}
                  onSelect={selectRoute}
                  onTime={setTime}
                />
              ))}
              {plan.routes.length < 3 && (
                <p className="text-sm text-steel">
                  {plan.routes.length === 1
                    ? 'There is only one sensible route for this trip.'
                    : 'There are only two sensible routes for this trip.'}
                </p>
              )}
              <DepartureAdvisor
                plan={plan}
                busy={busy}
                onPick={(departure) =>
                  trip &&
                  planTrip({ ...trip, departure, storm_start: trip.storm_start ?? trip.departure })
                }
              />
            </div>
          )}
        </div>
      </aside>

      <main className={`relative ${plan ? 'max-md:order-first' : ''}`}>
        <div className="h-[52dvh] md:h-full">
          <MapView
            plan={plan}
            selectedId={view?.routeId ?? ''}
            time={view?.time ?? 0}
            onSelect={selectRoute}
            onTime={setTime}
          />
        </div>
        {plan && view && selected && (
          <div className="md:absolute md:inset-x-4 md:bottom-8 md:z-10">
            <TimeDock
              key={plan.heatmap.start}
              start={Date.parse(plan.heatmap.start)}
              route={selected}
              time={view.time}
              onTime={setTime}
            />
          </div>
        )}
      </main>
    </div>
  )
}
