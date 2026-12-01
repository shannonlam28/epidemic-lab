import { Simulation, STEPS_PER_DAY } from '../simulation/engine.ts'
import type { ScenarioSettings } from '../scenarios/scenarios.ts'

export const TRIAL_OPTIONS = [10, 50, 100, 250, 500] as const
export const MAX_DAYS = 90
export const FOLLOW_UP_OPTIONS = [30, 60, 90, 180] as const

export type ExperimentSettings = Omit<ScenarioSettings, 'seed'>
export interface ExperimentInput {
  baseline: ExperimentSettings
  intervention: ExperimentSettings
  masterSeed: number
  trials: number
  maxDays?: number
}
export interface Trial {
  completed: boolean
  observedDays: number
  cumulative: number
  peak: number
  daily: number[]
}
export interface TrialPair {
  seed: number
  baseline: Trial
  intervention: Trial
}
export interface ExperimentResult {
  input: ExperimentInput
  maxDays: number
  pairs: TrialPair[]
}

export function trialStatus(trial: Trial): 'no outbreak started' | 'completed' | 'incomplete' {
  if (trial.observedDays === 0 && trial.cumulative === 0) return 'no outbreak started'
  return trial.completed ? 'completed' : 'incomplete'
}

export function trialSeeds(masterSeed: number, count: number): number[] {
  return Array.from({ length: count }, (_, index) => {
    // Mix successive 32-bit values with invertible xor shifts and odd multipliers.
    let value = (masterSeed + Math.imul(index + 1, 0x9e3779b9)) >>> 0
    value = Math.imul(value ^ (value >>> 16), 0x21f0aaad)
    value = Math.imul(value ^ (value >>> 15), 0x735a2d97)
    return (value ^ (value >>> 15)) >>> 0
  })
}

export function runTrial(settings: ExperimentSettings, seed: number, maxDays = MAX_DAYS): Trial {
  const engine = new Simulation({ ...settings, seed })
  let counts = engine.populationCounts()
  let tick = 0
  let peak = counts.infectious
  const daily = [counts.infectious]
  while (tick < maxDays * STEPS_PER_DAY && counts.infectious > 0) {
    engine.step()
    tick++
    counts = engine.populationCounts()
    peak = Math.max(peak, counts.infectious)
    if (tick % STEPS_PER_DAY === 0) daily.push(counts.infectious)
  }

  return {
    completed: counts.infectious === 0,
    observedDays: tick / STEPS_PER_DAY,
    cumulative: settings.population - counts.susceptible,
    peak,
    daily,
  }
}

export function runExperiment(input: ExperimentInput, onProgress: (completed: number) => void): ExperimentResult {
  const maxDays = input.maxDays ?? MAX_DAYS
  if (!FOLLOW_UP_OPTIONS.some((value) => value === maxDays) || !TRIAL_OPTIONS.some((value) => value === input.trials) ||
    !Number.isInteger(input.masterSeed) || input.masterSeed < 0 || input.masterSeed > 0xffffffff) {
    throw new RangeError('Invalid trial count, master seed, or follow-up.')
  }

  const pairs = trialSeeds(input.masterSeed, input.trials).map((seed, index) => {
    const baseline = runTrial(input.baseline, seed, maxDays)
    const intervention = runTrial(input.intervention, seed, maxDays)
    onProgress(index + 1)
    return { seed, baseline, intervention }
  })
  return { input, pairs, maxDays }
}
