const time = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' })
const date = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short' })

/** "Today, 14:05", "Yesterday, 09:30" or "12 Dec, 16:20" */
export function formatWhen(iso: string) {
  const value = new Date(iso)
  const yesterday = new Date()
  yesterday.setDate(yesterday.getDate() - 1)

  let day = date.format(value)
  if (value.toDateString() === new Date().toDateString()) day = 'Today'
  else if (value.toDateString() === yesterday.toDateString()) day = 'Yesterday'

  return `${day}, ${time.format(value)}`
}

export const tidy = (text: string) => text.trim().replace(/\s+/g, ' ')
