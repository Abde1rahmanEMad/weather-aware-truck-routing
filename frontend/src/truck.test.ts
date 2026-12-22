import { expect, test } from 'vitest'
import { pointAlong, truckAt } from './truck'
import type { PlannedRoute } from './types'

const at = (hour: number) => Date.UTC(2026, 11, 22) + hour * 3_600_000
const route = {
  checkpoints: [0, 1, 2].map((i) => ({ position: [i, 0], eta: new Date(at(i)).toISOString() })),
  segments: [
    [
      [0, 0],
      [1, 0],
    ],
    [
      [1, 0],
      [2, 0],
    ],
  ],
} as unknown as PlannedRoute

test('the truck waits at the start and stays at the destination', () => {
  expect(truckAt(route, at(-5))).toEqual({ position: [0, 0], checkpoint: 0 })
  expect(truckAt(route, at(30))).toEqual({ position: [2, 0], checkpoint: 2 })
})

test('between checkpoints it moves steadily', () => {
  expect(truckAt(route, at(1.25))).toEqual({ position: [1.25, 0], checkpoint: 1 })
  expect(truckAt(route, at(1.75)).checkpoint).toBe(2)
})

test('position follows the bends of the road', () => {
  expect(
    pointAlong(
      [
        [0, 0],
        [2, 0],
        [2, 2],
      ],
      0.75,
    ),
  ).toEqual([2, 1])
})
