import { useState } from 'react'
import { formatWhen } from '../lib/format'
import type { ShoppingItem } from '../lib/supabase'

type Props = {
  item: ShoppingItem
  /** Leave out when this person can't change items. */
  onToggle?: (item: ShoppingItem) => Promise<void>
}

export function ItemRow({ item, onToggle }: Props) {
  const [busy, setBusy] = useState(false)
  const done = item.is_purchased

  async function toggle() {
    setBusy(true)
    await onToggle?.(item)
    setBusy(false)
  }

  return (
    <li className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4">
      <div className="min-w-0 flex-1">
        <p className={`text-lg leading-snug font-semibold wrap-anywhere ${done ? 'text-slate-600' : ''}`}>
          {item.item_name}
        </p>
        <p className="mt-0.5 text-sm wrap-anywhere text-slate-600">
          Added by {item.added_by ?? 'someone'} · {formatWhen(item.created_at)}
        </p>
        {item.purchased_at && (
          <p className="text-sm text-teal-800">Purchased · {formatWhen(item.purchased_at)}</p>
        )}
      </div>
      {onToggle && (
        <button
          onClick={toggle}
          disabled={busy}
          aria-label={done ? `Put ${item.item_name} back on the list` : `Mark ${item.item_name} as purchased`}
          className={`h-12 shrink-0 rounded-xl px-4 font-semibold disabled:opacity-50 ${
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
