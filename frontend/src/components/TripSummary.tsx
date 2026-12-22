import { formatClock } from '../format'
import type { Trip } from '../types'

const cityName = (label: string) => label.split(',')[0]

/** The finished form, folded into two lines. */
export function TripSummary({ trip, onEdit }: { trip: Trip; onEdit: () => void }) {
  return (
    <div>
      <div className="flex items-start justify-between gap-4">
        <h2 className="font-sign text-3xl leading-none font-extrabold">
          {cityName(trip.origin.label)} to {cityName(trip.destination.label)}
        </h2>
        <button
          type="button"
          onClick={onEdit}
          className="shrink-0 rounded-lg border-2 border-petrol px-3 py-1 font-bold hover:bg-petrol hover:text-hivis"
        >
          Edit trip
        </button>
      </div>
      <p className="mt-1.5 text-steel">
        Leaving {formatClock(trip.departure)} with {trip.load_lb.toLocaleString('en-US')} lb
      </p>
    </div>
  )
}
