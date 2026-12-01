import assert from 'node:assert/strict'
import { test } from 'node:test'
import { compareSettings } from '../src/scenarios/comparison.ts'
import { lessonConfig, lessonExperiment, lessons } from '../src/learn/content.ts'
import { advanceLesson, emptyLesson, readProgress, saveProgress, visitStep } from '../src/learn/progress.ts'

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
    assert.deepEqual(compareSettings(baseline, intervention).filter((row) => row.differs).map((row) => row.label), [variables[index]])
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
