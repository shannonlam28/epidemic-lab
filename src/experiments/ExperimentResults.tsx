import { OutcomeSummary } from '../OutcomeSummary'
import { lazy, Suspense, useMemo } from 'react'
import type { ExperimentResult } from './runner'
import { compareMeans, summarize, summarizePairs } from './statistics'
import { experimentEducation } from './education'

const ExperimentCharts = lazy(() => import('./ExperimentCharts'))
const number = new Intl.NumberFormat('en', { maximumFractionDigits: 2 })
const delta = new Intl.NumberFormat('en', { maximumFractionDigits: 2, signDisplay: 'exceptZero' })

const distributionRows = [
  ['Median cumulative infections', 'median'],
  ['Sample standard deviation', 'sd'],
  ['Minimum', 'min'],
  ['Maximum', 'max'],
  ['5th percentile', 'p05'],
  ['95th percentile', 'p95'],
] as const

function display(value: number | null, suffix = '', signed = false) {
  return value === null ? '—' : (signed ? delta : number).format(value) + suffix
}

export function ExperimentResults({ result }: { result: ExperimentResult }) {
  const { input, pairs, maxDays } = result
  const samePopulation = input.baseline.population === input.intervention.population
  const { a, b, differences, paired } = useMemo(() => {
    const a = summarize(pairs.map((pair) => pair.baseline), input.baseline.population)
    const b = summarize(pairs.map((pair) => pair.intervention), input.intervention.population)
    return { a, b, differences: compareMeans(a, b, samePopulation), paired: summarizePairs(result) }
  }, [input, pairs, result, samePopulation])
  const incomplete = a.incomplete > 0 || b.incomplete > 0

  const outcomes = (
    <div className="experiment-outcomes comparison-results">
        <h3>Key outcomes</h3>
        {incomplete && <p className="experiment-incomplete" role="status">
          Incomplete at day {maxDays}: {a.incomplete} baseline and {b.incomplete} intervention.
          Cumulative infections and peaks are outcomes observed through the {maxDays}-day follow-up window.
        </p>}
        <OutcomeSummary rows={differences.filter(({ unit }) => unit !== 'days').map(({ label, a, b, unit }) => {
          const suffix = unit === '%' ? '%' : ' people'
          return { label, baseline: display(a, suffix), intervention: display(b, suffix) }
        })} />
        <div className="comparison-table-scroll" tabIndex={0} role="region" aria-label="Experiment statistics">
          <table>
            <thead><tr><th scope="col">Outcome</th><th scope="col">Baseline</th><th scope="col">Intervention</th>
              <th scope="col">Difference</th><th scope="col">Relative change</th></tr></thead>
            <tbody>
              {differences.map(({ label, a, b, unit, difference, relative }) => {
                const suffix = unit === '%' ? '%' : unit === 'days' ? ' days' : ''
                return <tr key={label}><th scope="row">{unit === 'days' ? 'Mean outbreak duration among completed outbreaks' : label}</th><td>{display(a, suffix)}</td><td>{display(b, suffix)}</td>
                  <td>{display(difference, unit === '%' ? ' pp' : suffix, true)}</td><td>{display(relative, '%', true)}</td></tr>
              })}
              <tr><th scope="row">Completed trials (duration sample)</th><td>{a.completed} / {pairs.length}</td>
                <td>{b.completed} / {pairs.length}</td><td>—</td><td>—</td></tr>
              <tr><th scope="row">No outbreak started</th><td>{a.noStart}</td><td>{b.noStart}</td><td>—</td><td>—</td></tr>
              <tr><th scope="row">Incomplete at follow-up</th><td>{a.incomplete}</td><td>{b.incomplete}</td><td>—</td><td>—</td></tr>
            </tbody>
          </table>
        </div>
        <p>Differences are intervention minus baseline. “pp” means percentage points. Relative changes require a nonzero baseline.
          For unequal populations, comparisons use percentages of each population. Incomplete trials omit relative duration change.</p>
        <p>{experimentEducation.duration}</p>
        <p>Mean peak simultaneous infections averages the peaks of individual trials. The peak of the mean infection curve is the highest value after averaging active infections by day.</p>
        <details className="experiment-metric-help">
          <summary>Distribution details and paired trial differences</summary>
          <p>Cumulative infections{incomplete ? ` observed through day ${maxDays}` : ''}{samePopulation ? ' (people)' : ' (% of population)'}</p>
          <div className="comparison-table-scroll" tabIndex={0} role="region" aria-label="Cumulative infection distribution">
            <table><thead><tr><th scope="col">Statistic</th><th scope="col">Baseline</th><th scope="col">Intervention</th></tr></thead>
              <tbody>{distributionRows.map(([label, key]) => <tr key={key}><th scope="row">{label}</th>
                <td>{display((samePopulation ? a.cumulative : a.cumulativePercent)[key])}</td>
                <td>{display((samePopulation ? b.cumulative : b.cumulativePercent)[key])}</td></tr>)}</tbody>
            </table>
          </div>
          <p>Paired differences subtract the baseline result from the intervention result for each matching trial seed. {experimentEducation.seed}</p>
          {!samePopulation && <p>Use percentage points to compare unequal populations. Raw count differences below are descriptive.</p>}
          <div className="comparison-table-scroll" tabIndex={0} role="region" aria-label="Paired trial differences">
            <table><thead><tr><th scope="col">Paired difference</th><th scope="col">Mean</th><th scope="col">Median</th></tr></thead>
              <tbody>
                <tr><th scope="row">Cumulative infections</th><td>{display(paired.cumulative.mean, ' people', true)}</td>
                  <td>{display(paired.cumulative.median, ' people', true)}</td></tr>
                <tr><th scope="row">Population ever infected</th><td>{display(paired.percentagePoints.mean, ' pp', true)}</td>
                  <td>{display(paired.percentagePoints.median, ' pp', true)}</td></tr>
              </tbody>
            </table>
          </div>
        </details>
        <details className="experiment-metric-help">
          <summary>How to read these statistics</summary>
          <p>The mean is the average and the median is the middle outcome. Sample standard deviation describes how far trial results tend to spread from the mean. Percentiles mark positions in the sorted outcomes.</p>
          <p>{experimentEducation.variability}</p>
          {experimentEducation.lesson && <p>{experimentEducation.lesson}</p>}
        </details>
      </div>
  )

  return (
    <>
      <p className="experiment-run-meta">{pairs.length} trial pairs · Master seed {input.masterSeed} · {maxDays}-day follow-up</p>
      <Suspense fallback={<div className="chart-placeholder" role="status">Loading experiment charts…</div>}>
        <ExperimentCharts result={result}>{outcomes}</ExperimentCharts>
      </Suspense>
    </>
  )
}
