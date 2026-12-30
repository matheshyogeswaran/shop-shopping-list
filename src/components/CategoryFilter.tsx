import { CATEGORIES, type Category } from '../lib/categories'
import type { ShoppingItem } from '../lib/supabase'

export type Filter = Category | 'all'

type Props = { items: ShoppingItem[]; value: Filter; onChange: (filter: Filter) => void }

/** A row of buttons that scrolls sideways on small screens. */
export function CategoryFilter({ items, value, onChange }: Props) {
  return (
    <div role="group" aria-label="Filter by category" className="-mx-4 mb-3 flex gap-2 overflow-x-auto px-4 py-1 sm:flex-wrap">
      {(['all', ...CATEGORIES] as const).map((filter) => {
        const count = filter === 'all' ? 0 : items.filter((item) => item.category === filter).length
        return (
          <button
            key={filter}
            onClick={() => onChange(filter)}
            aria-pressed={value === filter}
            className="h-12 shrink-0 rounded-xl border border-slate-300 bg-white px-4 font-medium text-slate-700 aria-pressed:border-teal-700 aria-pressed:bg-teal-700 aria-pressed:text-white"
          >
            {filter === 'all' ? 'All Categories' : filter}
            {count > 0 && ` (${count})`}
          </button>
        )
      })}
    </div>
  )
}
