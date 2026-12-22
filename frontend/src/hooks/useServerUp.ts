import { useEffect, useState } from 'react'
import { serverIsUp } from '../api'

const CHECK_EVERY_MS = 5000

/** Checks the server while the page is open. On a free host this also keeps it awake. */
export function useServerUp(): boolean {
  const [up, setUp] = useState(true)
  useEffect(() => {
    const check = async () => setUp(await serverIsUp())
    check()
    const timer = setInterval(check, CHECK_EVERY_MS)
    return () => clearInterval(timer)
  }, [])
  return up
}
