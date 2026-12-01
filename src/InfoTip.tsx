import { useId, useState } from 'react'

export function InfoTip({ label, explanation }: { label: string; explanation: string }) {
  const id = useId()
  const [dismissed, setDismissed] = useState(false)
  return (
    <span className="info-tip" data-dismissed={dismissed} onPointerLeave={() => setDismissed(false)}>
      <button type="button" className="metric-info" aria-label={`About ${label.toLowerCase()}`}
        aria-describedby={id}
        onClick={(event) => { setDismissed(false); event.currentTarget.focus() }}
        onBlur={() => setDismissed(false)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') setDismissed(true)
        }}>?</button>
      <span className="metric-tooltip" role="tooltip" id={id}>{explanation}</span>
    </span>
  )
}
