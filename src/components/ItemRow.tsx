import { useState, type FormEvent } from 'react'
import { CATEGORY_COLOURS, type Category } from '../lib/categories'
import { formatWhen } from '../lib/format'
import type { ShoppingItem } from '../lib/supabase'
import type { Result } from '../lib/useShoppingList'
import { CategorySelect } from './CategorySelect'

type Props = {
  item: ShoppingItem
  /** Leave out when this person can't mark items as purchased. */
  onToggle?: (item: ShoppingItem) => Promise<void>
  /** Leave out when the item can't be edited. */
  onEdit?: (item: ShoppingItem, name: string, category: Category) => Promise<Result>
  /** Shown inside the edit form. */
  onDelete?: (item: ShoppingItem) => Promise<void>
}

export function ItemRow({ item, onToggle, onEdit, onDelete }: Props) {
  const [busy, setBusy] = useState(false)
  const [editing, setEditing] = useState(false)
  const done = item.is_purchased

  async function toggle() {
    setBusy(true)
    await onToggle?.(item)
    setBusy(false)
  }

  if (editing && onEdit) {
    return (
      <li className="rounded-xl border border-teal-700 bg-white p-4">
        <EditForm item={item} onEdit={onEdit} onDelete={onDelete} onClose={() => setEditing(false)} />
      </li>
    )
  }

  return (
    <li className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-3 pl-4">
      <div className="min-w-0 flex-1">
        <p className={`text-lg leading-snug font-semibold wrap-anywhere ${done ? 'text-slate-600' : ''}`}>
          {item.item_name}
        </p>
        <span
          className={`my-1 inline-block rounded-md px-2 py-0.5 text-sm font-medium ${CATEGORY_COLOURS[item.category]}`}
        >
          {item.category}
        </span>
        <p className="text-sm wrap-anywhere text-slate-600">
          Added by {item.added_by ?? 'someone'} · {formatWhen(item.created_at)}
        </p>
        {item.purchased_at && (
          <p className="text-sm text-teal-800">Purchased · {formatWhen(item.purchased_at)}</p>
        )}
      </div>
      {onEdit && (
        <button
          onClick={() => setEditing(true)}
          disabled={busy}
          aria-label={`Edit ${item.item_name}`}
          className="h-12 shrink-0 rounded-xl px-3 font-semibold text-slate-700 active:bg-slate-100 disabled:opacity-50"
        >
          Edit
        </button>
      )}
      {onToggle && (
        <button
          onClick={toggle}
          disabled={busy}
          aria-label={done ? `Put ${item.item_name} back on the list` : `Mark ${item.item_name} as purchased`}
          className={`h-12 shrink-0 rounded-xl px-3 font-semibold disabled:opacity-50 ${
            done
              ? 'border border-slate-300 text-slate-700 active:bg-slate-100'
              : 'bg-teal-50 text-teal-800 ring-1 ring-teal-700/30 active:bg-teal-100'
          }`}
        >
          {done ? 'Undo' : '✓ Bought'}
        </button>
      )}
    </li>
  )
}

type EditFormProps = {
  item: ShoppingItem
  onEdit: NonNullable<Props['onEdit']>
  onDelete: Props['onDelete']
  onClose: () => void
}

function EditForm({ item, onEdit, onDelete, onClose }: EditFormProps) {
  const [text, setText] = useState(item.item_name)
  const [category, setCategory] = useState(item.category)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    setError('')
    const result = await onEdit(item, text, category)
    setBusy(false)
    if (result.ok) onClose()
    else setError(result.message)
  }

  async function remove() {
    setBusy(true)
    await onDelete?.(item)
    setBusy(false)
  }

  return (
    <form onSubmit={submit} onKeyDown={(event) => event.key === 'Escape' && !busy && onClose()} noValidate>
      <input
        autoFocus
        value={text}
        onChange={(event) => {
          setText(event.target.value)
          setError('')
        }}
        readOnly={busy}
        aria-label="Item name"
        aria-invalid={Boolean(error)}
        maxLength={100}
        autoComplete="off"
        autoCapitalize="words"
        enterKeyHint="done"
        className="h-14 w-full rounded-xl border border-slate-300 bg-white px-4 text-lg"
      />
      <CategorySelect value={category} onChange={setCategory} disabled={busy} className="mt-2 w-full" />
      <p role="alert" className="mt-2 font-medium text-red-700 empty:hidden">
        {error}
      </p>
      <div className="mt-3 flex gap-2">
        {onDelete && (
          <button
            type="button"
            onClick={remove}
            disabled={busy}
            className="h-12 flex-1 rounded-xl border border-red-300 font-semibold text-red-700 active:bg-red-50 disabled:opacity-50"
          >
            Delete
          </button>
        )}
        <button
          type="button"
          onClick={onClose}
          disabled={busy}
          className="h-12 flex-1 rounded-xl border border-slate-300 font-semibold text-slate-700 active:bg-slate-100 disabled:opacity-50"
        >
          Cancel
        </button>
        <button
          disabled={busy}
          className="h-12 flex-1 rounded-xl bg-teal-700 font-semibold text-white active:bg-teal-800 disabled:opacity-60"
        >
          Save
        </button>
      </div>
    </form>
  )
}
