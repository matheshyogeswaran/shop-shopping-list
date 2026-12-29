import { useRef, useState, type FormEvent } from 'react'
import type { Result } from '../lib/useShoppingList'

type Props = { onAdd: (name: string) => Promise<Result> }

export function AddItemForm({ onAdd }: Props) {
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    setError('')
    const result = await onAdd(text)
    setBusy(false)
    if (result.ok) setText('')
    else setError(result.message)
    input.current?.focus() // ready for the next item
  }

  return (
    <form onSubmit={submit} noValidate>
      <div className="flex gap-2">
        <input
          ref={input}
          value={text}
          onChange={(event) => {
            setText(event.target.value)
            setError('')
          }}
          readOnly={busy}
          placeholder="What do we need?"
          aria-label="What do we need?"
          aria-invalid={Boolean(error)}
          aria-describedby="add-error"
          maxLength={100}
          autoComplete="off"
          autoCapitalize="words"
          enterKeyHint="done"
          className="h-14 min-w-0 flex-1 rounded-xl border border-slate-300 bg-white px-4 text-lg"
        />
        <button
          disabled={busy}
          className="h-14 w-24 shrink-0 rounded-xl bg-teal-700 text-lg font-semibold text-white active:bg-teal-800 disabled:opacity-60"
        >
          {busy ? 'Adding…' : 'Add'}
        </button>
      </div>
      <p id="add-error" role="alert" className="mt-2 font-medium text-red-700 empty:hidden">
        {error}
      </p>
    </form>
  )
}
