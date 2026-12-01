import assert from 'node:assert/strict'
import { test } from 'node:test'
import { DEFAULT_INTERVENTIONS, Simulation, STEPS_PER_DAY } from '../src/simulation/engine.ts'
import { runExperiment, runTrial, trialSeeds, trialStatus } from '../src/experiments/runner.ts'
import { compareMeans, distribution, histogram, meanCurves, summarize, summarizePairs } from '../src/experiments/statistics.ts'
import { experimentCsv } from '../src/experiments/exports.ts'
import { readExperiments, saveExperiment } from '../src/experiments/storage.ts'
import { startExperiment } from '../src/experiments/workerClient.ts'

const config = {
  population: 40, initialInfectious: 2, transmissionProbability: 0.4, infectiousDays: 3,
  interventions: { ...DEFAULT_INTERVENTIONS },
}
const input = { baseline: config, intervention: config, masterSeed: 42, trials: 10 }

test('statistics use sample SD and interpolate percentiles and quartiles', () => {
  const result = distribution([10, 0, 20, 30, 40])
  assert.deepEqual(result, {
    mean: 20, median: 20, sd: Math.sqrt(250), min: 0, max: 40,
    q1: 10, q3: 30, p05: 2, p95: 38,
  })
  assert.equal(distribution([8]).sd, null)
  const bins = histogram([0, 30, 100], [0, 0, 100], true)
  assert.equal(bins.reduce((sum, bin) => sum + bin.baseline, 0), 3)
  assert.equal(bins.reduce((sum, bin) => sum + bin.intervention, 0), 3)
  assert.deepEqual(bins.at(-1), { label: '99–100%', baseline: 1, intervention: 1 })
})

test('master seed produces reproducible and distinct trial seeds', () => {
  const seeds = trialSeeds(42, 500)
  assert.deepEqual(seeds, trialSeeds(42, 500))
  assert.deepEqual(seeds.slice(0, 10), trialSeeds(42, 10))
  assert.notDeepEqual(seeds, trialSeeds(43, 500))
  assert.equal(new Set(seeds).size, 500)
  assert.ok(seeds.every((seed) => seed >= 0 && seed <= 0xffffffff))
  assert.deepEqual(runExperiment(input, () => {}), runExperiment(input, () => {}))
})

test('identical configurations match for each paired seed and produce zero differences', () => {
  const progress = []
  const result = runExperiment(input, (value) => progress.push(value))
  assert.deepEqual(progress, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
  assert.deepEqual(result.pairs.map(({ seed }) => seed), trialSeeds(42, 10))
  for (const { baseline, intervention } of result.pairs) assert.deepEqual(baseline, intervention)
  const group = summarize(result.pairs.map(({ baseline }) => baseline), config.population)
  assert.ok(compareMeans(group, group, true).every(({ difference, relative }) => difference === 0 && relative === 0))
  assert.ok(meanCurves(result, false).every((point) =>
    point.baselineMean === point.interventionMean && point.baselineBand.join() === point.interventionBand.join()))
})

test('zero transmission retains the initial cases and zero difference has no relative value when baseline is zero', () => {
  const settings = { ...config, transmissionProbability: 0 }
  const trial = runTrial(settings, 24)
  assert.deepEqual(trial, { completed: true, observedDays: 3, cumulative: 2, peak: 2, daily: [2, 2, 2, 0] })
  const zero = runTrial({ ...settings, initialInfectious: 0 }, 24)
  assert.deepEqual(zero, { completed: true, observedDays: 0, cumulative: 0, peak: 0, daily: [0] })
  assert.ok(compareMeans(summarize([zero], 40), summarize([trial], 40), true).every(({ relative }) => relative === null))
  const normalized = compareMeans(summarize([trial], 40), summarize([trial], 50), false)[0]
  assert.deepEqual([normalized.a, normalized.b, normalized.relative], [5, 4, -20])
})

test('headless counts match rendering snapshots throughout a run', () => {
  const engine = new Simulation({ ...config, seed: 42 })
  for (let tick = 0; tick <= 4 * STEPS_PER_DAY; tick++) {
    assert.deepEqual(engine.populationCounts(), engine.snapshot().counts)
    engine.step()
  }
})

test('incomplete trials retain observed results and are excluded from mean duration', () => {
  const settings = { ...config, transmissionProbability: 0 }
  const incomplete = runTrial(settings, 12, 1)
  const completed = runTrial(settings, 12)
  assert.deepEqual(incomplete, { completed: false, observedDays: 1, cumulative: 2, peak: 2, daily: [2, 2] })
  const mixed = summarize([incomplete, completed], 40)
  assert.equal(mixed.meanDuration, 3)
  assert.equal(mixed.incomplete, 1)
  assert.equal(mixed.cumulative.mean, 2)
  assert.equal(summarize([incomplete], 40).meanDuration, null)
  assert.equal(compareMeans(mixed, summarize([completed], 40), true).at(-1).relative, null)
  const curves = meanCurves({ input, maxDays: 3, pairs: [{ seed: 12,
    baseline: completed, intervention: { ...incomplete, observedDays: 3, daily: [2, 2, 2, 2] },
  }] }, false)
  assert.deepEqual(curves.at(-1), { day: 3, baselineMean: 0, baselineBand: [0, 0], interventionMean: 2, interventionBand: [2, 2] })
})

test('cancellation terminates the worker and discards queued progress or completion', () => {
  const received = []
  const worker = {
    postMessage(request) { received.push(request) },
    terminate() { received.push('terminated') },
  }
  const cancel = startExperiment(worker, input, {
    progress: (value) => received.push(value),
    complete: () => received.push('published'),
    error: () => received.push('error'),
  })
  const onMessage = worker.onmessage
  onMessage({ data: { type: 'progress', completed: 1 } })
  cancel()
  cancel()
  onMessage({ data: { type: 'progress', completed: 2 } })
  onMessage({ data: { type: 'complete', result: {} } })
  assert.deepEqual(received, [input, 1, 'terminated'])
  assert.equal(worker.onmessage, null)
})

test('worker startup failure allows a new launch and completion releases the worker', () => {
  let errors = 0
  let completed = 0
  let terminated = 0
  const callbacks = { progress() {}, complete() { completed++ }, error() { errors++ } }
  const failing = { postMessage() { throw new Error() }, terminate() { terminated++ } }
  assert.equal(startExperiment(failing, input, callbacks), null)
  const working = { postMessage() {}, terminate() { terminated++ } }
  const cancel = startExperiment(working, input, callbacks)
  working.onmessage({ data: { type: 'complete', result: {} } })
  cancel()
  assert.deepEqual([errors, completed, terminated], [1, 1, 2])
})

test('CSV reports paired seeds, parameters and status with a blank unfinished duration', () => {
  const baseline = runTrial(config, 15)
  const intervention = { ...baseline, completed: false, observedDays: 90 }
  const result = { input, maxDays: 90, pairs: [{ seed: 15, baseline, intervention }] }
  const [head, first, second] = experimentCsv(result, 'trials').trimEnd().split('\r\n').map((row) => row.split(','))
  assert.deepEqual(first.slice(0, 5), ['baseline', '1', '15', '42', '90'])
  assert.deepEqual(second.slice(0, 5), ['intervention', '1', '15', '42', '90'])
  assert.equal(second[head.indexOf('status')], 'incomplete')
  assert.equal(second[head.indexOf('observed_days')], '90')
  assert.equal(second[head.indexOf('outbreak_duration_days')], '')
  assert.ok(experimentCsv(result, 'summary').includes('Incomplete trials,0,1,,,trials'))
})

test('saved experiment results round-trip with their settings and trial data', () => {
  let json = null
  const storage = { getItem: () => json, setItem: (_key, value) => { json = value } }
  assert.deepEqual(readExperiments(storage), [])
  const result = runExperiment(input, () => {})
  const entry = { id: 'run-1', name: 'Class exercise', result }
  saveExperiment(storage, entry)
  assert.deepEqual(readExperiments(storage), [entry])
})

test('follow-up cap options and paired summaries are reproducible', () => {
  const zero = { ...config, transmissionProbability: 0 }
  const result = runExperiment({ ...input, maxDays: 30, baseline: zero,
    intervention: { ...zero, population: 80, initialInfectious: 3 } }, () => {})
  assert.equal(result.maxDays, 30)
  assert.equal(runExperiment(input, () => {}).maxDays, 90)
  assert.throws(() => runExperiment({ ...input, maxDays: 31 }, () => {}), RangeError)
  const paired = summarizePairs(result)
  assert.deepEqual([paired.cumulative.mean, paired.cumulative.median], [1, 1])
  assert.deepEqual([paired.percentagePoints.mean, paired.percentagePoints.median], [-1.25, -1.25])
  assert.match(experimentCsv(result, 'summary'), /Median paired ever infected difference,,,-1.25,,,percentage points/)
  const [header, , intervention] = experimentCsv(result, 'trials').split('\r\n').map((row) => row.split(','))
  assert.equal(intervention[header.indexOf('paired_cumulative_difference')], '1')
  assert.equal(intervention[header.indexOf('paired_ever_infected_difference_pp')], '-1.25')
})

test('zero-start trials count in infection summaries but never in outbreak duration or completed status', () => {
  const settings = { ...config, transmissionProbability: 0 }
  const noStart = runTrial({ ...settings, initialInfectious: 0 }, 15)
  const complete = runTrial(settings, 15)
  const incomplete = runTrial(settings, 15, 1)
  assert.deepEqual([noStart, complete, incomplete].map(trialStatus), ['no outbreak started', 'completed', 'incomplete'])
  const summary = summarize([noStart, complete, incomplete], settings.population)
  assert.deepEqual([summary.noStart, summary.completed, summary.incomplete], [1, 1, 1])
  assert.equal(summary.meanDuration, 3)
  assert.equal(summary.cumulative.mean, 4 / 3)
  assert.equal(summarize([noStart], 40).meanDuration, null)

  const result = { input, maxDays: 1, pairs: [{ seed: 15, baseline: noStart, intervention: incomplete }] }
  const [header, baseline, intervention] = experimentCsv(result, 'trials').split('\r\n').map((row) => row.split(','))
  assert.equal(baseline[header.indexOf('status')], 'no outbreak started')
  assert.equal(baseline[header.indexOf('outbreak_duration_days')], '')
  assert.equal(intervention[header.indexOf('status')], 'incomplete')
  const rows = experimentCsv(result, 'summary').trimEnd().split('\r\n').map((row) => row.split(','))
  assert.deepEqual(rows[0].slice(-2), ['outcome_unit', 'difference_unit'])
  assert.deepEqual(rows.find((row) => row[0] === 'Mean population ever infected through follow-up').slice(-2), ['%', 'percentage points'])
  assert.ok(rows.every((row) => row.length === rows[0].length))
})
