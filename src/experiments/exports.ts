import { trialStatus, type ExperimentResult } from './runner.ts'
import { compareMeans, pairDifference, summarize, summarizePairs } from './statistics.ts'

type Cell = number | string | null

function csv(rows: Cell[][]) {
  return rows.map((row) => row.map((value) => {
    if (value === null) return ''
    const text = String(value)
    return /[",\r\n]/.test(text) ? '"' + text.replaceAll('"', '""') + '"' : text
  }).join(',')).join('\r\n') + '\r\n'
}

export function experimentCsv(result: ExperimentResult, kind: 'trials' | 'summary') {
  const { input, maxDays, pairs } = result
  const roles = ['baseline', 'intervention'] as const
  if (kind === 'trials') {
    return csv([
      ['scenario', 'trial', 'trial_seed', 'master_seed', 'maximum_days', 'population', 'initial_infectious',
        'transmission_probability', 'infectious_days', 'vaccination_coverage', 'vaccine_effectiveness',
        'contact_reduction', 'masking_reduction', 'detection_probability', 'isolation_delay_days',
        'status', 'observed_days', 'outbreak_duration_days', 'cumulative_infections', 'peak_infections', 'ever_infected_percent', 'paired_cumulative_difference', 'paired_ever_infected_difference_pp'],
      ...pairs.flatMap(({ seed, ...pair }, index) => roles.map((role) => {
        const config = input[role]
        const i = config.interventions
        const trial = pair[role]
        const status = trialStatus(trial)
        const paired = role === 'intervention' ? pairDifference({ seed, ...pair }, input.baseline.population, input.intervention.population) : null
        return [role, index + 1, seed, input.masterSeed, maxDays, config.population, config.initialInfectious,
          config.transmissionProbability, config.infectiousDays, i.vaccinationCoverage, i.vaccineEffectiveness,
          i.contactReduction, i.maskingReduction, i.detectionProbability, i.isolationDelayDays,
          status, trial.observedDays, status === 'completed' ? trial.observedDays : null,
          trial.cumulative, trial.peak, trial.cumulative / config.population * 100, paired?.cumulative ?? null, paired?.percentagePoints ?? null]
      })),
    ])
  }

  const [a, b] = roles.map((role) => summarize(pairs.map((pair) => pair[role]), input[role].population))
  const samePopulation = input.baseline.population === input.intervention.population
  const c = samePopulation ? a.cumulative : a.cumulativePercent
  const d = samePopulation ? b.cumulative : b.cumulativePercent
  const paired = summarizePairs(result)
  return csv([
    ['metric', 'baseline', 'intervention', 'difference', 'relative_change_percent', 'outcome_unit', 'difference_unit'],
    ...compareMeans(a, b, samePopulation)
      .map(({ label, a, b, difference, relative, unit }) => [label, a, b, difference, relative, unit, unit === '%' ? 'percentage points' : unit]),
    ...([
      ['Median cumulative infections', 'median'], ['Sample standard deviation', 'sd'],
      ['Minimum cumulative infections', 'min'], ['Maximum cumulative infections', 'max'],
      ['5th percentile', 'p05'], ['95th percentile', 'p95'],
    ] as const).map(([label, key]) => [label, c[key], d[key], null, null, samePopulation ? 'people' : '%']),
    ['Mean paired cumulative infections difference', null, null, paired.cumulative.mean, null, null, 'people'],
    ['Median paired cumulative infections difference', null, null, paired.cumulative.median, null, null, 'people'],
    ['Mean paired ever infected difference', null, null, paired.percentagePoints.mean, null, null, 'percentage points'],
    ['Median paired ever infected difference', null, null, paired.percentagePoints.median, null, null, 'percentage points'],
    ['Completed trials', a.completed, b.completed, null, null, 'trials'],
    ['No outbreak started', a.noStart, b.noStart, null, null, 'trials'],
    ['Incomplete trials', a.incomplete, b.incomplete, null, null, 'trials'],
    ['Master seed', input.masterSeed, input.masterSeed, null, null, ''],
    ['Maximum follow-up', maxDays, maxDays, null, null, 'days'],
  ].map((row) => row.length === 6 ? [...row, null] : row))
}
