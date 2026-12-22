import { expect, test } from 'vitest'
import { formatDuration, formatClock, formatMiles, nextHour, toInputTime } from './format'

test('miles are rounded with a thousands separator', () => {
  expect(formatMiles(1234.6)).toBe('1,235 mi')
})

test('duration drops the hours when there are none', () => {
  expect(formatDuration(910)).toBe('15 h 10 min')
  expect(formatDuration(45)).toBe('45 min')
})

test('next hour can roll into the next year', () => {
  expect(toInputTime(nextHour(new Date(2026, 11, 31, 23, 20)))).toBe('2027-01-01T00:00')
})

test('clock shows the weekday and local time', () => {
  expect(formatClock(new Date(2026, 11, 22, 4, 30))).toBe('Tue 4:30 AM')
})
