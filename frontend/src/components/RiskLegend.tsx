import { RISK_LEVELS } from '../risk'

export function RiskLegend() {
  return (
    <ul
      aria-label="Risk colours"
      className="flex flex-wrap gap-x-4 gap-y-1 rounded-md bg-white px-3 py-2 text-sm shadow"
    >
      {RISK_LEVELS.map(({ label, color }) => (
        <li key={label} className="flex items-center gap-1.5">
          <span className="size-3 rounded-full" style={{ background: color }} />
          {label}
        </li>
      ))}
    </ul>
  )
}
