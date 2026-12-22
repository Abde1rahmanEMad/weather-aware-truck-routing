import type { RiskLevel } from './types'

/** Index = risk level sent by the server. */
export const RISK_LEVELS = [
  { label: 'Low', color: '#2ca05a' },
  { label: 'Moderate', color: '#ebc31c' },
  { label: 'High', color: '#f28e1c' },
  { label: 'Severe', color: '#d93a2b' },
  { label: 'No Travel', color: '#5b2a86' },
] as const

const ROUTE_COLORS: Record<string, string> = { A: '#2563eb', B: '#c026d3', C: '#0e7490' }

export function riskColor(level: RiskLevel): string {
  return RISK_LEVELS[level].color
}

export function routeColor(id: string): string {
  return ROUTE_COLORS[id] ?? '#4a5753'
}
