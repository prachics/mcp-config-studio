import { isSecretFlag } from '../secrets'
import { SecretInput } from './SecretInput'

/** True for a value that follows a secret flag, or is one: "--api-key", "sk-..." or "--token=...". */
function isSecretArg(values: string[], i: number): boolean {
  const eq = values[i].indexOf('=')
  return (i > 0 && isSecretFlag(values[i - 1])) || (eq > 0 && isSecretFlag(values[i].slice(0, eq)))
}

interface Props {
  label: string
  values: string[]
  onChange: (values: string[]) => void
  placeholder: string
}

/** Editable rows for a list of text values, such as args. */
export function ListRows({ label, values, onChange, placeholder }: Props) {
  const update = (index: number, value: string) => onChange(values.map((v, i) => (i === index ? value : v)))
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 text-xs font-medium text-slate-400">{label}</legend>
      {values.map((value, i) => (
        <div key={i} className="flex gap-2">
          {isSecretArg(values, i) ? (
            <SecretInput label={`${label} ${i + 1}`} value={value} onChange={(v) => update(i, v)} />
          ) : (
            <input
              aria-label={`${label} ${i + 1}`}
              className="field min-w-0 flex-1 font-mono"
              placeholder={placeholder}
              value={value}
              onChange={(e) => update(i, e.target.value)}
            />
          )}
          <button
            type="button"
            className="icon-button"
            aria-label={`Remove ${label.toLowerCase()} ${i + 1}`}
            onClick={() => onChange(values.filter((_, j) => j !== i))}
          >
            ×
          </button>
        </div>
      ))}
      <button type="button" className="self-start text-xs text-sky-400 hover:underline" onClick={() => onChange([...values, ''])}>
        + Add {label.toLowerCase().replace(/s$/, '')}
      </button>
    </fieldset>
  )
}
