import { useCallback, useEffect, useRef, useState } from 'react'
import { tidy } from './format'
import { supabase, type Result } from './supabase'
import { shopDate, type Period, type Reading, type Section, type SectionLimits } from './temperature'
import { useLiveRefresh } from './useLiveRefresh'

const DUPLICATE = '23505' // Postgres unique_violation
const TRY_AGAIN = 'Check your connection and try again.'

type Day = { date: string; readings: Reading[]; limits: SectionLimits[] }

/** Today's date at the shop, kept right if the page stays open past midnight. */
export function useToday() {
  const [today, setToday] = useState(() => shopDate())
  useEffect(() => {
    const update = () => setToday(shopDate())
    const timer = window.setInterval(update, 30_000)
    document.addEventListener('visibilitychange', update)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', update)
    }
  }, [])
  return today
}

export function useTemperatures(date: string) {
  const [day, setDay] = useState<Day | null>(null)
  const [loadFailed, setLoadFailed] = useState(false)
  const latestRequest = useRef(0)

  const refresh = useCallback(async () => {
    const request = ++latestRequest.current
    const [readings, limits] = await Promise.all([
      supabase.from('temperature_readings').select('*').eq('reading_date', date),
      supabase.from('temperature_limits').select('section, min_c, max_c'),
    ])
    // A newer refresh has started; its answer is the one to use.
    if (request !== latestRequest.current) return

    if (readings.error || limits.error) {
      setLoadFailed(true)
      return
    }
    setLoadFailed(false)
    setDay({ date, readings: readings.data, limits: limits.data as SectionLimits[] })
  }, [date])

  useLiveRefresh('temperature_readings,temperature_limits', refresh)

  async function insert(values: object, failed: string, duplicate: string): Promise<Result> {
    const { error } = await supabase.from('temperature_readings').insert(values)
    if (error && error.code !== DUPLICATE) return { ok: false, message: `${failed} ${TRY_AGAIN}` }
    await refresh()
    return error ? { ok: false, message: duplicate } : { ok: true }
  }

  const addReading = (section: Section, period: Period, temperature: number, name: string) =>
    insert(
      { section, period, temperature_c: temperature, recorded_by: name },
      'Couldn’t save the temperature.',
      `The ${section} ${period} temperature has already been recorded.`,
    )

  async function correctReading(reading: Reading, temperature: number, reason: string, name: string): Promise<Result> {
    if (!tidy(reason)) return { ok: false, message: 'Say why it is being corrected.' }
    return insert(
      { corrects_id: reading.id, temperature_c: temperature, correction_reason: tidy(reason), recorded_by: name },
      'Couldn’t save the correction.',
      'Someone has just corrected this reading. Check the new value.',
    )
  }

  async function saveLimits({ section, min_c, max_c }: SectionLimits): Promise<Result> {
    const { error } = await supabase
      .from('temperature_limits')
      .update({ min_c, max_c })
      .eq('section', section)
      .select('section')
      .single()
    if (error) return { ok: false, message: `Couldn’t save the limits. ${TRY_AGAIN}` }
    await refresh()
    return { ok: true }
  }

  return {
    // Never show one day's readings under another day's date.
    day: day?.date === date ? day : null,
    loadFailed,
    refresh,
    addReading,
    correctReading,
    saveLimits,
  }
}
