/** Keeps the minus at the front, wherever the cursor was when typing. */
const minusFirst = (text: string) => (/[-−]/.test(text) ? '-' : '') + text.replace(/[-−]/g, '')

type Props = {
  value: string
  onChange: (value: string) => void
  label: string
  disabled?: boolean
  invalid?: boolean
}

export function TemperatureInput({ value, onChange, label, disabled, invalid }: Props) {
  const isMinus = /^\s*[-−]/.test(value)
  return (
    <div className="flex h-12 rounded-xl border border-slate-300 bg-white focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-teal-700">
      {/* iPhone number keypads have no minus key. */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => onChange(isMinus ? value.replace(/^\s*[-−]/, '') : `-${value.trim()}`)}
        aria-label={`${label}: below zero`}
        aria-pressed={isMinus}
        className="w-11 shrink-0 rounded-l-xl border-r border-slate-300 text-lg font-semibold text-slate-600 aria-pressed:bg-teal-50 aria-pressed:text-teal-800"
      >
        +/−
      </button>
      <input
        value={value}
        onChange={(event) => onChange(minusFirst(event.target.value))}
        readOnly={disabled}
        aria-label={`${label} in °C`}
        aria-invalid={invalid}
        inputMode="decimal"
        autoComplete="off"
        maxLength={6}
        className="w-full min-w-0 bg-transparent px-2 text-lg outline-none"
      />
      <span aria-hidden className="self-center pr-2 text-slate-600">
        °C
      </span>
    </div>
  )
}
