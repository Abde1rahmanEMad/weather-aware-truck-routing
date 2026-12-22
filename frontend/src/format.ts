export function formatMiles(miles: number): string {
  return `${Math.round(miles).toLocaleString('en-US')} mi`
}

export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60)
  const rest = Math.round(minutes % 60)
  return hours ? `${hours} h ${rest} min` : `${rest} min`
}

/** The next full hour in the format a datetime-local input wants: 2026-12-22T09:00 */
export function nextHour(now = new Date()): string {
  const next = new Date(now)
  next.setHours(now.getHours() + 1, 0, 0, 0)
  const pad = (n: number) => String(n).padStart(2, '0')
  const date = [next.getFullYear(), pad(next.getMonth() + 1), pad(next.getDate())].join('-')
  return `${date}T${pad(next.getHours())}:00`
}
