import { riskColor } from '../risk'
import type { PlannedRoute } from '../types'

/** The whole route pulled straight, start on the left. Each block is one stretch of road. */
export function RiskStrip({ route }: { route: PlannedRoute }) {
  return (
    <div className="flex h-7 gap-px overflow-hidden rounded-md" aria-hidden="true">
      {route.segments.map((_, index) => {
        const start = route.checkpoints[index]!
        const end = route.checkpoints[index + 1]!
        return (
          <span
            key={start.mile}
            style={{ flexGrow: end.mile - start.mile, background: riskColor(start.level) }}
          />
        )
      })}
    </div>
  )
}
