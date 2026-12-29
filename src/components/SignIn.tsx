import { useState, type FormEvent } from 'react'
import { tidy } from '../lib/format'
import { LOGIN_EMAILS, supabase, type Role } from '../lib/supabase'

type Props = { name: string; onNameChange: (name: string) => void }

const field = 'mt-1 h-14 w-full rounded-xl border border-slate-300 bg-white px-4 text-lg'

export function SignIn({ name, onNameChange }: Props) {
  const [draftName, setDraftName] = useState(name)
  const [passcode, setPasscode] = useState('')
  const [role, setRole] = useState<Role>('staff')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    const cleanName = tidy(draftName)
    if (!cleanName) return setError('Enter your name.')

    setBusy(true)
    setError('')
    onNameChange(cleanName)
    const { error } = await supabase.auth.signInWithPassword({ email: LOGIN_EMAILS[role], password: passcode })
    if (error) {
      setError(
        error.code === 'invalid_credentials'
          ? 'That passcode isn’t right. Try again.'
          : 'Couldn’t sign in. Check your connection and try again.',
      )
      setBusy(false)
    }
  }

  return (
    <main className="mx-auto max-w-sm px-5 py-12">
      <h1 className="text-2xl font-bold">Shop Shopping List</h1>
      <p className="mt-1 text-slate-600">You only need to do this once on this phone.</p>

      <form onSubmit={submit} className="mt-8 space-y-5">
        <label className="block font-medium">
          Your name
          <input
            className={field}
            value={draftName}
            onChange={(event) => setDraftName(event.target.value)}
            maxLength={50}
            autoComplete="given-name"
            required
          />
        </label>

        <fieldset>
          <legend className="font-medium">I am</legend>
          <div className="mt-1 grid grid-cols-2 gap-2">
            {(['staff', 'owner'] as const).map((option) => (
              <label
                key={option}
                className="flex h-14 cursor-pointer items-center justify-center rounded-xl border border-slate-300 bg-white text-lg font-medium has-checked:border-teal-700 has-checked:bg-teal-50 has-checked:text-teal-800 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-teal-700"
              >
                <input
                  type="radio"
                  name="role"
                  className="sr-only"
                  checked={role === option}
                  onChange={() => setRole(option)}
                />
                {option === 'staff' ? 'Staff' : 'Owner'}
              </label>
            ))}
          </div>
        </fieldset>

        <label className="block font-medium">
          Passcode
          <input
            className={field}
            type="password"
            value={passcode}
            onChange={(event) => setPasscode(event.target.value)}
            autoComplete="current-password"
            required
          />
        </label>

        {error && (
          <p role="alert" className="font-medium text-red-700">
            {error}
          </p>
        )}

        <button
          disabled={busy}
          className="h-14 w-full rounded-xl bg-teal-700 text-lg font-semibold text-white active:bg-teal-800 disabled:opacity-60"
        >
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </main>
  )
}
