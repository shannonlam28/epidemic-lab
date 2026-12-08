import { useId, useState } from 'react'

export function InfoTip({ label, explanation }: { label: string; explanation: string }) {
  const id = useId()
  const [dismissed, setDismissed] = useState(false)
  return (
    <span className="info-tip" data-dismissed={dismissed} onPointerEnter={(event) => {
      if (!event.currentTarget.contains(document.activeElement)) setDismissed(false)
    }}>
      <button type="button" className="metric-info" aria-label={`About ${label.toLowerCase()}`}
        aria-describedby={id}
        onClick={(event) => { setDismissed(false); event.currentTarget.focus() }}
        onBlur={() => setDismissed(false)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') setDismissed(true)
        }}>
        <svg viewBox="0 0 20 20" width="17" height="17" fill="none" aria-hidden="true">
          <circle cx="10" cy="10" r="8" stroke="currentColor" strokeWidth="1.5" />
          <circle cx="10" cy="6" r="1" fill="currentColor" />
          <path d="M10 9v5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </button>
      <span className="metric-tooltip" role="tooltip" id={id}>{explanation}</span>
    </span>
  )
}
