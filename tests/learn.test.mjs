import assert from 'node:assert/strict'
import { test } from 'node:test'
import { compareSettings } from '../src/scenarios/comparison.ts'
import { lessonConfig, lessonExperiment, lessonHypotheses, lessons } from '../src/learn/content.ts'
import { runExperiment } from '../src/experiments/runner.ts'
import { firstPeakDay } from '../src/simulation/telemetry.ts'
import { advanceLesson, emptyLesson, initialLessonProgress, lessonCompareIds, loadProgressSession, persistProgressSession, readProgress, resetProgressSession, saveProgress, visitStep } from '../src/learn/progress.ts'

const actualOutcome = { samples: 1, cumulative: 8, peak: 6, percent: 4 }

test('guided lessons unlock steps in sequence and support revisiting completed work', () => {
  assert.equal(visitStep(emptyLesson, 3), emptyLesson)
  const hypothesis = advanceLesson(emptyLesson)
  assert.equal(hypothesis.step, 1)
  assert.equal(advanceLesson(hypothesis), hypothesis)
  const experiment = advanceLesson({ ...hypothesis, hypothesis: 'The test may peak lower.' })
  assert.equal(experiment.step, 2)
  const partial = { ...experiment, results: { baseline: actualOutcome } }
  assert.equal(advanceLesson(partial), partial)
  const results = advanceLesson({ ...partial, results: { ...partial.results, intervention: actualOutcome } })
  assert.equal(results.step, 3)
  const reflection = advanceLesson(results)
  assert.equal(advanceLesson(reflection), reflection)
  const complete = advanceLesson({ ...reflection, reflection: 'I would repeat this with more seeds.' })
  assert.equal(complete.completed, true)
  const revisited = visitStep(complete, 0)
  assert.equal(revisited.step, 0)
  assert.equal(revisited.completed, true)
  assert.equal(visitStep(revisited, 4).reflection, complete.reflection)
})

test('each lesson varies only its chosen parameter, with matching batch seeds', () => {
  const variables = ['Distancing contact reduction', 'Vaccination coverage of initially susceptible', 'Isolation delay',
    'Population', 'Random seed', 'Masking transmission reduction']
  assert.equal(lessons.length, variables.length)
  lessons.forEach((lesson, index) => {
    const baseline = lessonConfig(lesson, 'baseline')
    const intervention = lessonConfig(lesson, 'intervention')
    assert.deepEqual(compareSettings(baseline, intervention).filter((row) => row.differs).map((row) => row.label), lesson.id === 'crowding' ? ['Population', 'Initial infectious cases'] : [variables[index]])
    assert.ok(lessonHypotheses(lesson).every((text) => text.includes(lesson.predictedOutcome)))
    if (lesson.id === 'crowding') {
      assert.deepEqual([baseline.population, baseline.initialInfectious, intervention.population, intervention.initialInfectious], [180, 6, 300, 10])
      assert.equal(baseline.initialInfectious / baseline.population, intervention.initialInfectious / intervention.population)
    }
    const batch = lessonExperiment(lesson)
    const { seed, ...settings } = baseline
    assert.deepEqual(batch.baseline, settings)
    assert.equal(batch.masterSeed, seed)
    if (lesson.id === 'chance') assert.deepEqual(batch.baseline, batch.intervention)
    assert.notEqual(lessonConfig(lesson, 'baseline').interventions, baseline.interventions)
  })
})

test('local progress round-trips separate lessons, notes, results and Compare links', () => {
  const records = new Map()
  const storage = { getItem: (key) => records.get(key) ?? null, setItem: (key, value) => records.set(key, value) }
  assert.deepEqual(readProgress(storage), {})
  const progress = {
    flatten: { ...emptyLesson, step: 3, unlocked: 3, hypothesis: 'A lower peak',
      observations: 'Notes from a simulator run', results: { baseline: actualOutcome },
      compareIds: { baseline: 'scenario-1' } },
    chance: { ...initialLessonProgress('chance'), hypothesis: 'Outcomes vary' },
  }
  saveProgress(storage, progress)
  assert.deepEqual(readProgress(storage), progress)
  assert.notEqual(readProgress(storage).flatten, progress.flatten)
})

test('unreadable progress stays intact through autosave until an explicit reset', () => {
  for (const invalid of ['{ unfinished', '{"flatten":{"step":99}}']) {
    let raw = invalid
    let writes = 0
    const storage = { getItem: () => raw, setItem: (_key, value) => { raw = value; writes++ } }
    const session = loadProgressSession(storage)
    assert.equal(session.blocked, true)
    persistProgressSession(storage, session)
    persistProgressSession(storage, { ...session, progress: { flatten: emptyLesson } })
    assert.equal(raw, invalid)
    assert.equal(writes, 0)
    const reset = resetProgressSession(storage)
    assert.equal(raw, '{}')
    assert.equal(writes, 1)
    persistProgressSession(storage, { ...reset, progress: { flatten: emptyLesson } })
    assert.deepEqual(readProgress(storage), { flatten: emptyLesson })
  }
})

test('Compare link depends on the linked IDs even as other lesson progress changes', () => {
  const before = { flatten: { ...emptyLesson, compareIds: { baseline: 'a', intervention: 'b' } } }
  const chosen = lessonCompareIds(before, 'flatten')
  const after = { ...before, chance: { ...emptyLesson, hypothesis: 'Test' },
    flatten: { ...before.flatten, observations: 'Changed', compareIds: { ...before.flatten.compareIds } } }
  assert.deepEqual(lessonCompareIds(after, 'flatten'), chosen)
  assert.equal(lessonCompareIds(after, undefined), undefined)
})

test('time to peak uses the earliest exact sample when the peak ties', () => {
  const history = [{ day: 0, counts: { infectious: 2 } },
    { day: 1 / 30, counts: { infectious: 4 } }, { day: 2, counts: { infectious: 4 } }]
  assert.equal(firstPeakDay(history, 4), 1 / 30)
  assert.equal(firstPeakDay(history, 5), undefined)
})

test('older crowding evidence is retained separately from the revised preset', () => {
  const original = { ...emptyLesson, step: 4, unlocked: 4, observations: 'Keep this note',
    completed: true, results: { baseline: actualOutcome, intervention: actualOutcome } }
  const storage = { getItem: () => JSON.stringify({ crowding: original }) }
  const { crowding } = readProgress(storage)
  assert.deepEqual(crowding.previousCrowding.results, original.results)
  assert.deepEqual(crowding.results, {})
  assert.equal(crowding.observations, 'Keep this note')
  assert.equal(crowding.step, 2)
  assert.equal(crowding.completed, false)
})

test('Chance runs the verified stochastic extinction setup with 100 distinct matched pair seeds', () => {
  const chance = lessons.find(({ id }) => id === 'chance')
  const input = lessonExperiment(chance)
  assert.deepEqual(input.baseline, {
    population: 180, initialInfectious: 1, transmissionProbability: 0.15, infectiousDays: 6,
    interventions: {
      vaccinationCoverage: 0, vaccineEffectiveness: 0, contactReduction: 0,
      maskingReduction: 0, detectionProbability: 0, isolationDelayDays: 0,
    },
  })
  assert.deepEqual(input.intervention, input.baseline)
  assert.deepEqual([input.trials, input.masterSeed, input.maxDays], [100, 42, 90])
  const { pairs } = runExperiment(input, () => {})
  assert.equal(new Set(pairs.map(({ seed }) => seed)).size, 100)
  assert.ok(pairs.every(({ baseline, intervention }) => baseline.completed && JSON.stringify(baseline) === JSON.stringify(intervention)))
  const totals = pairs.map(({ baseline }) => baseline.cumulative)
  assert.deepEqual([Math.min(...totals), Math.max(...totals), totals.reduce((sum, value) => sum + value, 0) / 100], [1, 141, 71.69])
})

test('Chance keeps historical results separate and preserves notes, steps and completion', () => {
  let raw
  const storage = { getItem: () => raw, setItem: (_key, value) => { raw = value } }
  const old = { ...emptyLesson, step: 4, unlocked: 4, completed: true, hypothesis: 'Earlier hypothesis',
    observations: 'Earlier observations', reflection: 'Earlier reflection',
    results: { baseline: actualOutcome }, repeated: { baseline: actualOutcome, intervention: actualOutcome },
    compareIds: { baseline: 'original-scenario' } }
  saveProgress(storage, { chance: old })
  const migrated = readProgress(storage)
  assert.deepEqual(migrated.chance, { ...old, chanceRevision: 2, previousChance: {
    results: old.results, repeated: old.repeated, compareIds: old.compareIds,
  }, results: {}, repeated: undefined, compareIds: undefined })
  migrated.chance.results.intervention = actualOutcome
  saveProgress(storage, migrated)
  const reopened = readProgress(storage).chance
  assert.deepEqual(reopened.previousChance.results, old.results)
  assert.deepEqual(reopened.results, { intervention: actualOutcome })
})
