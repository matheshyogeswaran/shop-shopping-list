import { useState } from 'react'
import type { Category } from '../lib/categories'
import { tidy } from '../lib/format'
import type { Result, ShoppingItem } from '../lib/supabase'
import { useShoppingList } from '../lib/useShoppingList'
import { AddItemForm } from './AddItemForm'
import { CategoryFilter, type Filter } from './CategoryFilter'
import { ItemRow } from './ItemRow'
import { LoadError } from './LoadError'
import { Toast, useNotice } from './Toast'

const RECENT_COUNT = 5

type Props = { name: string; canPurchase: boolean }

export function ShoppingList({ name, canPurchase }: Props) {
  const { lists, loadFailed, refresh, addItem, editItem, deleteItem, setPurchased, loadMoreHistory } = useShoppingList()
  const [showHistory, setShowHistory] = useState(false)
  const [filter, setFilter] = useState<Filter>('all')
  const [notice, setNotice] = useNotice()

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
    <>
      <main className="mx-auto max-w-2xl space-y-8 px-4 py-5">
        {loadFailed && (
          <LoadError
            message={lists ? 'Can’t refresh. This list may be out of date.' : 'Couldn’t load the list.'}
            onRetry={() => void refresh()}
          />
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

      <Toast notice={notice} />
    </>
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
