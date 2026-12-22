import { expect, test } from 'vitest'
import { formatDuration, formatMiles, nextHour } from './format'

test('miles are rounded with a thousands separator', () => {
  expect(formatMiles(1234.6)).toBe('1,235 mi')
})

test('duration drops the hours when there are none', () => {
  expect(formatDuration(910)).toBe('15 h 10 min')
  expect(formatDuration(45)).toBe('45 min')
})

test('next hour can roll into the next year', () => {
  expect(nextHour(new Date(2026, 11, 31, 23, 20))).toBe('2027-01-01T00:00')
})
