import { useState } from 'react'
import {
  addDays,
  formatDate,
  PERIODS,
  readingTrail,
  SECTIONS,
  type Period,
  type Reading,
  type Section,
  type SectionLimits,
} from '../lib/temperature'
import { useTemperatures, useToday } from '../lib/useTemperatures'
import { LoadError } from './LoadError'
import { TemperatureDay } from './TemperatureDay'
import { TemperatureLimits } from './TemperatureLimits'
import { Toast, useNotice } from './Toast'

type View = 'today' | 'history' | 'limits'
type Props = { name: string; isOwner: boolean }

const wideButton = 'h-12 w-full rounded-xl border border-slate-300 bg-white font-semibold'
const stepButton = 'h-12 shrink-0 rounded-xl border border-slate-300 bg-white px-4 font-semibold disabled:opacity-40'

export function TemperatureRecords({ name, isOwner }: Props) {
  const today = useToday()
  const [view, setView] = useState<View>('today')
  const [historyDate, setHistoryDate] = useState(() => addDays(today, -1))
  const [notice, setNotice] = useNotice()

  const date = view === 'history' ? historyDate : today
  const { day, loadFailed, refresh, addReading, correctReading, saveLimits } = useTemperatures(date)

  function open(next: View) {
    setView(next)
    window.scrollTo(0, 0)
  }

  async function add(section: Section, period: Period, temperature: number) {
    const result = await addReading(section, period, temperature, name)
    // On failure the box may already show someone else's reading, so use the notice too.
    setNotice({ text: result.ok ? `${section} ${period} saved` : result.message })
    return result
  }

  async function correct(reading: Reading, temperature: number, reason: string) {
    const result = await correctReading(reading, temperature, reason, name)
    if (result.ok) setNotice({ text: `${reading.section} ${reading.period} corrected` })
    return result
  }

  async function changeLimits(limits: SectionLimits) {
    const result = await saveLimits(limits)
    if (result.ok) setNotice({ text: `${limits.section} limits saved` })
    return result
  }

  const done = day
    ? SECTIONS.flatMap((section) => PERIODS.map((period) => readingTrail(day.readings, section, period))).filter(
        (trail) => trail.length > 0,
      ).length
    : 0
  const total = SECTIONS.length * PERIODS.length
  const noLimits = day?.limits.some(({ min_c, max_c }) => min_c === null && max_c === null)

  return (
    <>
      <main className="mx-auto max-w-2xl space-y-4 px-4 py-5">
        {loadFailed && (
          <LoadError
            message={day ? 'Can’t refresh. These records may be out of date.' : 'Couldn’t load the records.'}
            onRetry={() => void refresh()}
          />
        )}

        {view !== 'today' && (
          <button onClick={() => open('today')} className="h-12 font-semibold text-teal-800">
            ← Back to today
          </button>
        )}

        {view === 'history' && (
          <div className="flex gap-2">
            <button onClick={() => setHistoryDate(addDays(date, -1))} aria-label="Previous day" className={stepButton}>
              ←
            </button>
            <input
              type="date"
              value={date}
              max={today}
              // Clearing the box gives an empty value; keep the day being shown.
              onChange={(event) => event.target.value && event.target.value <= today && setHistoryDate(event.target.value)}
              aria-label="Choose a date"
              className="h-12 min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-3 text-base"
            />
            <button
              onClick={() => setHistoryDate(addDays(date, 1))}
              disabled={date >= today}
              aria-label="Next day"
              className={stepButton}
            >
              →
            </button>
          </div>
        )}

        {view === 'limits' ? (
          <h2 className="text-lg font-bold">Temperature limits</h2>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold">{formatDate(date)}</h2>
            {day && (
              <span
                className={`rounded-full px-3 py-0.5 text-sm font-semibold ${
                  done === total ? 'bg-green-100 text-green-900' : 'bg-amber-100 text-amber-950'
                }`}
              >
                {done} of {total} completed
              </span>
            )}
          </div>
        )}

        {!day && !loadFailed && <p className="py-6 text-center text-slate-600">Loading…</p>}

        {day && view === 'limits' && <TemperatureLimits limits={day.limits} onSave={changeLimits} />}

        {day && view !== 'limits' && (
          <>
            {view === 'today' && isOwner && noLimits && (
              <p className="rounded-xl bg-amber-100 p-4 text-amber-950">
                Some sections have no temperature limits, so their readings can’t be flagged. Set them below.
              </p>
            )}
            <TemperatureDay
              key={date}
              readings={day.readings}
              limits={day.limits}
              isToday={date === today}
              canCorrect={isOwner || date === today}
              onAdd={add}
              onCorrect={correct}
            />
          </>
        )}

        {view === 'today' && (
          <div className="space-y-2">
            <button onClick={() => open('history')} className={wideButton}>
              View past records
            </button>
            {isOwner && (
              <button onClick={() => open('limits')} className={wideButton}>
                Set temperature limits
              </button>
            )}
          </div>
        )}
      </main>
      <Toast notice={notice} />
    </>
  )
}
