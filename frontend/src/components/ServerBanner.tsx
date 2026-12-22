/** Shown while the server does not answer. The page keeps checking and recovers by itself. */
export function ServerBanner() {
  return (
    <p role="status" className="bg-hivis px-6 py-3 text-deep">
      {import.meta.env.DEV ? (
        <>
          <strong>The planning server is off.</strong> Double-click <code>start.bat</code> in the
          project folder. This page connects by itself.
        </>
      ) : (
        <>
          <strong>Waking the planning server.</strong> This can take up to a minute.
        </>
      )}
    </p>
  )
}
