import type { FeatureCollection, LineString, MultiLineString, Point } from 'geojson'
import { riskColor, routeColor } from './risk'
import type { PlannedRoute, Position } from './types'

/** Every route as one line in its own colour. */
export function routeLines(routes: PlannedRoute[], selectedId: string) {
  return {
    type: 'FeatureCollection',
    features: routes.map((route) => ({
      type: 'Feature',
      properties: {
        id: route.id,
        color: routeColor(route.id),
        selected: route.id === selectedId,
      },
      geometry: { type: 'MultiLineString', coordinates: route.segments },
    })),
  } satisfies FeatureCollection<MultiLineString>
}

/** One route cut at its checkpoints. Each stretch has the colour of the checkpoint it starts at. */
export function riskStretches(route: PlannedRoute) {
  return {
    type: 'FeatureCollection',
    features: route.segments.map((coordinates, index) => ({
      type: 'Feature',
      properties: { color: riskColor(route.checkpoints[index]?.level ?? 0) },
      geometry: { type: 'LineString', coordinates },
    })),
  } satisfies FeatureCollection<LineString>
}

export function checkpointDots(route: PlannedRoute) {
  return {
    type: 'FeatureCollection',
    features: route.checkpoints.map((checkpoint, index) => ({
      type: 'Feature',
      properties: { index, color: riskColor(checkpoint.level) },
      geometry: { type: 'Point', coordinates: checkpoint.position },
    })),
  } satisfies FeatureCollection<Point>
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
