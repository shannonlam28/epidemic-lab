import { DEFAULT_INTERVENTIONS, STEPS_PER_DAY, type Interventions, type SimulationConfig } from '../simulation/engine.ts'
import type { OutbreakTelemetry, PopulationSample } from '../simulation/telemetry.ts'

export const SCENARIO_STORAGE_KEY = 'epidemic-lab.scenarios.v1'
export const MAX_NAME_LENGTH = 60

export type ScenarioSettings = Readonly<Omit<SimulationConfig, 'interventions'>> & {
  readonly interventions: Readonly<Interventions>
}

export type ScenarioRole = 'baseline' | 'intervention'

export interface Scenario {
  readonly id: string
  readonly name: string
  readonly role: ScenarioRole
  readonly settings: ScenarioSettings
  readonly curve: readonly Readonly<{ tick: number; active: number }>[]
  readonly outcomes: Readonly<{ cumulativeInfections: number; peakInfections: number; durationDays: number }>
}

export function captureScenario(id: string, name: string, role: ScenarioRole, settings: SimulationConfig, run: {
  ended: boolean
  history: readonly PopulationSample[]
  metrics: OutbreakTelemetry['metrics']
}): Scenario {
  if (!run.ended || run.history.at(-1)?.counts.infectious !== 0) {
    throw new Error('Finish the outbreak before saving a scenario.')
  }
  const trimmed = name.trim()
  if (!trimmed || trimmed.length > MAX_NAME_LENGTH) throw new Error('Enter a scenario name of up to 60 characters.')
  const { cumulativeInfections, peakInfections, durationDays } = run.metrics
  return {
    id, name: trimmed, role,
    settings: { ...settings, interventions: { ...DEFAULT_INTERVENTIONS, ...settings.interventions } },
    curve: run.history.map(({ tick, counts }) => ({ tick, active: counts.infectious })),
    outcomes: { cumulativeInfections, peakInfections, durationDays },
  }
}

type ScenarioStorage = Pick<Storage, 'getItem' | 'setItem'>

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function bounded(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max
}

function savedScenario(value: unknown): value is Scenario {
  if (!record(value)) return false
  const { id, name, role, settings, curve, outcomes } = value
  if ((role !== 'baseline' && role !== 'intervention') || typeof id !== 'string' || !id || typeof name !== 'string' || !name.trim() || name.length > MAX_NAME_LENGTH ||
    !record(settings) || !record(settings.interventions) || !record(outcomes) || !Array.isArray(curve) || curve.length < 2) {
    return false
  }

  const { population, initialInfectious, seed, transmissionProbability, infectiousDays, interventions } = settings
  if (!bounded(population, 1, Number.MAX_SAFE_INTEGER) || !Number.isSafeInteger(population) ||
    !bounded(initialInfectious, 1, population) || !Number.isSafeInteger(initialInfectious) ||
    !bounded(seed, 0, 0xffffffff) || !Number.isInteger(seed) ||
    !bounded(transmissionProbability, 0, 1) || !bounded(infectiousDays, 1 / STEPS_PER_DAY, Number.MAX_SAFE_INTEGER) ||
    !Object.keys(DEFAULT_INTERVENTIONS).every((key) =>
      bounded(interventions[key], 0, key === 'isolationDelayDays' ? Number.MAX_SAFE_INTEGER : 1))) return false

  let peak = 0
  let lastTick = -1
  for (const [index, point] of curve.entries()) {
    if (!record(point) || !bounded(point.tick, lastTick + 1, Number.MAX_SAFE_INTEGER) || !Number.isSafeInteger(point.tick) ||
      !bounded(point.active, index === curve.length - 1 ? 0 : 1, population) || !Number.isSafeInteger(point.active)) return false
    lastTick = point.tick
    peak = Math.max(peak, point.active)
  }
  return curve[0].tick === 0 && curve[0].active === initialInfectious && curve.at(-1).active === 0 &&
    outcomes.peakInfections === peak && outcomes.durationDays === lastTick / STEPS_PER_DAY &&
    bounded(outcomes.cumulativeInfections, peak, population) && Number.isSafeInteger(outcomes.cumulativeInfections)
}

export function inspectScenarios(storage: Pick<Storage, 'getItem'>) {
  const raw = storage.getItem(SCENARIO_STORAGE_KEY)
  const scenarios: Scenario[] = []
  if (raw === null) return { raw, scenarios, damaged: false }

  let parsed: unknown
  try { parsed = JSON.parse(raw) }
  catch { return { raw, scenarios, damaged: true } }
  if (!Array.isArray(parsed)) return { raw, scenarios, damaged: true }

  const ids = new Set<string>()
  for (const item of parsed) {
    if (!savedScenario(item) || ids.has(item.id)) continue
    ids.add(item.id)
    scenarios.push(item)
  }
  return { raw, scenarios, damaged: scenarios.length !== parsed.length }
}

export function readScenarios(storage: Pick<Storage, 'getItem'>): readonly Scenario[] {
  const library = inspectScenarios(storage)
  if (library.damaged) throw new Error('Saved scenarios could not be read. Review the scenario library to recover them.')
  return library.scenarios
}

export function recoverScenarios(storage: ScenarioStorage & Pick<Storage, 'removeItem'>, expectedRaw: string) {
  const library = inspectScenarios(storage)
  if (library.raw !== expectedRaw || !library.damaged) {
    throw new Error('Saved scenarios changed. Review the updated library and try again.')
  }
  if (library.scenarios.length) storage.setItem(SCENARIO_STORAGE_KEY, JSON.stringify(library.scenarios))
  else storage.removeItem(SCENARIO_STORAGE_KEY)
}

export function storeScenario(storage: ScenarioStorage, scenario: Scenario): readonly Scenario[] {
  const current = readScenarios(storage)
  if (!savedScenario(scenario) || current.some(({ id }) => id === scenario.id)) {
    throw new Error('The completed scenario could not be saved.')
  }
  const updated = [...current, scenario]
  storage.setItem(SCENARIO_STORAGE_KEY, JSON.stringify(updated))
  return updated
}

export function deleteScenario(storage: ScenarioStorage, id: string): readonly Scenario[] {
  const updated = readScenarios(storage).filter((scenario) => scenario.id !== id)
  storage.setItem(SCENARIO_STORAGE_KEY, JSON.stringify(updated))
  return updated
}
