import type { Map as MapLibre } from 'maplibre-gl'
import { RISK_LEVELS } from './risk'

const LAND = '#0e4552'
const WATER = '#08303b'
const AREA = '#114c59'
const ROAD = '#1f6471'
const TEXT = '#a9cbca'
const HALO = '#0b3c49'

const NOTHING = { type: 'FeatureCollection' as const, features: [] }

/** Repaint the plain grey map in our colours, so only the routes stand out. */
export function repaint(map: MapLibre) {
  for (const { id, type } of map.getStyle().layers) {
    const isWater = id.startsWith('water')
    if (type === 'background') map.setPaintProperty(id, 'background-color', LAND)
    if (type === 'fill') map.setPaintProperty(id, 'fill-color', isWater ? WATER : AREA)
    if (type === 'line') map.setPaintProperty(id, 'line-color', isWater ? WATER : ROAD)
    if (type === 'symbol') {
      map.setPaintProperty(id, 'text-color', TEXT)
      map.setPaintProperty(id, 'text-halo-color', HALO)
    }
  }
}

/** Drawn from bottom to top: weather, glow, routes, dots. City names stay readable above routes. */
export function addLayers(map: MapLibre) {
  for (const id of ['heat', 'routes', 'checkpoints']) {
    map.addSource(id, { type: 'geojson', data: NOTHING })
  }
  const names = map.getStyle().layers.find((layer) => layer.type === 'symbol')?.id
  const round = { 'line-cap': 'round', 'line-join': 'round' } as const
  const [, moderate, high, severe, noTravel] = RISK_LEVELS

  map.addLayer(
    {
      id: 'heat',
      type: 'heatmap',
      source: 'heat',
      paint: {
        'heatmap-weight': ['get', 'h0'],
        'heatmap-intensity': 1.1,
        'heatmap-opacity': 0.75,
        // Doubles with every zoom step, so a blob always covers the same area of land.
        'heatmap-radius': ['interpolate', ['exponential', 2], ['zoom'], 3, 14, 9, 900],
        'heatmap-color': [
          'interpolate',
          ['linear'],
          ['heatmap-density'],
          0,
          'rgba(255, 210, 63, 0)',
          0.25,
          'rgba(255, 210, 63, 0.45)',
          0.45,
          moderate.color,
          0.65,
          high.color,
          0.85,
          severe.color,
          1,
          noTravel.color,
        ],
      },
    },
    names,
  )
  map.addLayer(
    {
      id: 'other-routes',
      type: 'line',
      source: 'routes',
      filter: ['!', ['get', 'selected']],
      layout: round,
      paint: { 'line-color': ['get', 'color'], 'line-width': 4, 'line-opacity': 0.55 },
    },
    names,
  )
  map.addLayer(
    {
      id: 'glow',
      type: 'line',
      source: 'routes',
      filter: ['get', 'selected'],
      layout: round,
      paint: {
        'line-color': ['get', 'color'],
        'line-width': 26,
        'line-blur': 20,
        'line-opacity': 0.8,
      },
    },
    names,
  )
  map.addLayer(
    {
      id: 'selected-edge',
      type: 'line',
      source: 'routes',
      filter: ['get', 'selected'],
      layout: round,
      paint: { 'line-color': '#062831', 'line-width': 11 },
    },
    names,
  )
  map.addLayer(
    {
      id: 'selected-route',
      type: 'line',
      source: 'routes',
      filter: ['get', 'selected'],
      layout: round,
      paint: { 'line-color': ['get', 'color'], 'line-width': 7 },
    },
    names,
  )
  map.addLayer({
    id: 'checkpoints',
    type: 'circle',
    source: 'checkpoints',
    paint: {
      'circle-color': '#062831',
      'circle-radius': 4,
      'circle-stroke-color': ['get', 'color'],
      'circle-stroke-width': 2.5,
    },
  })
}
