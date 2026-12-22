import { formatDuration, formatMiles } from '../format'
import type { Plan } from '../types'

/** The recommendation, drawn like a highway guide sign. */
export function RouteSign({ plan }: { plan: Plan }) {
  const best = plan.routes[0]
  if (!best) return null
  return (
    <section
      aria-label="Recommendation"
      className={`rounded-2xl p-1.5 text-white shadow-xl ${plan.all_blocked ? 'bg-danger' : 'bg-sign'}`}
    >
      <div className="rounded-xl border-2 border-white px-6 py-5">
        <h2 className="text-4xl font-extrabold">Route {best.id}</h2>
        <p className="mt-1 text-xl font-semibold tabular-nums">
          {formatMiles(best.distance_miles)}, {formatDuration(best.duration_minutes)}
        </p>
        <p className="mt-3 max-w-prose">{plan.explanation}</p>
        {plan.simulated && (
          <p className="mt-4 inline-block rounded bg-caution px-2 py-1 text-sm font-bold text-ink">
            Simulated storm, not real weather
          </p>
        )}
      </div>
    </section>
  )
}
