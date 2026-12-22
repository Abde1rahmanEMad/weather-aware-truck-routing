import { useState, type FormEvent } from 'react'
import { nextHour } from '../format'
import type { Place, PlanRequest } from '../types'
import { Field } from './Field'
import { PlaceInput } from './PlaceInput'

interface Props {
  busy: boolean
  serverErrors: Record<string, string>
  onSubmit: (request: PlanRequest) => void
}

export function TripForm({ busy, serverErrors, onSubmit }: Props) {
  const [origin, setOrigin] = useState<Place | null>(null)
  const [destination, setDestination] = useState<Place | null>(null)
  const [departure, setDeparture] = useState(nextHour)
  const [load, setLoad] = useState('35000')
  const [interval, setInterval] = useState('25')
  const [storm, setStorm] = useState(false)
  const [missing, setMissing] = useState<Record<string, string>>({})

  // Only "is it filled in?" is checked here. The real limits live on the server.
  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const empty: Record<string, string> = {}
    if (!origin) empty.origin = 'Choose a city from the list.'
    if (!destination) empty.destination = 'Choose a city from the list.'
    if (!departure) empty.departure = 'Choose a date and time.'
    if (!load) empty.load_lb = 'Enter the load weight.'
    setMissing(empty)
    if (!origin || !destination || Object.keys(empty).length) return

    onSubmit({
      origin: { lat: origin.lat, lon: origin.lon },
      destination: { lat: destination.lat, lon: destination.lon },
      departure: new Date(departure).toISOString(),
      load_lb: Number(load),
      interval_miles: Number(interval),
      scenario: storm ? 'storm' : 'live',
    })
  }

  const errors = { ...serverErrors, ...missing }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-3">
      <PlaceInput
        id="origin"
        label="From"
        error={origin ? serverErrors.origin : missing.origin}
        onChange={setOrigin}
      />
      <PlaceInput
        id="destination"
        label="To"
        error={destination ? serverErrors.destination : missing.destination}
        onChange={setDestination}
      />

      <Field id="departure" label="Departure" hint="In your local time" error={errors.departure}>
        <input
          id="departure"
          type="datetime-local"
          className="input"
          aria-invalid={Boolean(errors.departure)}
          aria-describedby="departure-note"
          value={departure}
          onChange={(event) => setDeparture(event.target.value)}
        />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field id="load" label="Load (lb)" error={errors.load_lb}>
          <input
            id="load"
            type="number"
            min="0"
            step="1000"
            className="input"
            aria-invalid={Boolean(errors.load_lb)}
            aria-describedby="load-note"
            value={load}
            onChange={(event) => setLoad(event.target.value)}
          />
        </Field>
        <Field id="interval" label="Check weather every" error={errors.interval_miles}>
          <select
            id="interval"
            className="input"
            aria-describedby="interval-note"
            value={interval}
            onChange={(event) => setInterval(event.target.value)}
          >
            <option value="10">10 miles</option>
            <option value="25">25 miles</option>
            <option value="50">50 miles</option>
          </select>
        </Field>
      </div>

      <label className="flex items-center gap-2 py-1">
        <input
          type="checkbox"
          className="size-4 accent-ink"
          checked={storm}
          onChange={(event) => setStorm(event.target.checked)}
        />
        Use a simulated storm (demo)
      </label>

      <button
        type="submit"
        disabled={busy}
        className="w-full rounded-md bg-ink px-4 py-3 font-bold text-white hover:bg-asphalt disabled:opacity-60"
      >
        {busy ? 'Comparing routes…' : 'Compare routes'}
      </button>
    </form>
  )
}
