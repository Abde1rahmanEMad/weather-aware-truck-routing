import type { ReactNode } from 'react'

interface Props {
  id: string
  label: string
  hint?: string
  error?: string
  children: ReactNode
}

/** Label, input and message. The input should point at `${id}-note` with aria-describedby. */
export function Field({ id, label, hint, error, children }: Props) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold">
        {label}
      </label>
      {children}
      <p id={`${id}-note`} className={`mt-1 text-sm ${error ? 'text-danger' : 'text-asphalt'}`}>
        {error ?? hint}
      </p>
    </div>
  )
}
