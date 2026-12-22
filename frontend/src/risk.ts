import type { RiskLevel } from './types'

/** Index = risk level sent by the server. Chosen to glow on the dark map. */
export const RISK_LEVELS = [
  { label: 'Low', color: '#4fd1a5' },
  { label: 'Moderate', color: '#ffd23f' },
  { label: 'High', color: '#ff9233' },
  { label: 'Severe', color: '#ff4b3e' },
  { label: 'No Travel', color: '#d43bd9' },
] as const

export function riskColor(level: RiskLevel): string {
  return RISK_LEVELS[level].color
}

export function riskLabel(level: RiskLevel): string {
  return RISK_LEVELS[level].label
}
