import { useState, type CSSProperties } from 'react'
import { formatClock } from '../format'
import { usePlayback } from '../hooks/usePlayback'
import { RISK_LEVELS } from '../risk'
import type { PlannedRoute } from '../types'

const HOUR_MS = 3_600_000
const LAST_HOUR = 48

interface Props {
  start: number
  route: PlannedRoute
  time: number
  onTime: (time: number) => void
}

/** Moves the clock. The heatmap, the truck and the checkpoint details all follow it. */
export function TimeDock({ start, route, time, onTime }: Props) {
  const [playing, setPlaying] = useState(false)
  const hour = Math.min(Math.max((time - start) / HOUR_MS, 0), LAST_HOUR)
  const setHour = (value: number) => onTime(start + value * HOUR_MS)
  usePlayback(playing, hour, LAST_HOUR, setHour, () => setPlaying(false))

  function togglePlay() {
    if (!playing && hour >= LAST_HOUR) setHour(0)
    setPlaying(!playing)
  }

  const percent = (eta: string) =>
    `${Math.min(Math.max((Date.parse(eta) - start) / HOUR_MS / LAST_HOUR, 0), 1) * 100}%`
  const drive = {
    '--from': percent(route.checkpoints[0]!.eta),
    '--to': percent(route.checkpoints[route.checkpoints.length - 1]!.eta),
  } as CSSProperties

  return (
    <section aria-label="Time" className="bg-petrol p-4 text-frost md:rounded-2xl md:shadow-2xl">
      <div className="flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={togglePlay}
          aria-label={playing ? 'Pause' : 'Play'}
          className="grid size-12 shrink-0 place-items-center rounded-full bg-hivis text-deep hover:bg-white"
        >
          <svg viewBox="0 0 24 24" className="size-6" fill="currentColor" aria-hidden="true">
            <path d={playing ? 'M6 4h4v16H6zM14 4h4v16h-4z' : 'M7 4l13 8-13 8z'} />
          </svg>
        </button>
        <p className="w-40 shrink-0 font-sign text-3xl whitespace-nowrap leading-none font-extrabold tabular-nums">
          {formatClock(new Date(start + hour * HOUR_MS))}
        </p>
        <input
          type="range"
          className="timeline md:w-auto md:flex-1"
          style={drive}
          aria-label="Hours after departure"
          aria-valuetext={formatClock(new Date(start + hour * HOUR_MS))}
          min={0}
          max={LAST_HOUR}
          step={0.5}
          value={hour}
          onChange={(event) => {
            setPlaying(false)
            setHour(Number(event.target.value))
          }}
        />
      </div>
      <ul aria-label="Risk colours" className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
        {RISK_LEVELS.map(({ label, color }) => (
          <li key={label} className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-full" style={{ background: color }} />
            {label}
          </li>
        ))}
      </ul>
    </section>
  )
}
