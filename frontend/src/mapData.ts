import type { FeatureCollection, LineString, Point } from 'geojson'
import { riskColor } from './risk'
import type { Plan, PlannedRoute, Position } from './types'

/** Every route cut at its checkpoints. A stretch has the colour of the checkpoint it starts at. */
export function routeStretches(routes: PlannedRoute[], selectedId: string) {
  return {
    type: 'FeatureCollection',
    features: routes.flatMap((route) =>
      route.segments.map((coordinates, index) => ({
        type: 'Feature' as const,
        properties: {
          route: route.id,
          color: riskColor(route.checkpoints[index]?.level ?? 0),
          selected: route.id === selectedId,
        },
        geometry: { type: 'LineString' as const, coordinates },
      })),
    ),
  } satisfies FeatureCollection<LineString>
}

export function checkpointDots(route: PlannedRoute) {
  return {
    type: 'FeatureCollection',
    features: route.checkpoints.map((checkpoint, index) => ({
      type: 'Feature' as const,
      properties: { index, color: riskColor(checkpoint.level) },
      geometry: { type: 'Point' as const, coordinates: checkpoint.position },
    })),
  } satisfies FeatureCollection<Point>
}

/** One point with 49 plain properties (h0 to h48), so the slider only has to pick one. */
export function heatPoints(heatmap: Plan['heatmap']) {
  return {
    type: 'FeatureCollection',
    features: heatmap.points.map((point) => ({
      type: 'Feature' as const,
      properties: Object.fromEntries(point.levels.map((level, hour) => [`h${hour}`, level / 4])),
      geometry: { type: 'Point' as const, coordinates: point.position },
    })),
  } satisfies FeatureCollection<Point>
}

/** The checkpoint farthest from the other routes: the clearest place for a route's letter. */
export function badgePosition(route: PlannedRoute, routes: PlannedRoute[]): Position {
  const others = routes.filter((r) => r !== route).flatMap((r) => r.checkpoints)
  if (!others.length) return route.checkpoints[Math.floor(route.checkpoints.length / 2)]!.position
  const room = ({ position: [lon, lat] }: { position: Position }) =>
    Math.min(...others.map(({ position: p }) => Math.hypot(p[0] - lon, p[1] - lat)))
  return route.checkpoints.reduce((best, c) => (room(c) > room(best) ? c : best)).position
}

/** South-west and north-east corners of a box that holds every route. */
export function boundsOf(routes: PlannedRoute[]): [Position, Position] {
  const box: [Position, Position] = [
    [Infinity, Infinity],
    [-Infinity, -Infinity],
  ]
  for (const [lon, lat] of routes.flatMap((route) => route.segments.flat())) {
    box[0] = [Math.min(box[0][0], lon), Math.min(box[0][1], lat)]
    box[1] = [Math.max(box[1][0], lon), Math.max(box[1][1], lat)]
  }
  return box
}
