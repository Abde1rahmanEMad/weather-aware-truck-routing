import { expect, test } from 'vitest'
import { badgePosition, boundsOf, checkpointDots, heatPoints, routeStretches } from './mapData'
import { RISK_LEVELS } from './risk'
import type { Checkpoint, PlannedRoute, RiskLevel } from './types'

const checkpoint = (lon: number, level: RiskLevel, lat = 30) =>
  ({ position: [lon, lat], level }) as Checkpoint

const route = {
  id: 'A',
  checkpoints: [checkpoint(-100, 0), checkpoint(-99, 3), checkpoint(-98, 1)],
  segments: [
    [
      [-100, 30],
      [-99.5, 31],
      [-99, 30],
    ],
    [
      [-99, 30],
      [-98, 30],
    ],
  ],
} as PlannedRoute

test('each stretch takes the colour of the checkpoint it starts at', () => {
  const stretches = routeStretches([route, { ...route, id: 'B' }], 'B').features
  expect(stretches.map((f) => f.properties.color)).toEqual(
    [0, 3, 0, 3].map((level) => RISK_LEVELS[level]!.color),
  )
  expect(stretches.map((f) => f.properties.selected)).toEqual([false, false, true, true])
})

test('there is a dot for every checkpoint, the destination included', () => {
  expect(checkpointDots(route).features).toHaveLength(3)
})

test('heat points turn levels into weights from 0 to 1', () => {
  const heat = heatPoints({ start: '', points: [{ position: [0, 0], levels: [0, 2, 4] }] })
  expect(heat.features[0]?.properties).toEqual({ h0: 0, h1: 0.5, h2: 1 })
})

test('a route letter sits where the routes are farthest apart', () => {
  const detour = {
    ...route,
    checkpoints: [checkpoint(-100, 0), checkpoint(-99, 0, 35), checkpoint(-98, 0)],
  }
  expect(badgePosition(detour, [route, detour])).toEqual([-99, 35])
})

test('bounds cover the whole line, not only the checkpoints', () => {
  expect(boundsOf([route])).toEqual([
    [-100, 30],
    [-98, 31],
  ])
})
