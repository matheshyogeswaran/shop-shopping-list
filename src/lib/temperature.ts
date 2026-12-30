// The database holds the same list, and the same time zone in shop_today().
export const SECTIONS = ['Freezer', 'Dairy', 'Soft Drinks', 'Cakes'] as const
export const PERIODS = ['morning', 'evening'] as const
const SHOP_TIME_ZONE = 'Europe/London'

export type Section = (typeof SECTIONS)[number]
export type Period = (typeof PERIODS)[number]

export type Limits = { min_c: number | null; max_c: number | null }
export type SectionLimits = Limits & { section: Section }

export type Reading = Limits & {
  id: string
  reading_date: string
  section: Section
  period: Period
  temperature_c: number
  recorded_by: string | null
  created_at: string
  corrects_id: string | null
  correction_reason: string | null
}

const isoDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: SHOP_TIME_ZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})
const time = new Intl.DateTimeFormat(undefined, { timeZone: SHOP_TIME_ZONE, hour: 'numeric', minute: '2-digit' })
const shortDate = new Intl.DateTimeFormat(undefined, { timeZone: SHOP_TIME_ZONE, day: 'numeric', month: 'short' })
const longDate = new Intl.DateTimeFormat(undefined, {
  timeZone: 'UTC',
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

/** Dates are kept as "2026-12-30" text, which is also what the database uses. */
export const shopDate = (when = new Date()) =>
  isoDate
    .formatToParts(when)
    .filter(({ type }) => type !== 'literal')
    .map(({ value }) => value)
    .join('-')

export function addDays(date: string, days: number) {
  const value = new Date(`${date}T00:00:00Z`)
  value.setUTCDate(value.getUTCDate() + days)
  return value.toISOString().slice(0, 10)
}

export const formatDate = (date: string) => longDate.format(new Date(`${date}T00:00:00Z`))

/** Just the time, plus the date if it was submitted on a later day. */
export function formatSubmitted({ created_at, reading_date }: Reading) {
  const when = new Date(created_at)
  return shopDate(when) === reading_date ? time.format(when) : `${shortDate.format(when)}, ${time.format(when)}`
}

export const formatTemperature = (value: number) => `${value.toFixed(1).replace('-', '−')} °C`

export function formatLimits({ min_c, max_c }: Limits) {
  if (min_c !== null && max_c !== null) return `${formatTemperature(min_c)} to ${formatTemperature(max_c)}`
  if (max_c !== null) return `${formatTemperature(max_c)} or below`
  if (min_c !== null) return `${formatTemperature(min_c)} or above`
  return 'not set'
}

export const isOutOfRange = ({ temperature_c, min_c, max_c }: Reading) =>
  (min_c !== null && temperature_c < min_c) || (max_c !== null && temperature_c > max_c)

export const TEMPERATURE_HELP = 'Enter a temperature like 4.5, between −50 and 60.'

/** Returns null when the text is not a usable temperature. */
export function parseTemperature(text: string) {
  const clean = text.trim().replace('−', '-').replace(',', '.')
  if (!/^-?\d{1,2}(\.\d?)?$/.test(clean)) return null
  const value = Number(clean)
  return value >= -50 && value <= 60 ? value : null
}

/** All entries for one check, newest first: the current reading, then what it replaced. */
export function readingTrail(readings: Reading[], section: Section, period: Period) {
  const entries = readings.filter((reading) => reading.section === section && reading.period === period)
  const trail: Reading[] = []
  let next = entries.find((reading) => reading.corrects_id === null)
  while (next) {
    trail.unshift(next)
    const { id } = next
    next = entries.find((reading) => reading.corrects_id === id)
  }
  return trail
}
