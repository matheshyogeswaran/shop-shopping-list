import { CATEGORIES, type Category } from '../lib/categories'

type Props = {
  value: Category
  onChange: (category: Category) => void
  disabled: boolean
  className?: string
}

export function CategorySelect({ value, onChange, disabled, className = '' }: Props) {
  return (
    <select
      value={value}
      onChange={(event) => onChange(event.target.value as Category)}
      disabled={disabled}
      aria-label="Category"
      className={`h-14 min-w-0 rounded-xl border border-slate-300 bg-white px-2 text-base ${className}`}
    >
      {CATEGORIES.map((category) => (
        <option key={category}>{category}</option>
      ))}
    </select>
  )
}
