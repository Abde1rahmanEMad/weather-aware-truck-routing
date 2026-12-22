import { memo } from 'react'
import { formatClock, formatDuration, formatMiles } from '../format'
import { riskColor, riskLabel } from '../risk'
import { truckAt } from '../truck'
import type { Checkpoint, PlannedRoute, RiskLevel } from '../types'
import { RiskStrip } from './RiskStrip'

interface Props {
  route: PlannedRoute
  recommended: boolean
  selected: boolean
  time: number
  onSelect: (routeId: string) => void
  onTime: (time: number) => void
}

/** memo: while the clock moves, only the selected card has to be drawn again. */
export const RouteCard = memo(function RouteCard({
  route,
  recommended,
  selected,
  time,
  onSelect,
  onTime,
}: Props) {
  return (
    <article
      className={`rounded-xl p-4 ${selected ? 'bg-petrol text-frost' : 'bg-white hover:bg-mist/40'}`}
    >
      <button
        type="button"
        aria-pressed={selected}
        onClick={() => onSelect(route.id)}
        className="flex w-full items-center gap-3 rounded text-left"
      >
        <span className="font-sign text-5xl leading-none font-black">{route.id}</span>
        <span className="flex-1">
          <span className="block text-lg leading-tight font-bold">
            {formatDuration(route.duration_minutes)}
          </span>
          {formatMiles(route.distance_miles)}
        </span>
        {recommended && (
          <span className="rounded-md bg-hivis px-2 py-1 text-sm font-bold text-deep">
            Recommended
          </span>
        )}
      </button>

      <div className="relative mt-3">
        <RiskStrip route={route} />
        {selected && <Scrubber route={route} time={time} onTime={onTime} />}
      </div>

      <MilesByRisk miles={route.summary.miles_by_level} />
      {selected && <Details checkpoint={route.checkpoints[truckAt(route, time).checkpoint]!} />}
      {selected && route.summary.worst_index > 0 && (
        <button
          type="button"
          onClick={() => onTime(Date.parse(route.checkpoints[route.summary.worst_index]!.eta))}
          className="mt-3 rounded font-bold text-hivis underline underline-offset-4"
        >
          Go to the worst point
        </button>
      )}
    </article>
  )
})

/** Drag along the strip to drive the truck. Speed is steady, so miles and time match. */
function Scrubber({ route, time, onTime }: Pick<Props, 'route' | 'time' | 'onTime'>) {
  const start = Date.parse(route.checkpoints[0]!.eta)
  const length = route.duration_minutes * 60_000
  const share = Math.min(Math.max((time - start) / length, 0), 1)
  const mile = share * route.distance_miles
  return (
    <input
      type="range"
      className="scrub"
      aria-label={`Position along route ${route.id}`}
      aria-valuetext={`Mile ${Math.round(mile)}, ${formatClock(new Date(start + share * length))}`}
      min={0}
      max={route.distance_miles}
      step={5}
      value={mile}
      onChange={(event) =>
        onTime(start + (Number(event.target.value) / route.distance_miles) * length)
      }
    />
  )
}

function MilesByRisk({ miles }: { miles: number[] }) {
  const parts = miles
    .map((distance, level) => ({ distance, level: level as RiskLevel }))
    .filter(({ distance }) => distance > 0)
  return (
    <ul className="mt-2 flex flex-wrap gap-x-4 text-sm">
      {parts.map(({ distance, level }) => (
        <li key={level} className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full" style={{ background: riskColor(level) }} />
          {formatMiles(distance)} {riskLabel(level).toLowerCase()}
        </li>
      ))}
    </ul>
  )
}

function Details({ checkpoint }: { checkpoint: Checkpoint }) {
  const { level, reasons } = checkpoint
  return (
    <div className="mt-4 min-h-36 rounded-lg bg-deep p-3">
      <div className="flex items-baseline justify-between">
        <p>
          <strong>Mile {Math.round(checkpoint.mile)}</strong>, {formatClock(checkpoint.eta)}
        </p>
        <p className="font-bold" style={{ color: riskColor(level) }}>
          {riskLabel(level)}
        </p>
      </div>
      <dl className="mt-2 grid grid-cols-3 gap-2">
        {[
          ['Wind', `${Math.round(checkpoint.wind_mph)} mph`],
          ['Rain', `${checkpoint.rain_in_hr.toFixed(2)} in/hr`],
          ['Snow', `${checkpoint.snow_in_hr.toFixed(1)} in/hr`],
        ].map(([name, value]) => (
          <div key={name}>
            <dt className="text-sm text-mist">{name}</dt>
            <dd className="font-bold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      {reasons.length === 0 && <p className="mt-2 text-sm">No weather hazards here.</p>}
      {reasons.map((reason) => (
        <p key={reason} className="mt-2 text-sm">
          {reason}
        </p>
      ))}
    </div>
  )
}
