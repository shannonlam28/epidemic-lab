import assert from 'node:assert/strict'
import { test } from 'node:test'
import { DEFAULT_INTERVENTIONS, Simulation, STEPS_PER_DAY } from '../src/simulation/engine.ts'

const settings = {
  population: 180,
  initialInfectious: 6,
  transmissionProbability: 1,
  infectiousDays: 6,
  seed: 42,
}

function create(interventions, overrides) {
  return new Simulation({ ...settings, ...overrides, interventions })
}

function advance(engine, ticks) {
  for (let index = 0; index < ticks; index++) engine.step()
  return engine.snapshot()
}

function health(snapshot) {
  return snapshot.agents.map((agent) => agent.health)
}

test('explicit zero intervention settings preserve the default trajectory', () => {
  const baseline = create()
  const zero = create(DEFAULT_INTERVENTIONS)
  for (let tick = 0; tick < 8 * STEPS_PER_DAY; tick++) {
    assert.deepEqual(baseline.snapshot(), zero.snapshot())
    baseline.step()
    zero.step()
  }
})

test('vaccination assigns rounded coverage to the initially susceptible and allows breakthroughs', () => {
  const partialCoverage = create({ vaccinationCoverage: 0.33, vaccineEffectiveness: 0.5 }).snapshot()
  assert.equal(partialCoverage.interventionCounts.vaccinated, Math.round((180 - 6) * 0.33))
  assert.ok(partialCoverage.agents.filter((agent) => agent.vaccinated).every((agent) => agent.health === 'susceptible'))

  const baseline = advance(create(), 6 * STEPS_PER_DAY)
  const noProtection = advance(create({ vaccinationCoverage: 1, vaccineEffectiveness: 0 }), 6 * STEPS_PER_DAY)
  const partialProtection = advance(create({ vaccinationCoverage: 1, vaccineEffectiveness: 0.5 }), 6 * STEPS_PER_DAY)
  const fullProtection = advance(create({ vaccinationCoverage: 1, vaccineEffectiveness: 1 }), 6 * STEPS_PER_DAY)
  assert.deepEqual(noProtection.counts, baseline.counts)
  assert.equal(noProtection.interventionCounts.breakthroughs, 174 - baseline.counts.susceptible)
  assert.ok(partialProtection.interventionCounts.breakthroughs > 0)
  assert.ok(partialProtection.interventionCounts.breakthroughs < noProtection.interventionCounts.breakthroughs)
  assert.deepEqual(fullProtection.counts, { susceptible: 174, infectious: 0, recovered: 6 })
  assert.equal(fullProtection.interventionCounts.breakthroughs, 0)
})

test('distancing removes eligible contacts at partial and maximum settings', () => {
  const baseline = advance(create(), 2 * STEPS_PER_DAY)
  const partial = advance(create({ contactReduction: 0.65 }), 2 * STEPS_PER_DAY)
  const full = advance(create({ contactReduction: 1 }), 2 * STEPS_PER_DAY)
  assert.ok(partial.counts.susceptible > baseline.counts.susceptible)
  assert.ok(partial.counts.susceptible < full.counts.susceptible)
  assert.equal(full.counts.susceptible, 174)
  assert.deepEqual(full.agents.map(({ x, y }) => [x, y]), baseline.agents.map(({ x, y }) => [x, y]))
})

test('masking reduces the probability per encounter and can suppress all transmission', () => {
  const masked = create({ maskingReduction: 0.6 })
  const equivalent = create(undefined, { transmissionProbability: 0.4 })
  for (let tick = 0; tick < 6 * STEPS_PER_DAY; tick++) {
    assert.deepEqual(masked.snapshot(), equivalent.snapshot())
    masked.step()
    equivalent.step()
  }
  assert.equal(advance(create({ maskingReduction: 1 }), 6 * STEPS_PER_DAY).counts.susceptible, 174)
})

test('isolation starts at the configured infection age and ends on recovery', () => {
  const immediate = create({ detectionProbability: 1 })
  assert.equal(immediate.snapshot().interventionCounts.isolated, 6)
  assert.deepEqual(advance(immediate, 6 * STEPS_PER_DAY).interventionCounts, { vaccinated: 0, breakthroughs: 0, isolated: 0 })
  assert.equal(immediate.snapshot().counts.susceptible, 174)

  const delayed = create({ detectionProbability: 1, isolationDelayDays: 1 })
  const beforeDelay = advance(delayed, STEPS_PER_DAY - 1)
  assert.equal(beforeDelay.interventionCounts.isolated, 0)
  delayed.step()
  const atDelay = delayed.snapshot()
  assert.equal(atDelay.interventionCounts.isolated, 6)
  assert.deepEqual(health(atDelay), health(advance(create(), STEPS_PER_DAY)))
  delayed.step()
  assert.ok(delayed.snapshot().interventionCounts.isolated > 6, 'secondary cases use their own infection time')

  const partial = create({ detectionProbability: 0.5 }).snapshot()
  assert.ok(partial.interventionCounts.isolated > 0 && partial.interventionCounts.isolated < 6)
  const tooLate = advance(create({ detectionProbability: 1, isolationDelayDays: 21 }), 8 * STEPS_PER_DAY)
  assert.deepEqual(tooLate, advance(create(), 8 * STEPS_PER_DAY))
})

test('combined effects multiply individual protections once and preserve seeded population totals', () => {
  const options = {
    vaccinationCoverage: 1,
    vaccineEffectiveness: 0.5,
    contactReduction: 0.2,
    maskingReduction: 0.4,
    detectionProbability: 0.6,
    isolationDelayDays: 2,
  }
  const combined = create(options)
  const replicated = create(options)
  const equivalent = create({ ...options, vaccineEffectiveness: 0, maskingReduction: 0 },
    { transmissionProbability: (1 - options.maskingReduction) * (1 - options.vaccineEffectiveness) })

  for (let tick = 0; tick < 14 * STEPS_PER_DAY; tick++) {
    const snapshot = combined.snapshot()
    const { susceptible, infectious, recovered } = snapshot.counts
    const { vaccinated, breakthroughs, isolated } = snapshot.interventionCounts
    assert.equal(susceptible + infectious + recovered, settings.population)
    assert.equal(vaccinated, 174)
    assert.equal(breakthroughs, 174 - susceptible)
    assert.ok(isolated <= infectious)
    assert.deepEqual(snapshot, replicated.snapshot())
    assert.deepEqual(snapshot, equivalent.snapshot())
    combined.step()
    replicated.step()
    equivalent.step()
  }

  const allMaximum = create({
    vaccinationCoverage: 1, vaccineEffectiveness: 1, contactReduction: 1, maskingReduction: 1,
    detectionProbability: 1, isolationDelayDays: 21,
  })
  const final = advance(allMaximum, 6 * STEPS_PER_DAY)
  assert.deepEqual(final.counts, { susceptible: 174, infectious: 0, recovered: 6 })
  assert.deepEqual(final.interventionCounts, { vaccinated: 174, breakthroughs: 0, isolated: 0 })
})
