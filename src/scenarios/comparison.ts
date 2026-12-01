import { STEPS_PER_DAY } from '../simulation/engine.ts'
import type { Scenario, ScenarioSettings } from './scenarios.ts'

export type Unit = 'people' | 'points' | 'days'

export function compareOutcomes(baseline: Scenario, intervention: Scenario) {
  const a = baseline.outcomes
  const b = intervention.outcomes
  const samePopulation = baseline.settings.population === intervention.settings.population

  function row(label: string, baseline: number, intervention: number, unit: Unit) {
    const difference = intervention - baseline
    const comparable = baseline !== 0 && (unit !== 'people' || samePopulation)
    return { label, baseline, intervention, difference, unit, relative: comparable ? difference / baseline * 100 : null }
  }

  return [
    row('Cumulative infections', a.cumulativeInfections, b.cumulativeInfections, 'people'),
    row('Peak simultaneous infections', a.peakInfections, b.peakInfections, 'people'),
    row('Population ever infected', a.cumulativeInfections / baseline.settings.population * 100,
      b.cumulativeInfections / intervention.settings.population * 100, 'points'),
    row('Outbreak duration', a.durationDays, b.durationDays, 'days'),
  ]
}

export function overlayCurves(baseline: Scenario, intervention: Scenario, percent: boolean) {
  const a = baseline.curve
  const b = intervention.curve
  const ticks = [...new Set([...a.map(({ tick }) => tick), ...b.map(({ tick }) => tick)])].sort((x, y) => x - y)
  let ai = 0
  let bi = 0

  return ticks.map((tick) => {
    while (ai + 1 < a.length && a[ai + 1].tick <= tick) ai++
    while (bi + 1 < b.length && b[bi + 1].tick <= tick) bi++
    const value = (scenario: Scenario, index: number) => {
      if (tick > scenario.curve.at(-1)!.tick) return null
      const { active } = scenario.curve[index]
      return percent ? active / scenario.settings.population * 100 : active
    }
    return { day: tick / STEPS_PER_DAY, baseline: value(baseline, ai), intervention: value(intervention, bi) }
  })
}

const parameters = [
  ['Population', (s: ScenarioSettings) => s.population, ''],
  ['Initial infectious cases', (s: ScenarioSettings) => s.initialInfectious, ''],
  ['Transmission per encounter', (s: ScenarioSettings) => s.transmissionProbability * 100, '%'],
  ['Infectious period', (s: ScenarioSettings) => s.infectiousDays, ' days'],
  ['Vaccination coverage of initially susceptible', (s: ScenarioSettings) => s.interventions.vaccinationCoverage * 100, '%'],
  ['Vaccine effectiveness', (s: ScenarioSettings) => s.interventions.vaccineEffectiveness * 100, '%'],
  ['Distancing contact reduction', (s: ScenarioSettings) => s.interventions.contactReduction * 100, '%'],
  ['Masking transmission reduction', (s: ScenarioSettings) => s.interventions.maskingReduction * 100, '%'],
  ['Detection and isolation', (s: ScenarioSettings) => s.interventions.detectionProbability * 100, '%'],
  ['Isolation delay', (s: ScenarioSettings) => s.interventions.isolationDelayDays, ' days'],
  ['Random seed', (s: ScenarioSettings) => s.seed, ''],
] as const

export function compareSettings(baseline: ScenarioSettings, intervention?: ScenarioSettings) {
  return parameters.map(([label, get, suffix]) => {
    const first = get(baseline)
    const second = intervention ? get(intervention) : null
    const format = (value: number) => `${Number(value.toFixed(2))}${suffix}`
    return { label, baseline: format(first), intervention: second === null ? null : format(second),
      differs: second !== null && first !== second }
  })
}
