import { useState } from 'react'

interface Props {
  value: string
  onChange: (value: string) => void
  label: string
  placeholder?: string
}

/** A text box that shows dots until "Show" is pressed. */
export function SecretInput({ value, onChange, label, placeholder }: Props) {
  const [visible, setVisible] = useState(false)
  return (
    <div className="flex min-w-0 flex-1 gap-1">
      <input
        aria-label={label}
        type={visible ? 'text' : 'password'}
        autoComplete="off"
        spellCheck={false}
        className="field min-w-0 flex-1 font-mono"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      <button
        type="button"
        className="rounded-md px-2 text-xs text-slate-400 hover:bg-slate-800 hover:text-slate-200"
        onClick={() => setVisible((v) => !v)}
        aria-label={`${visible ? 'Hide' : 'Show'} ${label}`}
      >
        {visible ? 'Hide' : 'Show'}
      </button>
    </div>
  )
}
