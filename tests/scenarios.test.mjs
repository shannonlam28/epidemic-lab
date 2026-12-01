import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Simulation, STEPS_PER_DAY } from '../src/simulation/engine.ts'
import { OutbreakTelemetry } from '../src/simulation/telemetry.ts'
import { compareOutcomes, compareSettings, overlayCurves } from '../src/scenarios/comparison.ts'
import { captureScenario, deleteScenario, readScenarios, SCENARIO_STORAGE_KEY, storeScenario } from '../src/scenarios/scenarios.ts'

const setup = { population: 180, initialInfectious: 6, transmissionProbability: 0.4, infectiousDays: 6, seed: 42 }

function completed(config, id = 'a', role = 'baseline') {
  const engine = new Simulation(config)
  const telemetry = new OutbreakTelemetry(engine.snapshot())
  for (let tick = 0; tick < STEPS_PER_DAY * 60 && !telemetry.ended; tick++) {
    engine.step()
    telemetry.record(engine.snapshot())
  }
  return captureScenario(id, '  Classroom run  ', role, config, telemetry)
}

function memoryStorage() {
  const store = new Map()
  return {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => store.set(key, value),
  }
}

test('completed snapshots persist, retain their roles, and can be deleted by ID', () => {
  const storage = memoryStorage()
  const config = { ...setup, interventions: { maskingReduction: 0.5 } }
  const baseline = completed(config)
  const intervention = completed(setup, 'b', 'intervention')
  assert.deepEqual(readScenarios(storage), [])
  assert.deepEqual(storeScenario(storage, baseline), [baseline])
  assert.deepEqual(storeScenario(storage, intervention), [baseline, intervention])
  assert.equal(baseline.name, 'Classroom run')

  config.seed = 9
  config.interventions.maskingReduction = 1
  const saved = readScenarios(storage)
  assert.deepEqual(saved, [baseline, intervention])
  assert.equal(saved[0].settings.seed, 42)
  assert.equal(saved[0].settings.interventions.maskingReduction, 0.5)
  assert.deepEqual(completed(saved[0].settings), saved[0], 'reloading full settings reproduces the snapshot')
  assert.throws(() => storeScenario(storage, baseline), /could not be saved/)
  assert.deepEqual(deleteScenario(storage, baseline.id), [intervention])
  assert.deepEqual(readScenarios(storage), [intervention])
})

test('incomplete runs and corrupt stored data are rejected', () => {
  const engine = new Simulation(setup)
  const telemetry = new OutbreakTelemetry(engine.snapshot())
  assert.throws(() => captureScenario('a', 'In progress', 'baseline', setup, telemetry), /Finish the outbreak/)
  assert.throws(() => captureScenario('a', 'False completion', 'baseline', setup, {
    ended: true, history: telemetry.history, metrics: telemetry.metrics,
  }), /Finish the outbreak/)

  const storage = memoryStorage()
  const saved = completed(setup)
  storage.setItem(SCENARIO_STORAGE_KEY, JSON.stringify([{ ...saved, curve: saved.curve.slice(0, -1) }]))
  assert.throws(() => readScenarios(storage), /could not be read/)
  storage.setItem(SCENARIO_STORAGE_KEY, 'invalid JSON')
  assert.throws(() => readScenarios(storage))
})

test('outcomes use signed differences, percentage points, and baseline-relative change', () => {
  const baseline = completed({ ...setup, initialInfectious: 10, transmissionProbability: 0 })
  const intervention = completed({ ...setup, initialInfectious: 5, transmissionProbability: 0, infectiousDays: 3 }, 'b')
  const [cumulative, peak, rate, duration] = compareOutcomes(baseline, intervention)
  assert.deepEqual([cumulative.difference, cumulative.relative], [-5, -50])
  assert.deepEqual([peak.difference, peak.relative], [-5, -50])
  assert.equal(rate.difference, (5 / 180 - 10 / 180) * 100)
  assert.equal(rate.relative, -50)
  assert.deepEqual([duration.difference, duration.relative], [-3, -50])
})

test('different populations suppress raw-count relative change and zero baselines never divide by zero', () => {
  const baseline = completed({ ...setup, population: 100, initialInfectious: 10, transmissionProbability: 0 })
  const intervention = completed({ ...setup, population: 200, initialInfectious: 20, transmissionProbability: 0 }, 'b')
  const [cumulative, peak, rate] = compareOutcomes(baseline, intervention)
  assert.deepEqual([cumulative.difference, cumulative.relative, peak.relative], [10, null, null])
  assert.deepEqual([rate.difference, rate.relative], [0, 0])

  const zero = { ...baseline, outcomes: { cumulativeInfections: 0, peakInfections: 0, durationDays: 0 } }
  assert.ok(compareOutcomes(zero, intervention).every(({ relative }) => relative === null))
})

test('the shared curve preserves exact timed steps and ends each line at its final observation', () => {
  const baseline = completed({ ...setup, population: 100, initialInfectious: 10, transmissionProbability: 0, infectiousDays: 2 })
  const intervention = completed({ ...setup, population: 200, initialInfectious: 10, transmissionProbability: 0, infectiousDays: 1 }, 'b')
  assert.deepEqual(overlayCurves(baseline, intervention, true), [
    { day: 0, baseline: 10, intervention: 5 },
    { day: 1, baseline: 10, intervention: 0 },
    { day: 2, baseline: 0, intervention: null },
  ])
  assert.deepEqual(overlayCurves(baseline, intervention, false)[0], { day: 0, baseline: 10, intervention: 10 })
})

test('parameter diff flags only fields actually changed, including the seed when changed', () => {
  const baseline = completed(setup)
  const intervention = completed({ ...setup, interventions: { contactReduction: 0.3 } }, 'b')
  const differences = compareSettings(baseline.settings, intervention.settings).filter(({ differs }) => differs)
  assert.deepEqual(differences, [{ label: 'Distancing contact reduction', baseline: '0%', intervention: '30%', differs: true }])
  assert.deepEqual(compareSettings(baseline.settings, { ...baseline.settings, seed: 17 }).filter(({ differs }) => differs),
    [{ label: 'Random seed', baseline: '42', intervention: '17', differs: true }])
})
