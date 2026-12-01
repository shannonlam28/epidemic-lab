import { useMemo, useState } from 'react'
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { overlayCurves } from './comparison'
import type { Scenario } from './scenarios'

const format = new Intl.NumberFormat('en', { maximumFractionDigits: 2 })

export default function ComparisonChart({ baseline, intervention }: { baseline: Scenario; intervention: Scenario }) {
  const [units, setUnits] = useState<'percent' | 'count' | null>(null)
  const unequal = baseline.settings.population !== intervention.settings.population
  const percent = units === null ? unequal : units === 'percent'
  const data = useMemo(() => overlayCurves(baseline, intervention, percent), [baseline, intervention, percent])
  const peak = Math.max(baseline.outcomes.peakInfections, intervention.outcomes.peakInfections)
  const maximumDay = Math.max(baseline.outcomes.durationDays, intervention.outcomes.durationDays)

  return (
    <div className="compare-chart">
      <div className="compare-chart-heading">
        <h3>Active infections over time</h3>
        <div className="chart-units" role="group" aria-label="Comparison graph units">
          <button type="button" aria-pressed={!percent} onClick={() => setUnits('count')}>Count</button>
          <button type="button" aria-pressed={percent} onClick={() => setUnits('percent')}>Percent</button>
        </div>
      </div>
      <ul className="compare-legend" aria-label="Comparison graph series">
        <li><span className="compare-swatch baseline" />Baseline · {baseline.name}</li>
        <li><span className="compare-swatch intervention" />Intervention · {intervention.name}</li>
      </ul>
      <div className="compare-plot">
        <ResponsiveContainer width="100%" height="100%" minWidth={0}>
          <LineChart data={data} title={percent ? 'Percent infectious by simulated day' : 'People infectious by simulated day'}
            margin={{ top: 12, right: 20, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke="#25354c" strokeDasharray="3 4" />
            <XAxis dataKey="day" type="number" domain={[0, Math.max(1, Math.ceil(maximumDay))]} allowDecimals={false}
              stroke="#a4b2c8" tick={{ fontSize: 12 }} height={42}
              label={{ value: 'Simulated day', position: 'insideBottom', fill: '#a4b2c8', fontSize: 12 }} />
            <YAxis domain={[0, percent ? 100 : Math.max(1, peak)]} allowDecimals={percent} width={52}
              stroke="#a4b2c8" tick={{ fontSize: 12 }}
              tickFormatter={(value) => `${format.format(Number(value))}${percent ? '%' : ''}`} />
            <Tooltip isAnimationActive={false}
              labelFormatter={(day) => `Day ${format.format(Number(day))}`}
              formatter={(value) => `${format.format(Number(value))}${percent ? '%' : ' people'}`}
              contentStyle={{ background: '#101b2c', border: '1px solid #3d566e', borderRadius: 8 }}
              labelStyle={{ color: '#eaf1fa' }} />
            <Line dataKey="baseline" name="Baseline" stroke="#c4a1ff" strokeWidth={3}
              type="stepAfter" dot={false} isAnimationActive={false} />
            <Line dataKey="intervention" name="Intervention" stroke="#82e2ce" strokeWidth={2}
              strokeDasharray="6 4" type="stepAfter" dot={false} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
      {unequal && <p>Populations differ. Percent shows the share infectious within each scenario.</p>}
    </div>
  )
}
