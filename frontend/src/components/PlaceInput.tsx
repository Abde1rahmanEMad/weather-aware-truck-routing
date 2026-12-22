import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { searchPlaces } from '../geocode'
import type { Place } from '../types'
import { Field } from './Field'

const TYPING_PAUSE_MS = 300

interface Props {
  id: string
  label: string
  initial?: Place
  error?: string
  onChange: (place: Place | null) => void
}

/** City search box. Typing clears the chosen place, picking a suggestion sets it. */
export function PlaceInput({ id, label, initial, error, onChange }: Props) {
  const [text, setText] = useState(initial?.label ?? '')
  const [options, setOptions] = useState<Place[]>([])
  const [active, setActive] = useState(0)
  const [message, setMessage] = useState('')
  const timer = useRef<number>(undefined)
  const search = useRef<AbortController>(undefined)

  function stopSearch() {
    window.clearTimeout(timer.current)
    search.current?.abort()
  }
  useEffect(() => stopSearch, [])

  function handleType(value: string) {
    stopSearch()
    setText(value)
    setOptions([])
    setMessage('')
    onChange(null)
    if (value.trim().length >= 2) {
      timer.current = window.setTimeout(() => runSearch(value), TYPING_PAUSE_MS)
    }
  }

  async function runSearch(value: string) {
    const controller = new AbortController()
    search.current = controller
    try {
      const places = await searchPlaces(value, controller.signal)
      if (controller.signal.aborted) return
      setOptions(places)
      setActive(0)
      setMessage(places.length ? '' : 'No city found. Check the spelling.')
    } catch {
      if (!controller.signal.aborted) {
        setMessage('City search is not responding. Check your connection and type again.')
      }
    }
  }

  function pick(place: Place) {
    stopSearch()
    setText(place.label)
    setOptions([])
    onChange(place)
  }

  function handleKey(event: KeyboardEvent) {
    const place = options[active]
    if (!place) return
    if (event.key === 'ArrowDown') setActive((active + 1) % options.length)
    else if (event.key === 'ArrowUp') setActive((active - 1 + options.length) % options.length)
    else if (event.key === 'Enter') pick(place)
    else if (event.key === 'Escape') setOptions([])
    else return
    event.preventDefault()
  }

  return (
    <Field id={id} label={label} error={message || error}>
      <div className="relative">
        <input
          id={id}
          className="input"
          placeholder="Type a city"
          autoComplete="off"
          role="combobox"
          aria-expanded={options.length > 0}
          aria-controls={`${id}-list`}
          aria-activedescendant={options.length ? `${id}-${active}` : undefined}
          aria-invalid={Boolean(error)}
          aria-describedby={`${id}-note`}
          value={text}
          onChange={(event) => handleType(event.target.value)}
          onKeyDown={handleKey}
          onBlur={() => setOptions([])}
        />
        {options.length > 0 && (
          <ul
            id={`${id}-list`}
            role="listbox"
            aria-label={`${label} suggestions`}
            className="absolute z-10 mt-1 w-full overflow-hidden rounded-md border-2 border-petrol bg-white shadow-lg"
          >
            {options.map((place, index) => (
              <li
                key={`${place.lat},${place.lon}`}
                id={`${id}-${index}`}
                role="option"
                aria-selected={index === active}
                className={`cursor-pointer px-3 py-2 ${index === active ? 'bg-frost' : ''}`}
                onMouseEnter={() => setActive(index)}
                onMouseDown={(event) => event.preventDefault()} // keep focus so the click counts
                onClick={() => pick(place)}
              >
                {place.label}
              </li>
            ))}
          </ul>
        )}
      </div>
    </Field>
  )
}
