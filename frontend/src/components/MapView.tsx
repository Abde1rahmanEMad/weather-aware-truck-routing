import {
  Map as MapLibre,
  Marker,
  NavigationControl,
  setWorkerUrl,
  type GeoJSONSource,
} from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import { useEffect, useRef, useState } from 'react'
import { badgePosition, boundsOf, checkpointDots, heatPoints, routeStretches } from '../mapData'
import { addLayers, repaint } from '../mapStyle'
import { truckAt } from '../truck'
import type { Plan } from '../types'

// The map prepares its data in a background thread. Vite has to tell it where that file is.
setWorkerUrl(workerUrl)

const STYLE_URL = 'https://tiles.openfreemap.org/styles/positron'
const USA: [[number, number], [number, number]] = [
  [-125, 24],
  [-66, 50],
]
const HOUR_MS = 3_600_000
const TRUCK_ICON =
  '<svg viewBox="0 0 24 24" width="22" fill="currentColor"><path d="M1 6h13v10H1zM15 9h4l4 4v3h-8z"/><circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="18" r="2.5"/></svg>'

interface Props {
  plan: Plan | null
  selectedId: string
  time: number
  onSelect: (routeId: string) => void
  onTime: (time: number) => void
}

export function MapView({ plan, selectedId, time, onSelect, onTime }: Props) {
  const container = useRef<HTMLDivElement>(null)
  const [map, setMap] = useState<MapLibre | null>(null)
  const truck = useRef<Marker | null>(null)
  const [failed, setFailed] = useState(false)
  const selected = plan?.routes.find((route) => route.id === selectedId)

  // Create the map once. Later changes only replace the data inside it.
  useEffect(() => {
    const created = new MapLibre({
      container: container.current!,
      style: STYLE_URL,
      bounds: USA,
      attributionControl: { compact: true },
    })
    created.addControl(new NavigationControl({ showCompass: false }), 'top-right')
    created.on('style.load', () => {
      repaint(created)
      addLayers(created)
      setFailed(false)
      setMap(created)
    })
    created.on('error', () => setFailed(!created.isStyleLoaded()))
    return () => {
      setMap(null)
      truck.current = null
      created.remove()
    }
  }, [])

  // A new plan: weather points and zoom.
  useEffect(() => {
    if (!map || !plan) return
    map.getSource<GeoJSONSource>('heat')?.setData(heatPoints(plan.heatmap))
    const large = map.getContainer().clientHeight > 600
    map.fitBounds(boundsOf(plan.routes), {
      padding: large ? { top: 70, bottom: 190, left: 70, right: 70 } : 45,
    })
  }, [map, plan])

  // A new selection: lines, dots and the letter on each route.
  useEffect(() => {
    if (!map || !plan || !selected) return
    map.getSource<GeoJSONSource>('routes')?.setData(routeStretches(plan.routes, selected.id))
    map.getSource<GeoJSONSource>('checkpoints')?.setData(checkpointDots(selected))

    const badges = plan.routes.map((route) => {
      const element = document.createElement('button')
      element.type = 'button'
      element.className = 'route-badge'
      element.textContent = route.id
      element.setAttribute('aria-label', `Select route ${route.id}`)
      element.setAttribute('aria-pressed', String(route === selected))
      element.onclick = () => onSelect(route.id)
      return new Marker({ element }).setLngLat(badgePosition(route, plan.routes)).addTo(map)
    })
    return () => badges.forEach((badge) => badge.remove())
  }, [map, plan, selected, onSelect])

  useEffect(() => {
    if (!map || !selected) return
    truck.current ??= createTruck()
    truck.current.setLngLat(truckAt(selected, time).position).addTo(map)
  }, [map, selected, time])

  // The slider only changes which of the 49 values the heatmap reads, once per screen frame.
  const heatStart = plan ? Date.parse(plan.heatmap.start) : 0
  const hour = Math.min(Math.max(Math.round((time - heatStart) / HOUR_MS), 0), 48)
  useEffect(() => {
    if (!map || !plan) return
    const frame = requestAnimationFrame(() =>
      map.setPaintProperty('heat', 'heatmap-weight', ['get', `h${hour}`]),
    )
    return () => cancelAnimationFrame(frame)
  }, [map, plan, hour])

  useEffect(() => {
    if (!map || !selected) return
    const subscriptions = [
      map.on('click', 'other-routes', (event) => onSelect(event.features?.[0]?.properties.route)),
      map.on('click', 'checkpoints', (event) => {
        const checkpoint = selected.checkpoints[event.features?.[0]?.properties.index]
        if (checkpoint) onTime(Date.parse(checkpoint.eta))
      }),
      ...['other-routes', 'checkpoints'].flatMap((layer) => [
        map.on('mouseenter', layer, () => (map.getCanvas().style.cursor = 'pointer')),
        map.on('mouseleave', layer, () => (map.getCanvas().style.cursor = '')),
      ]),
    ]
    return () => subscriptions.forEach((subscription) => subscription.unsubscribe())
  }, [map, selected, onSelect, onTime])

  return (
    <div className="relative size-full bg-petrol">
      <div ref={container} className="size-full" role="region" aria-label="Map of the routes" />
      {failed && (
        <p className="absolute inset-x-4 top-4 rounded-lg bg-white p-3 text-center">
          The map could not load. Check your connection and reload the page.
        </p>
      )}
    </div>
  )
}

function createTruck(): Marker {
  const element = document.createElement('div')
  element.className = 'truck'
  element.innerHTML = TRUCK_ICON
  return new Marker({ element })
}
