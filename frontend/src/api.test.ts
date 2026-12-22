import { afterEach, expect, test, vi } from 'vitest'
import { planTrip } from './api'
import { searchPlaces } from './geocode'
import type { PlanRequest } from './types'

const signal = new AbortController().signal
const request = {} as PlanRequest

afterEach(() => vi.unstubAllGlobals())

function answer(body: BodyInit, status = 200) {
  const fetch = vi.fn().mockResolvedValue(new Response(body, { status }))
  vi.stubGlobal('fetch', fetch)
  return fetch
}

test('server errors keep the message for each field', async () => {
  const fields = { load_lb: ['Too heavy.'], origin: { lat: ['Bad.'] } }
  answer(JSON.stringify({ error: { message: 'Please check.', fields } }), 400)
  await expect(planTrip(request, signal)).rejects.toMatchObject({
    message: 'Please check.',
    fields: { load_lb: 'Too heavy.', origin: 'Check this value.' },
  })
})

test('an unreadable error still gives a useful message', async () => {
  answer('<h1>Bad gateway</h1>', 502)
  await expect(planTrip(request, signal)).rejects.toThrow('had a problem')
})

test('a server that is off gives a useful message', async () => {
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))
  await expect(planTrip(request, signal)).rejects.toThrow('could not be reached')
})

test('city search drops the state and builds a label', async () => {
  const city = { name: 'Dallas', admin1: 'Texas', country_code: 'US', latitude: 32.8, longitude: -96.8 }
  const fetch = answer(JSON.stringify({ results: [city] }))
  expect(await searchPlaces('Dallas, TX', signal)).toEqual([
    { label: 'Dallas, Texas, US', lat: 32.8, lon: -96.8 },
  ])
  expect(fetch.mock.calls[0]?.[0]).toContain('name=Dallas&')
})
