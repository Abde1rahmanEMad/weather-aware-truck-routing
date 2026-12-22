import { Map as MapLibre, NavigationControl, setWorkerUrl, type GeoJSONSource } from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import { useEffect, useRef, useState } from 'react'
import { boundsOf, checkpointDots, riskStretches, routeLines } from '../mapData'
import type { Plan } from '../types'

// The map prepares its data in a background thread. Vite has to tell it where that file is.
setWorkerUrl(workerUrl)

const STYLE_URL = 'https://tiles.openfreemap.org/styles/positron'
const USA: [[number, number], [number, number]] = [[-125, 24], [-66, 50]]
const NOTHING = { type: 'FeatureCollection' as const, features: [] }

interface Props {
  plan: Plan | null
  selectedId: string
  onSelect: (routeId: string) => void
}

export function MapView({ plan, selectedId, onSelect }: Props) {
  const container = useRef<HTMLDivElement>(null)
  const [map, setMap] = useState<MapLibre | null>(null)
  const [failed, setFailed] = useState(false)

  // Create the map once. Later changes only replace the data inside it.
  useEffect(() => {
    const created = new MapLibre({
      container: container.current!,
      style: STYLE_URL,
      bounds: USA,
      attributionControl: { compact: true },
    })
    created.addControl(new NavigationControl({ showCompass: false }), 'bottom-right')
    created.on('load', () => {
      addLayers(created)
      setFailed(false)
      setMap(created)
    })
    created.on('error', () => setFailed(!created.isStyleLoaded()))
    return () => {
      setMap(null)
      created.remove()
    }
  }, [])

  useEffect(() => {
    if (!map) return
    const selected = plan?.routes.find((route) => route.id === selectedId)
    setData(map, 'routes', plan ? routeLines(plan.routes, selectedId) : NOTHING)
    setData(map, 'risk', selected ? riskStretches(selected) : NOTHING)
    setData(map, 'checkpoints', selected ? checkpointDots(selected) : NOTHING)
  }, [map, plan, selectedId])

  useEffect(() => {
    if (!map || !plan) return
    const { clientWidth, clientHeight } = map.getContainer()
    // On large screens, leave room for the sign in the top left corner.
    const top = clientWidth > 700 && clientHeight > 600 ? 230 : 40
    map.fitBounds(boundsOf(plan.routes), { padding: { top, bottom: 60, left: 50, right: 50 } })
  }, [map, plan])

  useEffect(() => {
    if (!map) return
    const subscription = map.on('click', 'routes', (event) => {
      onSelect(event.features?.[0]?.properties.id)
    })
    return () => subscription.unsubscribe()
  }, [map, onSelect])

  return (
    <div className="relative size-full">
      <div ref={container} className="size-full" role="region" aria-label="Map of the routes" />
      {failed && (
        <p className="absolute inset-x-4 bottom-12 rounded-md bg-white p-3 text-center">
          The map could not load. Check your connection and reload the page.
        </p>
      )}
    </div>
  )
}

function setData(map: MapLibre, source: string, data: Parameters<GeoJSONSource['setData']>[0]) {
  map.getSource<GeoJSONSource>(source)?.setData(data)
}

/** Drawn from bottom to top: all routes, then risk on the selected route, then its checkpoints. */
function addLayers(map: MapLibre) {
  for (const id of ['routes', 'risk', 'checkpoints']) {
    map.addSource(id, { type: 'geojson', data: NOTHING })
  }
  const round = { 'line-cap': 'round', 'line-join': 'round' } as const
  map.addLayer({
    id: 'routes-casing',
    type: 'line',
    source: 'routes',
    layout: round,
    paint: { 'line-color': '#fff', 'line-width': ['case', ['get', 'selected'], 14, 8] },
  })
  map.addLayer({
    id: 'routes',
    type: 'line',
    source: 'routes',
    layout: { ...round, 'line-sort-key': ['case', ['get', 'selected'], 1, 0] },
    paint: {
      'line-color': ['get', 'color'],
      'line-width': ['case', ['get', 'selected'], 11, 5],
    },
  })
  map.addLayer({
    id: 'risk',
    type: 'line',
    source: 'risk',
    layout: round,
    paint: { 'line-color': ['get', 'color'], 'line-width': 5 },
  })
  map.addLayer({
    id: 'checkpoints',
    type: 'circle',
    source: 'checkpoints',
    paint: {
      'circle-color': ['get', 'color'],
      'circle-radius': 6,
      'circle-stroke-color': '#fff',
      'circle-stroke-width': 2,
    },
  })
  map.on('mouseenter', 'routes', () => (map.getCanvas().style.cursor = 'pointer'))
  map.on('mouseleave', 'routes', () => (map.getCanvas().style.cursor = ''))
}
