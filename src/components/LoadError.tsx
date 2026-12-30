type Props = { message: string; onRetry: () => void }

export function LoadError({ message, onRetry }: Props) {
  return (
    <div role="alert" className="flex items-center justify-between gap-3 rounded-xl bg-amber-100 p-4 text-amber-950">
      <span>{message}</span>
      <button onClick={onRetry} className="h-12 shrink-0 rounded-xl bg-white px-4 font-semibold">
        Try again
      </button>
    </div>
  )
}
