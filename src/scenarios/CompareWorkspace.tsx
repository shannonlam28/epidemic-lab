import { ScrollableTable } from '../ScrollableTable'
import { OutcomeSummary } from '../OutcomeSummary'
import { routeHref } from '../navigation/routes'
import { lazy, Suspense, useState, type ReactNode } from 'react'
import { compareOutcomes, compareSettings } from './comparison'
import type { Scenario, ScenarioRole } from './scenarios'

const ComparisonChart = lazy(() => import('./ComparisonChart'))
const valueFormat = new Intl.NumberFormat('en', { maximumFractionDigits: 2 })
const deltaFormat = new Intl.NumberFormat('en', { maximumFractionDigits: 2, signDisplay: 'exceptZero' })

function ScenarioPicker({ role, scenarios, selected, excluded, writesBlocked, onSelect, onLoad, onDelete }: {
  role: ScenarioRole
  scenarios: readonly Scenario[]
  selected?: Scenario
  excluded?: Scenario
  writesBlocked: boolean
  onSelect: (id: string) => void
  onLoad: (scenario: Scenario) => void
  onDelete: (scenario: Scenario) => void
}) {
  const [pendingDelete, setPendingDelete] = useState<string>()
  const label = role === 'baseline' ? 'Baseline' : 'Intervention'
  return (
    <div className={`scenario-picker condition-${role}`}>
      <label htmlFor={`scenario-${role}`}>{label} scenario</label>
      <select id={`scenario-${role}`} value={selected?.id ?? ''} onChange={(event) => {
        setPendingDelete(undefined)
        onSelect(event.currentTarget.value)
      }}>
        <option value="">Choose a saved run</option>
        {scenarios.map((scenario) => <option key={scenario.id} value={scenario.id}
          disabled={scenario.id === excluded?.id}>{scenario.name}</option>)}
      </select>
      {selected && <div className="scenario-actions">
        <button type="button" onClick={() => onLoad(selected)}>
          {role === 'baseline' ? 'Use baseline settings' : 'Load settings'}
        </button>
        {!writesBlocked && (pendingDelete === selected.id ? <>
          <button type="button" onClick={() => {
            onDelete(selected)
            setPendingDelete(undefined)
          }}>Confirm delete</button>
          <button type="button" onClick={() => setPendingDelete(undefined)}>Cancel</button>
        </> : <button type="button" aria-label={`Delete ${label.toLowerCase()} scenario`}
          onClick={() => setPendingDelete(selected.id)}>Delete</button>)}
      </div>}
    </div>
  )
}

export default function CompareWorkspace({ scenarios, baseline, intervention, onSelect, onLoad, onDelete, message, error, lessonId, writesBlocked, recovery }: {
  scenarios: readonly Scenario[]
  baseline?: Scenario
  intervention?: Scenario
  message: string
  error: boolean
  lessonId?: string
  writesBlocked: boolean
  recovery: ReactNode
  onSelect: (role: ScenarioRole, id: string) => void
  onLoad: (scenario: Scenario) => void
  onDelete: (scenario: Scenario) => void
}) {
  const outcomes = baseline && intervention ? compareOutcomes(baseline, intervention) : null
  const settings = baseline ? compareSettings(baseline.settings, intervention?.settings)
    : intervention ? compareSettings(intervention.settings) : null

  const changed = settings?.filter((setting) => setting.differs) ?? []
  const orderedSettings = settings && [...settings].sort((a, b) => Number(b.differs) - Number(a.differs))

  return (
    <section id="compare" className="compare-workspace" aria-labelledby="compare-title">
      <div className="compare-heading page-intro">
        <div>
          <h1 id="compare-title">Compare</h1>
          <p>Compare two saved outbreak scenarios on the same simulated timeline.</p>
        </div>
        {lessonId && <a href={routeHref('learn', lessonId)}>Return to lesson</a>}
      </div>
      {message && <p role={error ? 'alert' : 'status'} className={error ? 'scenario-error' : 'scenario-message'}>{message}</p>}
      {recovery}
      <div className="panel scenario-panel">
        {scenarios.length === 0 ? <div className="scenario-empty exhibit-empty">
          <h2>Compare two outbreaks</h2>
          <p>Finish and save a run in Simulator, then choose a second run to compare.</p>
          <a className="action-link" href={routeHref('workspace')}>Open Simulator</a>
        </div> : <>
          <div className="scenario-pickers">
            <ScenarioPicker role="baseline" scenarios={scenarios} writesBlocked={writesBlocked} selected={baseline} excluded={intervention}
              onSelect={(id) => onSelect('baseline', id)} onLoad={onLoad} onDelete={onDelete} />
            <ScenarioPicker role="intervention" scenarios={scenarios} writesBlocked={writesBlocked} selected={intervention} excluded={baseline}
              onSelect={(id) => onSelect('intervention', id)} onLoad={onLoad} onDelete={onDelete} />
          </div>
          {baseline && intervention && <p className="compare-change-summary">
            <strong>{changed.length ? 'Changed parameters' : 'Identical parameters'}</strong>
            {changed.length > 0 && <span>{changed.map(({ label }) => label).join(' · ')}</span>}
          </p>}
          {baseline && intervention && outcomes ? <>
            <Suspense fallback={<p className="chart-placeholder" role="status">Loading comparison graph…</p>}>
              <ComparisonChart key={JSON.stringify([baseline.id, intervention.id])} baseline={baseline} intervention={intervention} />
            </Suspense>
            <div className="comparison-results">
              <h3>Outcomes</h3>
              <OutcomeSummary rows={outcomes.filter(({ label }) => label !== 'Cumulative infections')
                .map(({ label, baseline, intervention, unit }) => {
                  const suffix = unit === 'points' ? '%' : unit === 'days' ? ' days' : ' people'
                  return { label, baseline: valueFormat.format(baseline) + suffix,
                    intervention: valueFormat.format(intervention) + suffix }
                })} />
              {changed.filter(({ label }) => label !== 'Random seed').length > 1 &&
                <p className="compare-note">Several settings differ, so this comparison cannot isolate the effect of any one setting.</p>}
              <p className="compare-note">Outcomes vary across stochastic runs. To test a single change, copy the baseline settings and keep its seed. A single comparison cannot establish that an intervention is effective.</p>
              <ScrollableTable label="Scenario outcomes">
                <table>
                  <thead><tr><th scope="col">Outcome</th><th scope="col">Baseline</th><th scope="col">Intervention</th>
                    <th scope="col">Difference</th><th scope="col">Relative change</th></tr></thead>
                  <tbody>{outcomes.map(({ label, baseline, intervention, difference, unit, relative }) => {
                    const suffix = unit === 'points' ? '%' : unit === 'days' ? ' days' : ''
                    const deltaSuffix = unit === 'points' ? ' pp' : suffix
                    return <tr key={label}><th scope="row">{label}</th>
                      <td>{valueFormat.format(baseline)}{suffix}</td><td>{valueFormat.format(intervention)}{suffix}</td>
                      <td>{deltaFormat.format(difference)}{deltaSuffix}</td>
                      <td>{relative === null ? '—' : `${deltaFormat.format(relative)}%`}</td></tr>
                  })}</tbody>
                </table>
              </ScrollableTable>
              <p>Difference is intervention minus baseline. “pp” means percentage points. Relative change uses the baseline as its denominator. A dash marks a zero baseline or a raw count from unequal populations.</p>
            </div>
          </> : <p className="scenario-empty">Select two different saved runs to view outcomes together.</p>}
          {orderedSettings && <details className="comparison-results compare-parameters" open={!baseline || !intervention}>
            <summary>Saved parameters</summary>
            {baseline && intervention && <p>Changed settings are highlighted. Playback speed only controls how fast a run is displayed.</p>}
            <ScrollableTable label="Saved scenario parameters">
              <table>
                <thead><tr><th scope="col">Parameter</th>{baseline && <th scope="col">Baseline</th>}
                  {intervention && <th scope="col">Intervention</th>}</tr></thead>
                <tbody>{orderedSettings.map((setting) => <tr key={setting.label} className={setting.differs ? 'changed-parameter' : undefined}>
                  <th scope="row">{setting.label}{setting.differs && <span className="parameter-changed">Changed</span>}</th>
                  {baseline && <td>{setting.baseline}</td>}
                  {intervention && <td>{baseline ? setting.intervention : setting.baseline}</td>}
                </tr>)}</tbody>
              </table>
            </ScrollableTable>
          </details>}
        </>}
      </div>
    </section>
  )
}
