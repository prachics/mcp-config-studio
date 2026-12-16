import type { Problem } from '../formats/problems'

interface Props {
  problems: Problem[]
  isEmpty: boolean
  isUnknown: boolean
  onSelect: (line: number) => void
}

export function ProblemsList({ problems, isEmpty, isUnknown, onSelect }: Props) {
  if (isEmpty) {
    return <p className="text-sm text-slate-400">Paste a config on the left, or load the example.</p>
  }
  return (
    <div className="flex flex-col gap-3">
      {isUnknown && (
        <p className="rounded-md border border-slate-700 p-3 text-sm text-slate-300">
          Couldn't tell which tool this is for. Pick one above to check it against that tool's rules.
        </p>
      )}
      {problems.length === 0 && !isUnknown ? (
        <p className="flex items-center gap-2 text-sm text-emerald-400">
          <span aria-hidden="true">●</span> No problems found.
        </p>
      ) : (
        <ul className="flex flex-col gap-2" aria-label="Problems">
          {problems.map((problem, i) => (
            <li key={`${problem.line}-${i}`}>
              <button
                type="button"
                onClick={() => onSelect(problem.line)}
                className={`w-full rounded-md border px-3 py-2 text-left text-sm [overflow-wrap:anywhere] hover:bg-slate-800 ${
                  problem.severity === 'error'
                    ? 'border-red-900 text-red-300'
                    : 'border-amber-900 text-amber-300'
                }`}
              >
                <span className="font-mono text-xs text-slate-400">Line {problem.line}</span>{' '}
                {problem.message}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
