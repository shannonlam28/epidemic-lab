import { chartTheme } from '../chartTheme'
import { MeasuredChart } from '../MeasuredChart'
import { useMemo, useState, type ReactNode } from 'react'
import { Area, Bar, BarChart, CartesianGrid, ComposedChart, Line, Tooltip, XAxis, YAxis } from 'recharts'
import type { ExperimentResult } from './runner'
import { distribution, histogram, meanCurves } from './statistics'

const colors = { baseline: chartTheme.baseline, intervention: chartTheme.intervention }
const axis = chartTheme.axis
const tooltip = chartTheme.tooltip
const format = new Intl.NumberFormat('en', { maximumFractionDigits: 2 })

export default function ExperimentCharts({ result, children }: { result: ExperimentResult; children: ReactNode }) {
  const { input, pairs } = result
  const [units, setUnits] = useState<boolean | null>(null)
  const unequal = input.baseline.population !== input.intervention.population
  const percent = unequal || units === true
  const observed = pairs.some((pair) => !pair.baseline.completed || !pair.intervention.completed)
  const cumulativeTitle = observed ? `Cumulative infections through day ${result.maxDays}` : 'Cumulative infections'
  const data = useMemo(() => {
    const values = (role: 'baseline' | 'intervention') => pairs.map((pair) => {
      const cases = pair[role].cumulative
      return percent ? cases / input[role].population * 100 : cases
    })
    const baseline = values('baseline')
    const intervention = values('intervention')
    return {
      bins: histogram(baseline, intervention, percent),
      boxes: { baseline: distribution(baseline), intervention: distribution(intervention) },
      curves: meanCurves(result, percent),
    }
  }, [result, input, pairs, percent])
  const unit = percent ? '%' : ''
  const boxMax = percent ? 100 : Math.max(1, data.boxes.baseline.max, data.boxes.intervention.max)

  return (
    <div className="experiment-charts">
      <div className="compare-chart-heading">
        <h3>Outbreak trajectories</h3>
        {!unequal && <div className="chart-units" role="group" aria-label="Experiment chart units">
          <button type="button" aria-pressed={!percent} onClick={() => setUnits(false)}>Count</button>
          <button type="button" aria-pressed={percent} onClick={() => setUnits(true)}>Percent</button>
        </div>}
      </div>
      <ul className="compare-legend" aria-label="Experiment chart series">
        <li><span className="compare-swatch baseline" />Baseline</li>
        <li><span className="compare-swatch intervention" />Intervention</li>
      </ul>
      <figure>
        <h4>Mean active infections over time</h4>
        <div className="experiment-plot">
          <MeasuredChart>
            <ComposedChart data={data.curves} title="Mean active infections with 5th to 95th percentile bands"
              margin={{ top: 10, right: 18, bottom: 0, left: 0 }}>
              <CartesianGrid vertical={false} stroke={chartTheme.grid} />
              <XAxis type="number" dataKey="day" domain={[0, Math.max(1, data.curves.length - 1)]}
                allowDecimals={false} stroke={axis} tick={{ fontSize: 12 }} height={42}
                label={{ value: 'Simulated day', position: 'insideBottom', fill: axis }} />
              <YAxis domain={[0, percent ? 100 : 'auto']} stroke={axis} tick={{ fontSize: 12 }} width={52}
                tickFormatter={(value) => `${value}${unit}`} />
              <Tooltip isAnimationActive={false} labelFormatter={(day) => `Day ${day}`}
                formatter={(value) => Array.isArray(value) ? value.map((v) => `${format.format(Number(v))}${unit}`).join('–')
                  : `${format.format(Number(value))}${unit}`}
                contentStyle={tooltip} labelStyle={{ color: chartTheme.text }} />
              <Area dataKey="baselineBand" name="Baseline 5th–95th percentile" stroke="none" fill={colors.baseline} fillOpacity={0.18} isAnimationActive={false} />
              <Area dataKey="interventionBand" name="Intervention 5th–95th percentile" stroke="none" fill={colors.intervention} fillOpacity={0.18} isAnimationActive={false} />
              <Line dataKey="baselineMean" name="Baseline mean" stroke={colors.baseline} strokeWidth={3} dot={data.curves.length === 1} isAnimationActive={false} />
              <Line dataKey="interventionMean" name="Intervention mean" stroke={colors.intervention} strokeWidth={2}
                strokeDasharray="6 4" dot={data.curves.length === 1} isAnimationActive={false} />
            </ComposedChart>
          </MeasuredChart>
        </div>
        <figcaption>Shading shows the 5th to 95th percentiles at each day. Completed trials contribute zero after their last recovery.</figcaption>
      </figure>
      {children}
      <details className="experiment-variation">
        <summary>Variation across trials</summary>
      <figure>
        <h4>{cumulativeTitle} · Histogram</h4>
        <div className="experiment-plot">
          <MeasuredChart>
            <BarChart data={data.bins} barGap={-12} barSize={12}
              title="Number of trials by cumulative infection bin" margin={{ top: 8, right: 16, bottom: 4, left: 0 }}>
              <CartesianGrid vertical={false} stroke={chartTheme.grid} />
              <XAxis dataKey="label" stroke={axis} tick={{ fontSize: 12 }} minTickGap={8} />
              <YAxis allowDecimals={false} stroke={axis} tick={{ fontSize: 12 }} width={44}
                label={{ value: 'Trials', angle: -90, position: 'insideLeft', fill: axis }} />
              <Tooltip contentStyle={tooltip} labelStyle={{ color: chartTheme.text }} cursor={{ fill: '#E3EDE680' }} isAnimationActive={false} />
              <Bar dataKey="baseline" name="Baseline" fill={colors.baseline} fillOpacity={0.66} isAnimationActive={false} />
              <Bar dataKey="intervention" name="Intervention" fill={colors.intervention} fillOpacity={0.45}
                stroke={colors.intervention} strokeDasharray="3 2" isAnimationActive={false} />
            </BarChart>
          </MeasuredChart>
        </div>
        <figcaption>Each bar counts trials in a shared bin of {percent ? 'percent ever infected' : 'people ever infected'}.</figcaption>
      </figure>
      <figure>
        <h4>{cumulativeTitle} · Box plots</h4>
        <div className="experiment-boxes">
          {(['baseline', 'intervention'] as const).map((role) => {
            const { min, q1, median, q3, max } = data.boxes[role]
            const label = role === 'baseline' ? 'Baseline' : 'Intervention'
            const position = (value: number) => `${value / boxMax * 100}%`
            return <div className="experiment-box-row" key={role}>
              <span>{label}</span>
              <div className="experiment-box-track" role="img" tabIndex={0} aria-label={`${label}: minimum ${format.format(min)}${unit}, first quartile ${format.format(q1)}${unit}, median ${format.format(median)}${unit}, third quartile ${format.format(q3)}${unit}, maximum ${format.format(max)}${unit}`}
                style={{ color: colors[role] }}>
                <div className="experiment-whisker" style={{ left: position(min), width: position(max - min) }} />
                <div className="experiment-quartiles" style={{ left: position(q1), width: position(q3 - q1) }} />
                <div className="experiment-median" style={{ left: position(median) }} />
              </div>
            </div>
          })}
          <div className="experiment-box-row"><span /><div className="experiment-box-scale">
            <span>0{unit}</span><span>{format.format(boxMax / 2)}{unit}</span><span>{format.format(boxMax)}{unit}</span>
          </div></div>
        </div>
        <figcaption>The box spans the middle half of trials, the center line marks the median, and the whiskers show the minimum and maximum.</figcaption>
      </figure>
      </details>
    </div>
  )
}
