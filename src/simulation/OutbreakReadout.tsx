import { chartTheme } from '../chartTheme'
import { MeasuredChart } from '../MeasuredChart'
import { useMemo, useState } from 'react'
import { CartesianGrid, Line, LineChart, Tooltip, XAxis, YAxis } from 'recharts'
import { InfoTip } from '../InfoTip'
import type { Snapshot } from './engine'
import type { OutbreakTelemetry, PopulationSample } from './telemetry'

const series = [
  { key: 'susceptible', label: 'Susceptible', color: chartTheme.susceptible },
  { key: 'infectious', label: 'Infectious', color: chartTheme.infectious },
  { key: 'recovered', label: 'Recovered', color: chartTheme.recovered },
] as const

const vaccinationSeries = { key: 'vaccinated', label: 'Vaccinated (any SIR state)', color: chartTheme.vaccination } as const

function Metric({ label, value, explanation }: {
  label: string
  value: string | number
  explanation: string
}) {
  return (
    <div className="metric">
      <dt><span>{label}</span><InfoTip label={label} explanation={explanation} /></dt>
      <dd>{value}</dd>
    </div>
  )
}

export default function OutbreakReadout({ history, population, metrics, interventions }: {
  history: readonly PopulationSample[]
  population: number
  metrics: OutbreakTelemetry['metrics']
  interventions: Snapshot['interventionCounts']
}) {
  const [percent, setPercent] = useState(false)
  const { vaccinated, breakthroughs, isolated } = interventions
  const visibleSeries = vaccinated > 0 ? [...series, vaccinationSeries] : series
  const data = useMemo(() => {
    const value = (count: number) => percent ? count / population * 100 : count
    return history.map(({ day, counts }) => ({
      day,
      susceptible: value(counts.susceptible),
      infectious: value(counts.infectious),
      recovered: value(counts.recovered),
      vaccinated: value(vaccinated),
    }))
  }, [history, percent, population, vaccinated])
  const formatValue = (value: number) => percent ? `${value.toFixed(1)}%` : String(value)

  return (
    <section className="panel outbreak-readout" aria-labelledby="curve-title">
      <div className="panel-heading">
        <h2 id="curve-title">Population over time</h2>
        <div className="chart-units" role="group" aria-label="Graph units">
          <button type="button" aria-pressed={!percent} onClick={() => setPercent(false)}>Count</button>
          <button type="button" aria-pressed={percent} onClick={() => setPercent(true)}>Percent</button>
        </div>
      </div>
      <ul className="chart-legend flex flex-wrap gap-x-5 gap-y-2" aria-label="Graph series">
        {visibleSeries.map(({ key, label }) => <li key={key}><span className={`dot ${key}`} />{label}</li>)}
      </ul>
      <div className="curve-plot">
        <MeasuredChart>
          <LineChart data={data} title={percent ? 'Population percentages by simulated day' : 'Population counts by simulated day'}
            margin={{ top: 9, right: 20, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke={chartTheme.grid} />
            <XAxis dataKey="day" type="number" domain={[0, (last: number) => Math.max(1, Math.ceil(last))]}
              allowDecimals={false} stroke={chartTheme.axis} tick={{ fontSize: 12 }}
              label={{ value: 'Simulated day', position: 'insideBottom', fill: chartTheme.axis, fontSize: 12 }}
              height={43} />
            <YAxis domain={[0, percent ? 100 : population]} allowDecimals={false} width={47}
              tickFormatter={(value) => percent ? `${value}%` : String(value)}
              stroke={chartTheme.axis} tick={{ fontSize: 12 }} />
            <Tooltip isAnimationActive={false} cursor={{ stroke: chartTheme.axis, strokeDasharray: '3 4' }}
              labelFormatter={(day) => `Day ${Number(day).toFixed(2)}`}
              formatter={(value) => formatValue(Number(value))}
              contentStyle={chartTheme.tooltip}
              labelStyle={{ color: chartTheme.text }} />
            {visibleSeries.map(({ key, label, color }) =>
              <Line key={key} dataKey={key} name={label} stroke={color} strokeWidth={2}
                type="stepAfter" strokeDasharray={key === 'vaccinated' ? '7 3 2 3' : key === 'recovered' ? '5 3' : undefined} dot={data.length === 1} isAnimationActive={false} />)}
          </LineChart>
        </MeasuredChart>
      </div>
      <dl className="outbreak-metrics">
        <Metric label="Active infections" value={metrics.activeInfections}
          explanation="People infectious right now. This is current infectious prevalence as a count." />
        <Metric label="Cumulative infections" value={metrics.cumulativeInfections}
          explanation="People infected at any point in the run, including the initial cases and those who have recovered." />
        <Metric label="Peak simultaneous infections" value={metrics.peakInfections}
          explanation="The highest number infectious at the same time. It shows the largest concurrent burden so far." />
        <Metric label="Population ever infected" value={`${metrics.everInfectedPercent.toFixed(1)}%`}
          explanation="Cumulative infections as a percentage of the original population. At the end, this shows how much of the community was affected." />
        <Metric label="New infections per day" value={`${metrics.dailyInfections} · Day ${metrics.incidenceDay}`}
          explanation="New infections recorded so far in the displayed simulated day. Initial cases are excluded. The count starts over on the first step of each day." />
        <Metric label="Outbreak duration" value={`${metrics.durationDays.toFixed(1)} days`}
          explanation="Time since the initial cases were introduced. At the end, it is the time from introduction to the last recovery." />
        <Metric label="Vaccinated" value={vaccinated}
          explanation="People vaccinated at the start, across all SIR states. They are already included in the population totals." />
        <Metric label="Breakthrough infections" value={breakthroughs}
          explanation="Vaccinated people who became infected during the run. They are part of cumulative infections." />
        <Metric label="Currently isolated" value={isolated}
          explanation="Infectious people past their isolation delay. They are included in active infections until recovery." />
      </dl>
    </section>
  )
}
