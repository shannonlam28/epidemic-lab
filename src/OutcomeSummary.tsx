export function OutcomeSummary({ rows }: {
  rows: readonly { label: string; baseline: string; intervention: string }[]
}) {
  return (
    <dl className="comparison-highlights">
      {rows.map(({ label, baseline, intervention }) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>
            <span className="outcome-value condition-baseline"><small>Baseline</small><strong>{baseline}</strong></span>
            <span className="outcome-value condition-intervention"><small>Intervention</small><strong>{intervention}</strong></span>
          </dd>
        </div>
      ))}
    </dl>
  )
}
