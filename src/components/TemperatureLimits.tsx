import { useState, type FormEvent } from 'react'
import type { Result } from '../lib/supabase'
import { parseTemperature, SECTIONS, TEMPERATURE_HELP, type SectionLimits } from '../lib/temperature'
import { TemperatureInput } from './TemperatureInput'

type Props = { limits: SectionLimits[]; onSave: (limits: SectionLimits) => Promise<Result> }

export function TemperatureLimits({ limits, onSave }: Props) {
  return (
    <>
      <p className="mb-3 text-slate-600">
        Readings outside these limits are highlighted. Leave a box empty for no limit. Changes apply to new readings
        only.
      </p>
      <ul className="space-y-3">
        {SECTIONS.map((section) => {
          const current = limits.find((entry) => entry.section === section)
          return current && <LimitsForm key={section} current={current} onSave={onSave} />
        })}
      </ul>
    </>
  )
}

const toText = (value: number | null) => (value === null ? '' : String(value))

function LimitsForm({ current, onSave }: { current: SectionLimits; onSave: Props['onSave'] }) {
  const [lowest, setLowest] = useState(toText(current.min_c))
  const [highest, setHighest] = useState(toText(current.max_c))
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const { section } = current

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    const min_c = lowest.trim() ? parseTemperature(lowest) : null
    const max_c = highest.trim() ? parseTemperature(highest) : null
    if ((lowest.trim() && min_c === null) || (highest.trim() && max_c === null)) return setError(TEMPERATURE_HELP)
    if (min_c !== null && max_c !== null && min_c > max_c) {
      return setError('The lowest temperature must be below the highest.')
    }
    setBusy(true)
    setError('')
    const result = await onSave({ section, min_c, max_c })
    setBusy(false)
    if (!result.ok) setError(result.message)
  }

  return (
    <li className="rounded-xl border border-slate-200 bg-white p-3">
      <form onSubmit={submit} noValidate>
        <h3 className="text-lg font-bold">{section}</h3>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <div>
            <p className="mb-1 font-medium">Lowest</p>
            <TemperatureInput label={`${section} lowest`} value={lowest} onChange={setLowest} disabled={busy} />
          </div>
          <div>
            <p className="mb-1 font-medium">Highest</p>
            <TemperatureInput label={`${section} highest`} value={highest} onChange={setHighest} disabled={busy} />
          </div>
        </div>
        <p role="alert" className="mt-2 font-medium text-red-700 empty:hidden">
          {error}
        </p>
        <button
          disabled={busy}
          aria-label={`Save ${section} limits`}
          className="mt-3 h-12 w-full rounded-xl bg-teal-700 font-semibold text-white active:bg-teal-800 disabled:opacity-60"
        >
          {busy ? 'Saving…' : 'Save'}
        </button>
      </form>
    </li>
  )
}
