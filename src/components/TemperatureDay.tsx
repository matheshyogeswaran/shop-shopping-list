import { useState, type FormEvent } from 'react'
import type { Result } from '../lib/supabase'
import {
  formatLimits,
  formatTemperature,
  parseTemperature,
  PERIODS,
  readingTrail,
  SECTIONS,
  TEMPERATURE_HELP,
  type Period,
  type Reading,
  type Section,
  type SectionLimits,
} from '../lib/temperature'
import { TemperatureCheck } from './TemperatureCheck'
import { TemperatureInput } from './TemperatureInput'

type Props = {
  readings: Reading[]
  limits: SectionLimits[]
  isToday: boolean
  canCorrect: boolean
  onAdd: (section: Section, period: Period, temperature: number) => Promise<Result>
  onCorrect: (reading: Reading, temperature: number, reason: string) => Promise<Result>
}

/** The four sections for one day, each with a morning and an evening box. */
export function TemperatureDay({ readings, limits, isToday, canCorrect, onAdd, onCorrect }: Props) {
  const [correcting, setCorrecting] = useState<Reading | null>(null)

  return (
    <ul className="space-y-3">
      {SECTIONS.map((section) => {
        const limit = limits.find((entry) => entry.section === section)
        return (
          <li key={section} className="rounded-xl border border-slate-200 bg-white p-3">
            <h2 className="text-lg font-bold">{section}</h2>
            {isToday && limit && <p className="text-sm text-slate-600">Limit: {formatLimits(limit)}</p>}
            <div className="mt-2 grid grid-cols-2 items-start gap-2">
              {PERIODS.map((period) => {
                const trail = readingTrail(readings, section, period)
                return (
                  <TemperatureCheck
                    key={period}
                    section={section}
                    period={period}
                    trail={trail}
                    isToday={isToday}
                    onAdd={(temperature) => onAdd(section, period, temperature)}
                    onCorrect={canCorrect ? () => setCorrecting(trail[0]) : undefined}
                  />
                )
              })}
            </div>
            {correcting?.section === section && (
              <CorrectionForm
                key={correcting.id}
                reading={correcting}
                onSave={(temperature, reason) => onCorrect(correcting, temperature, reason)}
                onClose={() => setCorrecting(null)}
              />
            )}
          </li>
        )
      })}
    </ul>
  )
}

type CorrectionFormProps = {
  reading: Reading
  onSave: (temperature: number, reason: string) => Promise<Result>
  onClose: () => void
}

function CorrectionForm({ reading, onSave, onClose }: CorrectionFormProps) {
  const [text, setText] = useState(String(reading.temperature_c))
  const [reason, setReason] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    const temperature = parseTemperature(text)
    if (temperature === null) return setError(TEMPERATURE_HELP)
    if (temperature === reading.temperature_c) return setError('This is the same as the recorded temperature.')
    setBusy(true)
    setError('')
    const result = await onSave(temperature, reason)
    setBusy(false)
    if (result.ok) onClose()
    else setError(result.message)
  }

  return (
    <form onSubmit={submit} noValidate className="mt-3 space-y-3 rounded-xl border border-teal-700 p-3">
      <p className="font-semibold">
        Correct {reading.section} {reading.period} ({formatTemperature(reading.temperature_c)})
      </p>
      <TemperatureInput label="Correct temperature" value={text} onChange={setText} disabled={busy} />
      <label className="block font-medium">
        Reason
        <input
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          readOnly={busy}
          maxLength={200}
          autoComplete="off"
          placeholder="e.g. typed the wrong number"
          className="mt-1 h-12 w-full rounded-xl border border-slate-300 bg-white px-3 text-base font-normal"
        />
      </label>
      <p className="text-sm text-slate-600">The original reading is kept.</p>
      <p role="alert" className="font-medium text-red-700 empty:hidden">
        {error}
      </p>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={onClose}
          disabled={busy}
          className="h-12 flex-1 rounded-xl border border-slate-300 font-semibold text-slate-700 active:bg-slate-100"
        >
          Cancel
        </button>
        <button
          disabled={busy}
          className="h-12 flex-1 rounded-xl bg-teal-700 font-semibold text-white active:bg-teal-800 disabled:opacity-60"
        >
          Save correction
        </button>
      </div>
    </form>
  )
}
