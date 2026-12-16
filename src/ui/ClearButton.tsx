import { useEffect, useState } from 'react'

/** Two clicks to clear, so one slip doesn't lose your work. */
export function ClearButton({ onClear, disabled }: { onClear: () => void; disabled: boolean }) {
  const [armed, setArmed] = useState(false)
  useEffect(() => {
    if (!armed) return
    const timer = setTimeout(() => setArmed(false), 4000)
    return () => clearTimeout(timer)
  }, [armed])
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => {
        if (armed) {
          setArmed(false)
          onClear()
        } else setArmed(true)
      }}
      className={`rounded-md px-3 py-1.5 text-sm disabled:opacity-40 ${
        armed ? 'bg-red-700 text-white hover:bg-red-600' : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
      }`}
    >
      {armed ? 'Click again to clear' : 'Clear everything'}
    </button>
  )
}
