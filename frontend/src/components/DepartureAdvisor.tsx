import { formatClock } from '../format'
import { riskColor, riskLabel } from '../risk'
import type { Plan } from '../types'

interface Props {
  plan: Plan
  busy: boolean
  onPick: (departure: string) => void
}

/** Worst risk for each departure over the next day. The server already did the comparison. */
export function DepartureAdvisor({ plan, busy, onPick }: Props) {
  const { departures, best_departure } = plan
  const now = departures[0]
  const best = departures[best_departure]
  if (!now || !best) return null

  return (
    <section aria-label="Best time to leave" className="rounded-xl bg-white p-4">
      <h3 className="font-bold">
        {best_departure === 0
          ? 'Leaving later does not lower the worst risk.'
          : `Leave ${formatClock(best.departure)} and the worst risk drops from ${riskLabel(now.level)} to ${riskLabel(best.level)}.`}
      </h3>
      <div className="mt-3 flex h-20 items-end gap-1.5">
        {departures.map((option, index) => (
          <button
            key={option.departure}
            type="button"
            disabled={busy || index === 0}
            onClick={() => onPick(option.departure)}
            aria-label={`Leave ${formatClock(option.departure)}: route ${option.route_id}, worst risk ${riskLabel(option.level)}`}
            title={`${formatClock(option.departure)}: ${riskLabel(option.level)}`}
            className={`flex-1 rounded-t-md border-b-4 hover:opacity-80 ${
              index === best_departure ? 'border-deep' : 'border-transparent'
            }`}
            style={{ height: `${30 + option.level * 17}%`, background: riskColor(option.level) }}
          />
        ))}
      </div>
      <div className="mt-1 flex justify-between text-sm text-steel">
        <span>{formatClock(now.departure)}</span>
        <span>{formatClock(departures[departures.length - 1]!.departure)}</span>
      </div>
    </section>
  )
}
