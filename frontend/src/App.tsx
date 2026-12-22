import { RouteSign } from './components/RouteSign'
import { TripForm } from './components/TripForm'
import { usePlan } from './hooks/usePlan'

export function App() {
  const { state, submit } = usePlan()

  return (
    <div className="min-h-dvh md:grid md:grid-cols-[24rem_1fr]">
      <aside className="border-line bg-white p-6 md:border-r">
        <h1 className="mb-6 text-2xl leading-tight font-extrabold">Weather-Aware Truck Routing</h1>
        <TripForm
          busy={state.status === 'loading'}
          serverErrors={state.status === 'error' ? state.error.fields : {}}
          onSubmit={submit}
        />
      </aside>

      <main className="grid place-items-center p-6" aria-live="polite">
        {state.status === 'idle' && (
          <p className="max-w-sm text-center text-lg text-asphalt">
            Enter a trip to see which route has the safest weather.
          </p>
        )}
        {state.status === 'loading' && <p className="text-lg">Checking the weather on each route…</p>}
        {state.status === 'error' && (
          <p role="alert" className="max-w-md rounded-md border-l-4 border-danger bg-white p-4">
            {state.error.message}
          </p>
        )}
        {state.status === 'success' && <RouteSign plan={state.plan} />}
      </main>
    </div>
  )
}
