// Mirrors the JSON of POST /api/plan/ (see backend/routing/serializers.py).

/** 0 Low, 1 Moderate, 2 High, 3 Severe, 4 No Travel */
export type RiskLevel = 0 | 1 | 2 | 3 | 4

/** [longitude, latitude] */
export type Position = [number, number]

export interface Place {
  label: string
  lat: number
  lon: number
}

/** What the driver asked for. The form edits it, and the results show it. */
export interface Trip {
  origin: Place
  destination: Place
  departure: string
  load_lb: number
  interval_miles: number
  storm: boolean
  /** Keeps the demo storm in place when the driver tries a later departure. */
  storm_start?: string
}

export interface PlanRequest {
  origin: { lat: number; lon: number }
  destination: { lat: number; lon: number }
  departure: string
  load_lb: number
  interval_miles: number
  scenario: 'live' | 'storm'
  storm_start?: string
}

export interface Checkpoint {
  mile: number
  position: Position
  eta: string
  wind_mph: number
  rain_in_hr: number
  snow_in_hr: number
  level: RiskLevel
  reasons: string[]
}

export interface RouteSummary {
  miles_by_level: number[]
  no_travel_count: number
  severe_miles: number
  high_miles: number
  average_risk: number
  worst_index: number
  blocked: boolean
}

export interface PlannedRoute {
  id: string
  distance_miles: number
  duration_minutes: number
  summary: RouteSummary
  checkpoints: Checkpoint[]
  segments: Position[][]
}

export interface Plan {
  simulated: boolean
  recommended_id: string
  all_blocked: boolean
  explanation: string
  routes: PlannedRoute[]
  departures: { departure: string; route_id: string; level: RiskLevel }[]
  best_departure: number
  heatmap: {
    start: string
    points: { position: Position; levels: RiskLevel[] }[]
  }
}
