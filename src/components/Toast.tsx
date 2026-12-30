import { useEffect, useState } from 'react'

export type Notice = { text: string; undo?: () => void }

export function useNotice() {
  const [notice, setNotice] = useState<Notice | null>(null)

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => setNotice(null), notice.undo ? 6000 : 3000)
    return () => window.clearTimeout(timer)
  }, [notice])

  return [notice, setNotice] as const
}

export function Toast({ notice }: { notice: Notice | null }) {
  return (
    <div
      role="status"
      className="pointer-events-none fixed inset-x-0 bottom-0 flex justify-center p-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
    >
      {notice && (
        <div className="pointer-events-auto flex min-h-14 max-w-md items-center gap-4 rounded-xl bg-slate-900 px-5 py-1 font-medium text-white shadow-lg">
          <span className="wrap-anywhere">{notice.text}</span>
          {notice.undo && (
            <button onClick={notice.undo} className="h-12 px-2 font-bold text-teal-300 focus-visible:outline-white">
              Undo
            </button>
          )}
        </div>
      )}
    </div>
  )
}
