import type { Place } from './types'

const URL_BASE = 'https://geocoding-api.open-meteo.com/v1/search'

interface Result {
  name: string
  admin1?: string
  country_code: string
  latitude: number
  longitude: number
}

/** Find cities by name. "Dallas, TX" also works: the service only wants "Dallas". */
export async function searchPlaces(text: string, signal: AbortSignal): Promise<Place[]> {
  const name = text.split(',')[0]?.trim() ?? ''
  const response = await fetch(`${URL_BASE}?name=${encodeURIComponent(name)}&count=6`, { signal })
  if (!response.ok) throw new Error('City search failed')
  const data: { results?: Result[] } = await response.json()
  return (data.results ?? []).map((r) => ({
    label: [r.name, r.admin1, r.country_code].filter(Boolean).join(', '),
    lat: r.latitude,
    lon: r.longitude,
  }))
}
