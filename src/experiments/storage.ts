import { DEFAULT_INTERVENTIONS, STEPS_PER_DAY } from '../simulation/engine.ts'
import { FOLLOW_UP_OPTIONS, MAX_DAYS, TRIAL_OPTIONS, type ExperimentResult, type ExperimentSettings } from './runner.ts'

export const EXPERIMENT_STORAGE_KEY = 'epidemic-lab.experiments.v1'

export interface SavedExperiment {
  id: string
  name: string
  result: ExperimentResult
}

type ExperimentStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

interface ExperimentLibrary {
  raw: string | null
  entries: SavedExperiment[]
  damaged: boolean
}

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function bounded(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max
}

function integer(value: unknown, min: number, max: number): value is number {
  return bounded(value, min, max) && Number.isSafeInteger(value)
}

function validSettings(value: unknown): value is ExperimentSettings {
  if (!record(value) || !record(value.interventions)) return false
  const { population, initialInfectious, transmissionProbability, infectiousDays, interventions } = value
  return integer(population, 1, Number.MAX_SAFE_INTEGER) && integer(initialInfectious, 0, population) &&
    bounded(transmissionProbability, 0, 1) && bounded(infectiousDays, 1 / STEPS_PER_DAY, Number.MAX_SAFE_INTEGER) &&
    Object.keys(DEFAULT_INTERVENTIONS).every((key) =>
      bounded(interventions[key], 0, key === 'isolationDelayDays' ? Number.MAX_SAFE_INTEGER : 1))
}

function validTrial(value: unknown, settings: ExperimentSettings, maxDays: number): boolean {
  if (!record(value)) return false
  const { completed, observedDays, cumulative, peak, daily } = value
  if (typeof completed !== 'boolean' || !bounded(observedDays, 0, maxDays) ||
    !integer(cumulative, settings.initialInfectious, settings.population) ||
    !integer(peak, settings.initialInfectious, cumulative) || !Array.isArray(daily)) return false

  const tick = Math.round(observedDays * STEPS_PER_DAY)
  if (observedDays !== tick / STEPS_PER_DAY || daily.length !== Math.floor(tick / STEPS_PER_DAY) + 1 ||
    daily[0] !== settings.initialInfectious) return false
  if (settings.initialInfectious === 0) return completed && tick === 0 && cumulative === 0
  if (tick === 0 || (!completed && observedDays !== maxDays)) return false
  return daily.every((count, day) => completed && day * STEPS_PER_DAY === tick
    ? count === 0
    : integer(count, 1, peak))
}

function validExperiment(value: unknown): value is SavedExperiment {
  if (!record(value) || typeof value.id !== 'string' || !value.id || typeof value.name !== 'string' ||
    !value.name.trim() || !record(value.result)) return false
  const { input, maxDays, pairs } = value.result
  if (!record(input) || !validSettings(input.baseline) || !validSettings(input.intervention) ||
    !integer(input.masterSeed, 0, 0xffffffff) || !TRIAL_OPTIONS.some((count) => count === input.trials) ||
    !integer(maxDays, 1, 180) || !FOLLOW_UP_OPTIONS.some((days) => days === maxDays) ||
    (input.maxDays === undefined ? maxDays !== MAX_DAYS : input.maxDays !== maxDays) ||
    !Array.isArray(pairs) || pairs.length !== input.trials) return false

  // The results view derives every statistic from these bounded trial values.
  const { baseline, intervention } = input
  const seeds = new Set<number>()
  for (const pair of pairs) {
    if (!record(pair) || !integer(pair.seed, 0, 0xffffffff) || seeds.has(pair.seed) ||
      !validTrial(pair.baseline, baseline, maxDays) || !validTrial(pair.intervention, intervention, maxDays)) return false
    seeds.add(pair.seed)
  }
  return true
}

export function inspectExperiments(storage: Pick<Storage, 'getItem'>): ExperimentLibrary {
  const raw = storage.getItem(EXPERIMENT_STORAGE_KEY)
  const entries: SavedExperiment[] = []
  if (raw === null) return { raw, entries, damaged: false }

  let parsed: unknown
  try { parsed = JSON.parse(raw) }
  catch { return { raw, entries, damaged: true } }
  if (!Array.isArray(parsed)) return { raw, entries, damaged: true }

  const ids = new Set<string>()
  for (const value of parsed) {
    if (!validExperiment(value) || ids.has(value.id)) continue
    ids.add(value.id)
    entries.push(value)
  }
  return { raw, entries, damaged: entries.length !== parsed.length }
}

export function readExperiments(storage: Pick<Storage, 'getItem'>): SavedExperiment[] {
  const library = inspectExperiments(storage)
  if (library.damaged) throw new Error('Saved experiments could not be read.')
  return library.entries
}

export function saveExperiment(storage: Pick<Storage, 'getItem' | 'setItem'>, entry: SavedExperiment) {
  const current = readExperiments(storage)
  if (!validExperiment(entry) || current.some(({ id }) => id === entry.id)) {
    throw new Error('The experiment result could not be saved.')
  }
  const updated = [...current, entry]
  storage.setItem(EXPERIMENT_STORAGE_KEY, JSON.stringify(updated))
  return updated
}

export function manageExperiments(storage: ExperimentStorage, expectedRaw: string | null,
  action: { type: 'delete'; id: string } | { type: 'clear' } | { type: 'recover' }): SavedExperiment[] {
  const current = inspectExperiments(storage)
  if (current.raw !== expectedRaw) throw new Error('Saved experiments changed. Review the updated list and try again.')
  if (current.damaged !== (action.type === 'recover')) {
    throw new Error('Review the saved experiment library before making changes.')
  }
  const updated = action.type === 'clear' ? [] : current.entries.filter(({ id }) => action.type !== 'delete' || id !== action.id)
  if (updated.length) storage.setItem(EXPERIMENT_STORAGE_KEY, JSON.stringify(updated))
  else storage.removeItem(EXPERIMENT_STORAGE_KEY)
  return updated
}
