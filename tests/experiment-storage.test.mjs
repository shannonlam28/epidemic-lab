import assert from 'node:assert/strict'
import { test } from 'node:test'
import { DEFAULT_INTERVENTIONS } from '../src/simulation/engine.ts'
import { runExperiment } from '../src/experiments/runner.ts'
import {
  EXPERIMENT_STORAGE_KEY, inspectExperiments, manageExperiments, readExperiments, saveExperiment,
} from '../src/experiments/storage.ts'
import { meanCurves, summarize, summarizePairs } from '../src/experiments/statistics.ts'

const settings = {
  population: 40, initialInfectious: 2, transmissionProbability: 0, infectiousDays: 3,
  interventions: { ...DEFAULT_INTERVENTIONS },
}
const input = { baseline: settings, intervention: settings, masterSeed: 42, trials: 10 }
const legacy = { id: 'first', name: 'Original v1 save', result: runExperiment(input, () => {}) }
const second = { ...legacy, id: 'second', name: 'Second save' }

function memoryStorage(initial = null) {
  let raw = initial
  return {
    getItem(key) { assert.equal(key, EXPERIMENT_STORAGE_KEY); return raw },
    setItem(key, value) { assert.equal(key, EXPERIMENT_STORAGE_KEY); raw = value },
    removeItem(key) { assert.equal(key, EXPERIMENT_STORAGE_KEY); raw = null },
  }
}

test('v1 saves without an input follow-up field reopen unchanged, and deletion preserves other records', () => {
  const storage = memoryStorage(JSON.stringify([legacy, second]))
  assert.equal(legacy.result.input.maxDays, undefined)
  assert.deepEqual(readExperiments(storage), [legacy, second])
  const { raw } = inspectExperiments(storage)
  assert.deepEqual(manageExperiments(storage, raw, { type: 'delete', id: legacy.id }), [second])
  assert.deepEqual(readExperiments(storage), [second])
  assert.throws(() => manageExperiments(storage, raw, { type: 'clear' }), /changed/)
  assert.deepEqual(manageExperiments(storage, inspectExperiments(storage).raw, { type: 'clear' }), [])
  assert.equal(storage.getItem(EXPERIMENT_STORAGE_KEY), null)
})

test('mixed corruption blocks saves and clear-all until explicit recovery preserves the readable entries', () => {
  const original = JSON.stringify([legacy, { ...second, result: null }, { ...second, id: 'third' }])
  const storage = memoryStorage(original)
  const inspected = inspectExperiments(storage)
  assert.deepEqual(inspected.entries, [legacy, { ...second, id: 'third' }])
  assert.equal(inspected.damaged, true)
  assert.equal(inspected.raw, original)
  assert.throws(() => saveExperiment(storage, second), /could not be read/)
  assert.throws(() => manageExperiments(storage, inspected.raw, { type: 'clear' }), /Review/)
  assert.equal(storage.getItem(EXPERIMENT_STORAGE_KEY), original)
  manageExperiments(storage, inspected.raw, { type: 'recover' })
  assert.deepEqual(readExperiments(storage), inspected.entries)
  assert.equal(saveExperiment(storage, second).length, 3)
})

test('invalid JSON, empty strings and non-list data survive until explicit recovery', () => {
  for (const raw of ['[broken', '', '{}', 'null']) {
    const storage = memoryStorage(raw)
    assert.deepEqual(inspectExperiments(storage), { raw, entries: [], damaged: true })
    assert.throws(() => saveExperiment(storage, legacy))
    assert.equal(storage.getItem(EXPERIMENT_STORAGE_KEY), raw)
    manageExperiments(storage, raw, { type: 'recover' })
    assert.deepEqual(inspectExperiments(storage), { raw: null, entries: [], damaged: false })
  }
})

test('malformed trial results, seeds, configurations and series are excluded from the library', () => {
  const mutations = {
    'wrong pair count': (result) => result.pairs.pop(),
    'null pair': (result) => { result.pairs[0] = null },
    'invalid follow-up': (result) => { result.maxDays = 31 },
    'mismatched follow-up': (result) => { result.input.maxDays = 180 },
    'invalid master seed': (result) => { result.input.masterSeed = -1 },
    'duplicate pair seed': (result) => { result.pairs[0].seed = result.pairs[1].seed },
    'zero population': (result) => { result.input.baseline.population = 0 },
    'invalid initial count': (result) => { result.input.intervention.initialInfectious = 41 },
    'invalid infectious period': (result) => { result.input.baseline.infectiousDays = 0 },
    'invalid intervention': (result) => { result.input.baseline.interventions.maskingReduction = 2 },
    'out-of-range cumulative outcome': (result) => { result.pairs[0].baseline.cumulative = 41 },
    'impossible peak': (result) => { result.pairs[0].baseline.peak = 3 },
    'invalid duration': (result) => { result.pairs[0].baseline.observedDays = 3.01 },
    'invalid completed flag': (result) => { result.pairs[0].baseline.completed = 'true' },
    'incomplete before cap': (result) => { result.pairs[0].baseline.completed = false },
    'truncated series': (result) => result.pairs[0].baseline.daily.pop(),
    'nonnumeric daily count': (result) => { result.pairs[0].baseline.daily[1] = '2' },
    'out-of-range daily count': (result) => { result.pairs[0].baseline.daily[1] = 3 },
    'nonzero completed boundary': (result) => { result.pairs[0].baseline.daily[3] = 1 },
  }
  for (const [label, mutate] of Object.entries(mutations)) {
    const item = structuredClone(legacy)
    mutate(item.result)
    const storage = memoryStorage(JSON.stringify([item]))
    assert.equal(inspectExperiments(storage).damaged, true, label)
    assert.deepEqual(inspectExperiments(storage).entries, [], label)
    assert.throws(() => saveExperiment(memoryStorage(), item), /could not be saved/, label)
  }
})

test('quota failure leaves original data intact, and deletion frees room to retry', () => {
  const original = JSON.stringify([legacy, second])
  const storage = memoryStorage(original)
  const setItem = storage.setItem
  storage.setItem = (key, value) => {
    if (value.length > original.length) throw new DOMException('Full', 'QuotaExceededError')
    setItem(key, value)
  }
  const third = { ...second, id: 'third' }
  assert.throws(() => saveExperiment(storage, third), { name: 'QuotaExceededError' })
  assert.equal(storage.getItem(EXPERIMENT_STORAGE_KEY), original)
  manageExperiments(storage, original, { type: 'delete', id: legacy.id })
  assert.deepEqual(saveExperiment(storage, third), [second, third])
})

test('failed recovery preserves the raw payload for retry or download', () => {
  const original = JSON.stringify([legacy, null])
  const storage = memoryStorage(original)
  storage.setItem = () => { throw new DOMException('Full', 'QuotaExceededError') }
  assert.throws(() => manageExperiments(storage, original, { type: 'recover' }), { name: 'QuotaExceededError' })
  assert.equal(inspectExperiments(storage).raw, original)
})

test('maximum trial count and follow-up options save and reopen with finite derived statistics', () => {
  const noStart = { ...settings, initialInfectious: 0 }
  const incomplete = { ...settings, infectiousDays: 181 }
  const result = runExperiment({ ...input, trials: 500, maxDays: 180, baseline: noStart, intervention: incomplete }, () => {})
  const storage = memoryStorage()
  saveExperiment(storage, { ...legacy, result })
  const [reopened] = readExperiments(storage)
  assert.deepEqual(reopened.result, result)
  assert.equal(summarize(result.pairs.map(({ intervention }) => intervention), settings.population).incomplete, 500)
  assert.equal(summarizePairs(result).percentagePoints.mean, 5)
  assert.equal(meanCurves(result, false).at(-1).interventionMean, 2)
})
