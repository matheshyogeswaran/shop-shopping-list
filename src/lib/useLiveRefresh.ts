import { useEffect } from 'react'
import { supabase } from './supabase'

/**
 * Refreshes now, and again whenever one of the tables changes or the phone
 * comes back. `tables` is comma-separated so it stays the same between renders.
 */
export function useLiveRefresh(tables: string, refresh: () => Promise<void>) {
  useEffect(() => {
    void refresh()

    // Group bursts of changes into one refresh.
    let timer: number | undefined
    const refreshSoon = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(() => void refresh(), 150)
    }

    const channel = supabase.channel(`${tables}-${Date.now()}-${Math.random()}`)
    for (const table of tables.split(',')) {
      channel.on('postgres_changes', { event: '*', schema: 'public', table }, refreshSoon)
    }
    // 'system' is sent when listening has (re)started: catch up on anything missed before then.
    channel.on('system', {}, refreshSoon).subscribe()

    // Phones pause background tabs, so also catch up when the app is reopened.
    const onVisible = () => {
      if (document.visibilityState === 'visible') refreshSoon()
    }
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('online', refreshSoon)

    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('online', refreshSoon)
      void supabase.removeChannel(channel)
    }
  }, [tables, refresh])
}
