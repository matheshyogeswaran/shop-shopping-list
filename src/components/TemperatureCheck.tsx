import { useState, type FormEvent } from 'react'
import type { Result } from '../lib/supabase'
import {
  formatLimits,
  formatSubmitted,
  formatTemperature,
  isOutOfRange,
  parseTemperature,
  TEMPERATURE_HELP,
  type Period,
  type Reading,
  type Section,
} from '../lib/temperature'
import { TemperatureInput } from './TemperatureInput'

type Props = {
  section: Section
  period: Period
  /** Newest first; empty when nothing has been recorded. */
  trail: Reading[]
  isToday: boolean
  onAdd: (temperature: number) => Promise<Result>
  /** Leave out when this person can't correct this reading. */
  onCorrect?: () => void
}

const badge = 'rounded-md px-2 py-0.5 text-sm font-medium'

/** One morning or evening box: the entry form, or the recorded temperature. */
export function TemperatureCheck({ section, period, trail, isToday, onAdd, onCorrect }: Props) {
  const [current, ...replaced] = trail
  const label = `${section} ${period}`
  const outOfRange = current && isOutOfRange(current)

  return (
    <div
      role="group"
      aria-label={label}
      className={`min-w-0 rounded-xl border p-3 ${outOfRange ? 'border-red-300 bg-red-50' : 'border-slate-200 bg-slate-50'}`}
    >
      <h3 className="font-semibold capitalize">{period}</h3>
      {current ? (
        <span className={`${badge} inline-block bg-green-100 text-green-900`}>✓ Completed</span>
      ) : (
        <span className={`${badge} inline-block ${isToday ? 'bg-amber-100 text-amber-950' : 'bg-slate-200 text-slate-800'}`}>
          {isToday ? 'Pending' : 'Not recorded'}
        </span>
      )}

      {current && (
        <>
          <p className={`mt-2 text-2xl font-bold ${outOfRange ? 'text-red-800' : ''}`}>
            {formatTemperature(current.temperature_c)}
          </p>
          {outOfRange && (
            <p className="text-sm font-semibold text-red-800">⚠ Out of range (limit {formatLimits(current)})</p>
          )}
          <Who reading={current} />
          {replaced.map((reading, index) => (
            <div key={reading.id} className="mt-2 border-t border-slate-300 pt-2 text-sm text-slate-600">
              <p>
                {index === replaced.length - 1 ? 'Original' : 'Earlier correction'}:{' '}
                <s>{formatTemperature(reading.temperature_c)}</s>
                {isOutOfRange(reading) && <span className="font-semibold text-red-800"> out of range</span>}
              </p>
              <Who reading={reading} />
              {/* The reason is saved on the entry that replaced this one. */}
              <p className="wrap-anywhere">Reason for change: {trail[index].correction_reason}</p>
            </div>
          ))}
          {onCorrect && (
            <button
              onClick={onCorrect}
              aria-label={`Correct ${label}`}
              className="mt-2 h-12 w-full rounded-xl border border-slate-300 bg-white font-semibold text-slate-700 active:bg-slate-100"
            >
              Correct
            </button>
          )}
        </>
      )}

      {!current && isToday && <EntryForm label={label} startBelowZero={section === 'Freezer'} onAdd={onAdd} />}
    </div>
  )
}

function Who({ reading }: { reading: Reading }) {
  return (
    <p className="text-sm wrap-anywhere text-slate-600">
      {formatSubmitted(reading)} · {reading.recorded_by ?? 'Name not given'}
    </p>
  )
}

type EntryFormProps = { label: string; startBelowZero: boolean; onAdd: Props['onAdd'] }

function EntryForm({ label, startBelowZero, onAdd }: EntryFormProps) {
  const [text, setText] = useState(startBelowZero ? '-' : '')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    const temperature = parseTemperature(text)
    if (temperature === null) return setError(TEMPERATURE_HELP)
    setBusy(true)
    const result = await onAdd(temperature)
    setBusy(false)
    if (!result.ok) setError(result.message)
  }

  return (
    <form onSubmit={submit} noValidate className="mt-2 space-y-2">
      <TemperatureInput
        label={label}
        value={text}
        onChange={(value) => {
          setText(value)
          setError('')
        }}
        disabled={busy}
        invalid={Boolean(error)}
      />
      <p role="alert" className="text-sm font-medium text-red-700 empty:hidden">
        {error}
      </p>
      <button
        disabled={busy}
        aria-label={`Save ${label}`}
        className="h-12 w-full rounded-xl bg-teal-700 font-semibold text-white active:bg-teal-800 disabled:opacity-60"
      >
        {busy ? 'Saving…' : 'Save'}
      </button>
    </form>
  )
}
