import { expect, test } from 'vitest'
import { boundsOf, checkpointDots, riskStretches, routeLines } from './mapData'
import { RISK_LEVELS } from './risk'
import type { Checkpoint, PlannedRoute, RiskLevel } from './types'

const checkpoint = (lon: number, level: RiskLevel) => ({ position: [lon, 30], level }) as Checkpoint

const route = {
  id: 'A',
  checkpoints: [checkpoint(-100, 0), checkpoint(-99, 3), checkpoint(-98, 1)],
  segments: [
    [[-100, 30], [-99.5, 31], [-99, 30]],
    [[-99, 30], [-98, 30]],
  ],
} as PlannedRoute

test('each stretch takes the colour of the checkpoint it starts at', () => {
  const colors = riskStretches(route).features.map((f) => f.properties.color)
  expect(colors).toEqual([RISK_LEVELS[0].color, RISK_LEVELS[3].color])
})

test('there is a dot for every checkpoint, the destination included', () => {
  expect(checkpointDots(route).features).toHaveLength(3)
})

test('only the selected route is marked', () => {
  const lines = routeLines([route, { ...route, id: 'B' }], 'B')
  expect(lines.features.map((f) => f.properties.selected)).toEqual([false, true])
})

test('bounds cover the whole line, not only the checkpoints', () => {
  expect(boundsOf([route])).toEqual([[-100, 30], [-98, 31]])
})
