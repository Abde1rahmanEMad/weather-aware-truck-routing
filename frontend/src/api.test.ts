import { afterEach, expect, test, vi } from 'vitest'
import { planTrip, toRequest } from './api'
import { searchPlaces } from './geocode'
import type { Trip } from './types'

const signal = new AbortController().signal
const request: Trip = {
  origin: { label: 'Dallas', lat: 32.8, lon: -96.8 },
  destination: { label: 'Denver', lat: 39.7, lon: -105 },
  departure: '2026-12-22T09:00:00Z',
  load_lb: 35000,
  interval_miles: 25,
  storm: false,
}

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

test('a server that is off is waited for, then asked again', async () => {
  const off = new TypeError('Failed to fetch')
  const fetch = vi
    .fn()
    .mockRejectedValueOnce(off)
    .mockResolvedValueOnce(new Response('{"status":"ok"}'))
    .mockResolvedValueOnce(new Response('{"recommended_id":"A"}'))
  vi.stubGlobal('fetch', fetch)
  expect(await planTrip(request, signal)).toEqual({ recommended_id: 'A' })
  expect(fetch).toHaveBeenCalledTimes(3)
})

test('the storm start is only sent with the storm demo', () => {
  const start = '2026-12-22T06:00:00Z'
  expect(toRequest({ ...request, storm_start: start })).not.toHaveProperty('storm_start')
  expect(toRequest({ ...request, storm: true, storm_start: start })).toMatchObject({
    scenario: 'storm',
    storm_start: start,
  })
})

test('city search drops the state and builds a label', async () => {
  const city = {
    name: 'Dallas',
    admin1: 'Texas',
    country_code: 'US',
    latitude: 32.8,
    longitude: -96.8,
  }
  const fetch = answer(JSON.stringify({ results: [city] }))
  expect(await searchPlaces('Dallas, TX', signal)).toEqual([
    { label: 'Dallas, Texas, US', lat: 32.8, lon: -96.8 },
  ])
  expect(fetch.mock.calls[0]?.[0]).toContain('name=Dallas&')
})
