import { useEffect, useState } from 'react'
import type { Category } from '../lib/categories'
import { tidy } from '../lib/format'
import type { ShoppingItem } from '../lib/supabase'
import { useShoppingList, type Result } from '../lib/useShoppingList'
import { AddItemForm } from './AddItemForm'
import { CategoryFilter, type Filter } from './CategoryFilter'
import { ItemRow } from './ItemRow'

const RECENT_COUNT = 5

type Props = { name: string; canPurchase: boolean; onSignOut: () => void }
type Notice = { text: string; undo?: () => void }

export function ShoppingList({ name, canPurchase, onSignOut }: Props) {
  const { lists, loadFailed, refresh, addItem, editItem, deleteItem, setPurchased, loadMoreHistory } = useShoppingList()
  const [showHistory, setShowHistory] = useState(false)
  const [filter, setFilter] = useState<Filter>('all')
  const [notice, setNotice] = useState<Notice | null>(null)

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(null), notice.undo ? 6000 : 3000)
    return () => window.clearTimeout(timer)
  }, [notice])

  async function add(text: string, category: Category) {
    const result = await addItem(text, category, name)
    if (result.ok) {
      setNotice({ text: `${tidy(text)} added to ${category}` })
      // Never leave the new item hidden behind another category's filter.
      setFilter((current) => (current === category ? current : 'all'))
    }
    return result
  }

  async function edit(item: ShoppingItem, text: string, category: Category) {
    const result = await editItem(item, text, category)
    if (result.ok) {
      if (tidy(text) !== item.item_name) setNotice({ text: `Changed to ${tidy(text)}` })
      else if (category !== item.category) setNotice({ text: `${item.item_name} moved to ${category}` })
    }
    return result
  }

  async function remove(item: ShoppingItem) {
    if (!window.confirm(`Delete “${item.item_name}” from the list?`)) return
    const result = await deleteItem(item)
    setNotice({ text: result.ok ? `${item.item_name} deleted` : result.message })
  }

  async function changePurchased(item: ShoppingItem, isPurchased: boolean) {
    const result = await setPurchased(item, isPurchased)
    if (!result.ok) setNotice({ text: result.message })
    else if (isPurchased) {
      setNotice({ text: `${item.item_name} purchased`, undo: () => void changePurchased(item, false) })
    } else setNotice({ text: `${item.item_name} is back on the list` })
  }

  const markPurchased = canPurchase ? (item: ShoppingItem) => changePurchased(item, true) : undefined
  const putBack = canPurchase ? (item: ShoppingItem) => changePurchased(item, false) : undefined

  function openHistory(open: boolean) {
    setShowHistory(open)
    window.scrollTo(0, 0)
  }

  return (
    <div className="min-h-dvh pb-28">
      <header className="bg-teal-700 pt-[env(safe-area-inset-top)] text-white">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-3 px-4 py-4">
          <div>
            <h1 className="text-xl font-bold">Shop Shopping List</h1>
            <p className="text-teal-50">Shared list for everyone</p>
          </div>
          <button
            onClick={() => window.confirm(`Sign out ${name} on this phone?`) && onSignOut()}
            aria-label={`Signed in as ${name}. Sign out`}
            className="h-12 max-w-32 shrink-0 truncate rounded-xl px-3 text-sm font-medium ring-1 ring-white/40 focus-visible:outline-white"
          >
            {name}
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-2xl space-y-8 px-4 py-5">
        {loadFailed && (
          <div role="alert" className="flex items-center justify-between gap-3 rounded-xl bg-amber-100 p-4 text-amber-950">
            <span>{lists ? 'Can’t refresh. This list may be out of date.' : 'Couldn’t load the list.'}</span>
            <button onClick={() => void refresh()} className="h-12 shrink-0 rounded-xl bg-white px-4 font-semibold">
              Try again
            </button>
          </div>
        )}

        {showHistory ? (
          <section aria-labelledby="history-heading">
            <button onClick={() => openHistory(false)} className="h-12 font-semibold text-teal-800">
              ← Back to list
            </button>
            <h2 id="history-heading" className="mt-2 mb-3 text-lg font-bold">
              Purchase history
            </h2>
            {lists && <Items items={lists.completed} empty="Nothing has been purchased yet." onToggle={putBack} />}
            {lists?.hasMore && (
              <button
                onClick={() => void loadMoreHistory()}
                className="mt-3 h-12 w-full rounded-xl border border-slate-300 bg-white font-semibold"
              >
                Show older items
              </button>
            )}
          </section>
        ) : (
          <>
            <AddItemForm onAdd={add} />

            <section aria-labelledby="pending-heading">
              <h2 id="pending-heading" className="mb-3 flex items-center gap-2 text-lg font-bold">
                To buy
                {lists && (
                  <span className="rounded-full bg-teal-700 px-2.5 py-0.5 text-sm text-white">
                    {lists.pending.length}
                    <span className="sr-only"> pending items</span>
                  </span>
                )}
              </h2>
              {lists ? (
                <>
                  <CategoryFilter items={lists.pending} value={filter} onChange={setFilter} />
                  <Items
                    items={filter === 'all' ? lists.pending : lists.pending.filter((item) => item.category === filter)}
                    empty={filter === 'all' ? 'Nothing needed right now.' : `Nothing needed in ${filter}.`}
                    onToggle={markPurchased}
                    onEdit={edit}
                    onDelete={remove}
                  />
                </>
              ) : (
                !loadFailed && <p className="py-6 text-center text-slate-600">Loading the list…</p>
              )}
            </section>

            {lists && (
              <section aria-labelledby="completed-heading">
                <h2 id="completed-heading" className="mb-3 text-lg font-bold">
                  Completed
                </h2>
                <Items
                  items={lists.completed.slice(0, RECENT_COUNT)}
                  empty="Purchased items will appear here."
                  onToggle={putBack}
                />
                {lists.completed.length > 0 && (
                  <button
                    onClick={() => openHistory(true)}
                    className="mt-3 h-12 w-full rounded-xl border border-slate-300 bg-white font-semibold"
                  >
                    View purchase history
                  </button>
                )}
              </section>
            )}
          </>
        )}
      </main>

      <div
        role="status"
        className="pointer-events-none fixed inset-x-0 bottom-0 flex justify-center p-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
      >
        {notice && (
          <div className="pointer-events-auto flex min-h-14 max-w-md items-center gap-4 rounded-xl bg-slate-900 px-5 py-1 font-medium text-white shadow-lg">
            <span className="wrap-anywhere">{notice.text}</span>
            {notice.undo && (
              <button onClick={notice.undo} className="h-12 px-2 font-bold text-teal-300 focus-visible:outline-white">
                Undo
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

type ItemsProps = {
  items: ShoppingItem[]
  empty: string
  onToggle?: (item: ShoppingItem) => Promise<void>
  onEdit?: (item: ShoppingItem, name: string, category: Category) => Promise<Result>
  onDelete?: (item: ShoppingItem) => Promise<void>
}

function Items({ items, empty, onToggle, onEdit, onDelete }: ItemsProps) {
  if (items.length === 0) {
    return <p className="rounded-xl border border-dashed border-slate-300 py-6 text-center text-slate-600">{empty}</p>
  }
  return (
    <ul className="space-y-2">
      {items.map((item) => (
        <ItemRow key={item.id} item={item} onToggle={onToggle} onEdit={onEdit} onDelete={onDelete} />
      ))}
    </ul>
  )
}
