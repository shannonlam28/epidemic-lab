import assert from 'node:assert/strict'
import { test } from 'node:test'
import { compareSettings } from '../src/scenarios/comparison.ts'
import { lessonConfig, lessonExperiment, lessonHypotheses, lessons } from '../src/learn/content.ts'
import { firstPeakDay } from '../src/simulation/telemetry.ts'
import { advanceLesson, emptyLesson, lessonCompareIds, loadProgressSession, persistProgressSession, readProgress, resetProgressSession, saveProgress, visitStep } from '../src/learn/progress.ts'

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
    chance: { ...emptyLesson, hypothesis: 'Outcomes vary' },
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
