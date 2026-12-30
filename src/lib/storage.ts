// localStorage can be blocked or full; the app must still work without it.
const PREFIX = 'shop-list:'

// Change the number when the shape of a saved item changes.
export const LISTS_KEY = 'lists-2'

export function readStored<T>(key: string, fallback: T): T {
  try {
    const value = localStorage.getItem(PREFIX + key)
    return value === null ? fallback : (JSON.parse(value) as T)
  } catch {
    return fallback
  }
}

export function writeStored(key: string, value: unknown) {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify(value))
  } catch {
    // Not essential.
  }
}
