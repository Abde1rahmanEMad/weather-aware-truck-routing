export function formatMiles(miles: number): string {
  return `${Math.round(miles).toLocaleString('en-US')} mi`
}

export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60)
  const rest = Math.round(minutes % 60)
  return hours ? `${hours} h ${rest} min` : `${rest} min`
}

// Made once: creating a formatter is slow, using it is fast.
const clock = new Intl.DateTimeFormat('en-US', {
  weekday: 'short',
  hour: 'numeric',
  minute: '2-digit',
})

/** "Tue 4:30 AM" in the driver's own time zone. */
export function formatClock(time: Date | string): string {
  return clock.format(new Date(time))
}

export function nextHour(now = new Date()): Date {
  const next = new Date(now)
  next.setHours(now.getHours() + 1, 0, 0, 0)
  return next
}

/** The format a datetime-local input wants: 2026-12-22T09:00 */
export function toInputTime(time: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  const date = [time.getFullYear(), pad(time.getMonth() + 1), pad(time.getDate())].join('-')
  return `${date}T${pad(time.getHours())}:${pad(time.getMinutes())}`
}
