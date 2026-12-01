import { useId } from 'react'

export function InfoTip({ label, explanation }: { label: string; explanation: string }) {
  const id = useId()
  return (
    <span className="info-tip">
      <button type="button" className="metric-info" aria-label={`About ${label.toLowerCase()}`}
        aria-describedby={id}
        onClick={(event) => event.currentTarget.focus()}
        onKeyDown={(event) => {
          if (event.key === 'Escape') event.currentTarget.blur()
        }}>?</button>
      <span className="metric-tooltip" role="tooltip" id={id}>{explanation}</span>
    </span>
  )
}
