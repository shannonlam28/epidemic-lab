import { trialStatus, type ExperimentResult, type Trial, type TrialPair } from './runner.ts'

function mean(values: readonly number[]) {
  return values.reduce((total, value) => total + value, 0) / values.length
}

function percentile(sorted: readonly number[], fraction: number) {
  const position = fraction * (sorted.length - 1)
  const index = Math.floor(position)
  return sorted[index] + (sorted[Math.ceil(position)] - sorted[index]) * (position - index)
}

export function distribution(values: readonly number[]) {
  const sorted = [...values].sort((a, b) => a - b)
  const average = mean(sorted)
  return {
    mean: average,
    median: percentile(sorted, 0.5),
    sd: values.length > 1 ? Math.sqrt(values.reduce((sum, value) => sum + (value - average) ** 2, 0) / (values.length - 1)) : null,
    min: sorted[0], max: sorted[sorted.length - 1],
    q1: percentile(sorted, 0.25), q3: percentile(sorted, 0.75),
    p05: percentile(sorted, 0.05), p95: percentile(sorted, 0.95),
  }
}

export function summarize(trials: readonly Trial[], population: number) {
  const cumulative = distribution(trials.map((trial) => trial.cumulative))
  const completed = trials.filter((trial) => trialStatus(trial) === 'completed')
  const noStart = trials.filter((trial) => trialStatus(trial) === 'no outbreak started').length
  return {
    cumulative,
    population,
    cumulativePercent: distribution(trials.map((trial) => trial.cumulative / population * 100)),
    meanPeak: mean(trials.map((trial) => trial.peak)),
    meanDuration: completed.length ? mean(completed.map((trial) => trial.observedDays)) : null,
    everInfected: cumulative.mean / population * 100,
    completed: completed.length,
    incomplete: trials.length - completed.length - noStart,
    noStart,
  }
}

export function compareMeans(a: ReturnType<typeof summarize>, b: ReturnType<typeof summarize>, samePopulation: boolean) {
  function metric(label: string, a: number | null, b: number | null, unit: string, comparable: boolean) {
    const difference = a !== null && b !== null ? b - a : null
    const relative = comparable && a !== null && a !== 0 && difference !== null ? difference / a * 100 : null
    return { label, a, b, unit, difference, relative }
  }

  const followUp = a.incomplete + b.incomplete > 0 ? ' through follow-up' : ''
  return [
    samePopulation
      ? metric('Mean cumulative infections' + followUp, a.cumulative.mean, b.cumulative.mean, 'people', true)
      : metric('Mean cumulative infections' + followUp + ' (% of population)', a.cumulativePercent.mean, b.cumulativePercent.mean, '%', true),
    samePopulation
      ? metric('Mean peak simultaneous infections' + followUp, a.meanPeak, b.meanPeak, 'people', true)
      : metric('Mean peak simultaneous infections' + followUp + ' (% of population)', a.meanPeak / a.population * 100, b.meanPeak / b.population * 100, '%', true),
    metric('Mean population ever infected' + followUp, a.everInfected, b.everInfected, '%', true),
    metric('Mean duration among completed outbreaks', a.meanDuration, b.meanDuration, 'days', a.incomplete + b.incomplete === 0),
  ]
}

export function pairDifference(pair: TrialPair, baselinePopulation: number, interventionPopulation: number) {
  return {
    cumulative: pair.intervention.cumulative - pair.baseline.cumulative,
    percentagePoints: pair.intervention.cumulative / interventionPopulation * 100 -
      pair.baseline.cumulative / baselinePopulation * 100,
  }
}

export function summarizePairs(result: ExperimentResult) {
  const values = result.pairs.map((pair) =>
    pairDifference(pair, result.input.baseline.population, result.input.intervention.population))
  return { cumulative: distribution(values.map((pair) => pair.cumulative)),
    percentagePoints: distribution(values.map((pair) => pair.percentagePoints)) }
}

export function histogram(a: readonly number[], b: readonly number[], percent: boolean) {
  const maximum = Math.max(1, ...a, ...b)
  const width = percent ? Math.max(1, Math.ceil(maximum / 12)) : Math.max(1, Math.ceil((maximum + 1) / 12))
  const count = Math.max(1, Math.floor(maximum / width) + 1)
  const bins = Array.from({ length: count }, (_, index) => {
    const start = index * width
    const end = start + width
    const percentageLabel = start === 100 ? '100%' : end > 100 ? `${start}–100%` : `${start}–<${end}%`
    return { label: percent ? percentageLabel : width === 1 ? String(start) : `${start}–${end - 1}`,
      baseline: 0, intervention: 0 }
  })
  for (const value of a) bins[Math.floor(value / width)].baseline++
  for (const value of b) bins[Math.floor(value / width)].intervention++
  return bins
}

export function meanCurves(result: ExperimentResult, percent: boolean) {
  const { pairs, input } = result
  const lastDay = Math.ceil(Math.max(...pairs.flatMap(({ baseline, intervention }) =>
    [baseline.observedDays, intervention.observedDays])))
  return Array.from({ length: lastDay + 1 }, (_, day) => {
    function group(key: 'baseline' | 'intervention') {
      const stats = distribution(pairs.map((pair) => {
        const count = pair[key].daily[day] ?? 0
        return percent ? count / input[key].population * 100 : count
      }))
      return { mean: stats.mean, band: [stats.p05, stats.p95] }
    }
    const baseline = group('baseline')
    const intervention = group('intervention')
    return { day, baselineMean: baseline.mean, baselineBand: baseline.band,
      interventionMean: intervention.mean, interventionBand: intervention.band }
  })
}
