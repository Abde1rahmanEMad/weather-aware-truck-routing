import type { PlannedRoute, Position } from './types'

export interface TruckState {
  position: Position
  /** The checkpoint closest in time. */
  checkpoint: number
}

/** Where the truck is at a given moment, assuming steady speed between checkpoints. */
export function truckAt(route: PlannedRoute, time: number): TruckState {
  const etas = route.checkpoints.map((checkpoint) => Date.parse(checkpoint.eta))
  const last = etas.length - 1
  if (time <= etas[0]!) return { position: route.checkpoints[0]!.position, checkpoint: 0 }
  if (time >= etas[last]!) return { position: route.checkpoints[last]!.position, checkpoint: last }

  const next = etas.findIndex((eta) => eta > time)
  const share = (time - etas[next - 1]!) / (etas[next]! - etas[next - 1]!)
  return {
    position: pointAlong(route.segments[next - 1]!, share),
    checkpoint: share < 0.5 ? next - 1 : next,
  }
}

/** The point at a share (0 to 1) of a line's length. */
export function pointAlong(line: Position[], share: number): Position {
  const steps = line.slice(1).map((b, i) => Math.hypot(b[0] - line[i]![0], b[1] - line[i]![1]))
  let left = share * steps.reduce((sum, step) => sum + step, 0)
  for (const [i, step] of steps.entries()) {
    if (left <= step && step > 0) {
      const [a, b] = [line[i]!, line[i + 1]!]
      return [a[0] + ((b[0] - a[0]) * left) / step, a[1] + ((b[1] - a[1]) * left) / step]
    }
    left -= step
  }
  return line[line.length - 1]!
}
