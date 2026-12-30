// The database only accepts these names. To change them, add a migration too.
export const CATEGORIES = [
  'Grocery',
  'Drinks',
  'Alcohol',
  'Chocolate & Sweets',
  'Crisps',
  'Cigarettes, Vapes & Tobacco',
  'Other',
] as const

export type Category = (typeof CATEGORIES)[number]

export const DEFAULT_CATEGORY: Category = 'Grocery'

export const CATEGORY_COLOURS: Record<Category, string> = {
  Grocery: 'bg-green-100 text-green-900',
  Drinks: 'bg-sky-100 text-sky-900',
  Alcohol: 'bg-purple-100 text-purple-900',
  'Chocolate & Sweets': 'bg-pink-100 text-pink-900',
  Crisps: 'bg-yellow-200 text-yellow-950',
  'Cigarettes, Vapes & Tobacco': 'bg-orange-100 text-orange-900',
  Other: 'bg-slate-200 text-slate-800',
}
