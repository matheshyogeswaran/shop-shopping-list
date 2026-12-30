import { createClient } from '@supabase/supabase-js'
import type { Category } from './categories'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined

export const isConfigured = Boolean(url && key)

// Placeholders stop createClient throwing, so App can show a setup message.
export const supabase = createClient(url || 'http://localhost', key || 'missing')

/** What saving something returns; the message is shown to the person. */
export type Result = { ok: true } | { ok: false; message: string }

export type Role = 'staff' | 'owner'

export const LOGIN_EMAILS: Record<Role, string> = {
  staff: import.meta.env.VITE_STAFF_EMAIL || 'staff@shop.example',
  owner: import.meta.env.VITE_OWNER_EMAIL || 'owner@shop.example',
}

export type ShoppingItem = {
  id: string
  item_name: string
  category: Category
  added_by: string | null
  created_at: string
  is_purchased: boolean
  purchased_at: string | null
}
