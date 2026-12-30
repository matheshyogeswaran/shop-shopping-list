import { useEffect, useState } from 'react'
import type { Role } from '../lib/supabase'
import { ShoppingList } from './ShoppingList'
import { TemperatureRecords } from './TemperatureRecords'

// The page is kept in the address, so reload and the back button work.
const PAGES = [
  { hash: '#shopping', label: 'Shopping List', title: 'Shop Shopping List', subtitle: 'Shared list for everyone' },
  {
    hash: '#temperature',
    label: 'Temperature Records',
    title: 'Temperature Records',
    subtitle: 'Morning and evening checks',
  },
]

const currentPage = () => PAGES.find(({ hash }) => hash === window.location.hash) ?? PAGES[0]

type Props = { name: string; role: Role; onSignOut: () => void }

export function Home({ name, role, onSignOut }: Props) {
  const [page, setPage] = useState(currentPage)

  useEffect(() => {
    const update = () => {
      setPage(currentPage())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', update)
    return () => window.removeEventListener('hashchange', update)
  }, [])

  return (
    <div className="min-h-dvh pb-28">
      <header className="bg-teal-700 pt-[env(safe-area-inset-top)] text-white">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-3 px-4 py-4">
          <div>
            <h1 className="text-xl font-bold">{page.title}</h1>
            <p className="text-teal-50">{page.subtitle}</p>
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

      <nav aria-label="Main" className="sticky top-0 z-10 border-b border-slate-200 bg-white">
        <div className="mx-auto grid max-w-2xl grid-cols-2">
          {PAGES.map(({ hash, label }) => (
            <a
              key={hash}
              href={hash}
              aria-current={hash === page.hash ? 'page' : undefined}
              className="flex h-14 items-center justify-center border-b-4 border-transparent px-2 text-center font-semibold text-slate-600 aria-[current=page]:border-teal-700 aria-[current=page]:text-teal-800"
            >
              {label}
            </a>
          ))}
        </div>
      </nav>

      {page.hash === '#temperature' ? (
        <TemperatureRecords name={name} isOwner={role === 'owner'} />
      ) : (
        <ShoppingList name={name} canPurchase={role === 'owner'} />
      )}
    </div>
  )
}
