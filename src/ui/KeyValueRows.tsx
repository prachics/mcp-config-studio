import { looksSecret } from '../secrets'
import { SecretInput } from './SecretInput'

interface Props {
  label: string
  values: Record<string, string>
  onChange: (values: Record<string, string>) => void
  keyPlaceholder: string
  valuePlaceholder: string
  newKey: string
}

/** Editable key/value rows for env and headers. Keys stay unique. */
export function KeyValueRows({ label, values, onChange, keyPlaceholder, valuePlaceholder, newKey }: Props) {
  const entries = Object.entries(values)
  const update = (index: number, key: string, value: string) => {
    const next: Record<string, string> = {}
    entries.forEach(([k, v], i) => {
      if (i === index) next[key] = value
      else next[k] = v
    })
    onChange(next)
  }
  const add = () => {
    let key = newKey
    for (let n = 2; key in values; n++) key = `${newKey}_${n}`
    onChange({ ...values, [key]: '' })
  }
  const remove = (index: number) => onChange(Object.fromEntries(entries.filter((_, i) => i !== index)))

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 text-xs font-medium text-slate-400">{label}</legend>
      {entries.map(([key, value], i) => (
        <div key={i} className="flex gap-2">
          <input
            aria-label={`${label} name ${i + 1}`}
            className="field w-2/5 min-w-0 shrink-0 font-mono"
            placeholder={keyPlaceholder}
            value={key}
            onChange={(e) => update(i, e.target.value, value)}
          />
          {looksSecret(key) ? (
            <SecretInput
              label={`${label} value ${i + 1}`}
              placeholder={valuePlaceholder}
              value={value}
              onChange={(v) => update(i, key, v)}
            />
          ) : (
            <input
              aria-label={`${label} value ${i + 1}`}
              className="field min-w-0 flex-1 font-mono"
              placeholder={valuePlaceholder}
              value={value}
              onChange={(e) => update(i, key, e.target.value)}
            />
          )}
          <button type="button" className="icon-button" aria-label={`Remove ${key || 'row'}`} onClick={() => remove(i)}>
            ×
          </button>
        </div>
      ))}
      <button type="button" className="self-start text-xs text-sky-400 hover:underline" onClick={add}>
        + Add {label.toLowerCase()} entry
      </button>
    </fieldset>
  )
}
