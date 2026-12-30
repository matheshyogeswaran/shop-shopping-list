import { useCallback, useEffect, useRef, useState } from 'react'
import type { Category } from './categories'
import { tidy } from './format'
import { LISTS_KEY, readStored, writeStored } from './storage'
import { supabase, type ShoppingItem } from './supabase'

const PAGE_SIZE = 50
const COLUMNS = 'id, item_name, category, added_by, created_at, is_purchased, purchased_at'
const DUPLICATE = '23505' // Postgres unique_violation
const NO_MATCH = 'PGRST116' // the item was bought or deleted by someone else

export type Result = { ok: true } | { ok: false; message: string }

type Lists = { pending: ShoppingItem[]; completed: ShoppingItem[]; hasMore: boolean }

const newestFirst = (field: 'created_at' | 'purchased_at') => (a: ShoppingItem, b: ShoppingItem) =>
  Date.parse(b[field] ?? '') - Date.parse(a[field] ?? '')

/** Puts a changed item in the right list straight away, before the next refresh. */
function placeItem(lists: Lists | null, item: ShoppingItem): Lists {
  const { pending, completed, hasMore } = lists ?? { pending: [], completed: [], hasMore: false }
  const others = (items: ShoppingItem[]) => items.filter(({ id }) => id !== item.id)
  return {
    pending: (item.is_purchased ? others(pending) : [item, ...others(pending)]).sort(newestFirst('created_at')),
    completed: (item.is_purchased ? [item, ...others(completed)] : others(completed)).sort(newestFirst('purchased_at')),
    hasMore,
  }
}

export function useShoppingList() {
  // Start from the last list seen on this phone, so it shows instantly.
  const [lists, setLists] = useState<Lists | null>(() => readStored<Lists | null>(LISTS_KEY, null))
  const [loadFailed, setLoadFailed] = useState(false)
  const historyLimit = useRef(PAGE_SIZE)
  const latestRequest = useRef(0)

  const refresh = useCallback(async () => {
    const request = ++latestRequest.current
    const limit = historyLimit.current
    const [pending, completed] = await Promise.all([
      supabase.from('shopping_items').select(COLUMNS).eq('is_purchased', false).order('created_at', { ascending: false }),
      supabase
        .from('shopping_items')
        .select(COLUMNS)
        .eq('is_purchased', true)
        .order('purchased_at', { ascending: false })
        .limit(limit + 1), // one extra tells us whether there is more history
    ])
    // A newer refresh has started; its answer is the one to use.
    if (request !== latestRequest.current) return

    if (pending.error || completed.error) {
      setLoadFailed(true)
      return
    }
    setLoadFailed(false)
    setLists({
      pending: pending.data,
      completed: completed.data.slice(0, limit),
      hasMore: completed.data.length > limit,
    })
  }, [])

  useEffect(() => {
    if (lists) writeStored(LISTS_KEY, { ...lists, completed: lists.completed.slice(0, PAGE_SIZE) })
  }, [lists])

  useEffect(() => {
    void refresh()

    // Group bursts of changes into one refresh.
    let timer: number | undefined
    const refreshSoon = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(() => void refresh(), 150)
    }

    const channel = supabase
      .channel(`shopping-items-${Date.now()}-${Math.random()}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'shopping_items' }, refreshSoon)
      // Sent when listening has (re)started: catch up on anything missed before then.
      .on('system', {}, refreshSoon)
      .subscribe()

    // Phones pause background tabs, so also catch up when the app is reopened.
    const onVisible = () => {
      if (document.visibilityState === 'visible') refreshSoon()
    }
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('online', refreshSoon)

    return () => {
      window.clearTimeout(timer)
      latestRequest.current++ // ignore any answer still on its way
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('online', refreshSoon)
      void supabase.removeChannel(channel)
    }
  }, [refresh])

  const applyChange = (item: ShoppingItem) => {
    setLists((current) => placeItem(current, item))
    void refresh()
  }

  async function addItem(input: string, category: Category, addedBy: string): Promise<Result> {
    const name = tidy(input)
    if (!name) return { ok: false, message: 'Type an item name first.' }

    const duplicate: Result = { ok: false, message: `“${name}” is already on the list.` }
    if (lists?.pending.some((item) => item.item_name.toLowerCase() === name.toLowerCase())) {
      void refresh() // in case our copy is out of date
      return duplicate
    }

    const { data, error } = await supabase
      .from('shopping_items')
      .insert({ item_name: name, category, added_by: addedBy })
      .select(COLUMNS)
      .single()
    if (error) {
      if (error.code !== DUPLICATE) return { ok: false, message: 'Couldn’t add the item. Check your connection and try again.' }
      void refresh()
      return duplicate
    }
    applyChange(data)
    return { ok: true }
  }

  async function editItem(item: ShoppingItem, input: string, category: Category): Promise<Result> {
    const name = tidy(input)
    if (!name) return { ok: false, message: 'Type an item name first.' }
    if (name === item.item_name && category === item.category) return { ok: true }

    const { data, error } = await supabase
      .from('shopping_items')
      .update({ item_name: name, category })
      .eq('id', item.id)
      .eq('is_purchased', false)
      .select(COLUMNS)
      .single()
    if (error) {
      if (error.code === DUPLICATE) return { ok: false, message: `“${name}” is already on the list.` }
      if (error.code === NO_MATCH) {
        void refresh()
        return { ok: false, message: 'Someone has just bought or deleted this item.' }
      }
      return { ok: false, message: 'Couldn’t save the change. Check your connection and try again.' }
    }
    applyChange(data)
    return { ok: true }
  }

  async function deleteItem(item: ShoppingItem): Promise<Result> {
    const { data, error } = await supabase
      .from('shopping_items')
      .delete()
      .eq('id', item.id)
      .eq('is_purchased', false)
      .select('id')
    if (error) return { ok: false, message: 'Couldn’t delete the item. Check your connection and try again.' }
    if (data.length === 0) {
      void refresh()
      return { ok: false, message: 'Someone has just bought or deleted this item.' }
    }
    setLists((current) => current && { ...current, pending: current.pending.filter(({ id }) => id !== item.id) })
    void refresh()
    return { ok: true }
  }

  async function setPurchased(item: ShoppingItem, isPurchased: boolean): Promise<Result> {
    const { data, error } = await supabase
      .from('shopping_items')
      .update({ is_purchased: isPurchased })
      .eq('id', item.id)
      .select(COLUMNS)
      .single()
    if (error) {
      if (error.code === NO_MATCH) {
        void refresh()
        return { ok: false, message: 'Someone has just deleted this item.' }
      }
      return {
        ok: false,
        message:
          error.code === DUPLICATE
            ? `“${item.item_name}” is already back on the list.`
            : 'Couldn’t update the item. Check your connection and try again.',
      }
    }
    applyChange(data)
    return { ok: true }
  }

  function loadMoreHistory() {
    historyLimit.current += PAGE_SIZE
    return refresh()
  }

  return { lists, loadFailed, refresh, addItem, editItem, deleteItem, setPurchased, loadMoreHistory }
}
