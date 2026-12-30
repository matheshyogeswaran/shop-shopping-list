import type { Session } from '@supabase/supabase-js'
import { useEffect, useState } from 'react'
import { ShoppingList } from './components/ShoppingList'
import { SignIn } from './components/SignIn'
import { LISTS_KEY, readStored, writeStored } from './lib/storage'
import { isConfigured, supabase, type Role } from './lib/supabase'

export default function App() {
  // undefined = still checking whether this phone is signed in
  const [session, setSession] = useState<Session | null | undefined>(undefined)
  const [name, setName] = useState(() => readStored('name', ''))

  useEffect(() => {
    if (!isConfigured) return
    const { data } = supabase.auth.onAuthStateChange((_event, next) => setSession(next))
    return () => data.subscription.unsubscribe()
  }, [])

  function saveName(next: string) {
    writeStored('name', next)
    setName(next)
  }

  async function signOut() {
    // 'local' matters: the login is shared, and the default would sign out every phone.
    await supabase.auth.signOut({ scope: 'local' })
    writeStored(LISTS_KEY, null)
  }

  if (!isConfigured) {
    return <Message>Setup needed: add the Supabase URL and publishable key. See README.md.</Message>
  }
  if (session === undefined) return <Message>Loading…</Message>
  if (!session) return <SignIn name={name} onNameChange={saveName} />

  const role = session.user.app_metadata.shop_role as Role | undefined
  if (role !== 'staff' && role !== 'owner') {
    return (
      <Message>
        This login hasn’t been given access yet. Ask the owner to finish the setup in README.md, then sign in again.
        <button onClick={signOut} className="mt-4 block h-12 w-full rounded-xl bg-teal-700 font-semibold text-white">
          Sign out
        </button>
      </Message>
    )
  }

  return <ShoppingList name={name} canPurchase={role === 'owner'} onSignOut={signOut} />
}

function Message({ children }: { children: React.ReactNode }) {
  return <main className="mx-auto max-w-sm px-6 py-24 text-center text-lg text-slate-600">{children}</main>
}
