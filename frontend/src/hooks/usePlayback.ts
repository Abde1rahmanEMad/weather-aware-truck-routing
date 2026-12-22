import { useEffect, useRef } from 'react'

const HOURS_PER_SECOND = 2

/** While playing, moves the hour forward on every frame and stops at the end. */
export function usePlayback(
  playing: boolean,
  hour: number,
  end: number,
  onTick: (hour: number) => void,
  onEnd: () => void,
) {
  const latest = useRef({ hour, end, onTick, onEnd })
  useEffect(() => {
    latest.current = { hour, end, onTick, onEnd }
  })

  useEffect(() => {
    if (!playing) return
    let previous = performance.now()
    let frame = requestAnimationFrame(function step(now) {
      const { hour, end, onTick, onEnd } = latest.current
      const next = hour + ((now - previous) / 1000) * HOURS_PER_SECOND
      previous = now
      onTick(Math.min(next, end))
      if (next >= end) onEnd()
      else frame = requestAnimationFrame(step)
    })
    return () => cancelAnimationFrame(frame)
  }, [playing])
}
