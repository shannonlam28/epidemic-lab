import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Simulation, STEPS_PER_DAY } from '../src/simulation/engine.ts'

const config = {
  population: 180,
  initialInfectious: 6,
  transmissionProbability: 0.4,
  infectiousDays: 6,
  seed: 42,
}

function advance(engine, steps) {
  for (let step = 0; step < steps; step++) engine.step()
}

test('conserves population while cases spread and recover', () => {
  const engine = new Simulation(config)
  for (let step = 0; step < 30 * STEPS_PER_DAY; step++) {
    engine.step()
    const { susceptible, infectious, recovered } = engine.snapshot().counts
    assert.equal(susceptible + infectious + recovered, config.population)
  }
  const { recovered, susceptible } = engine.snapshot().counts
  assert.ok(recovered > config.initialInfectious, 'secondary cases recovered')
  assert.ok(susceptible < config.population - config.initialInfectious)
})

test('recovers an initial case exactly at the infectious-period boundary', () => {
  const engine = new Simulation({ ...config, population: 1, initialInfectious: 1 })
  advance(engine, config.infectiousDays * STEPS_PER_DAY - 1)
  assert.equal(engine.snapshot().counts.infectious, 1)
  engine.step()
  assert.deepEqual(engine.snapshot().counts, { susceptible: 0, infectious: 0, recovered: 1 })
})

test('reproduces the same positions and disease states with the same seed and settings', () => {
  const first = new Simulation(config)
  const second = new Simulation(config)
  const differentSeed = new Simulation({ ...config, seed: config.seed + 1 })
  for (let day = 0; day < 10; day++) {
    assert.deepEqual(first.snapshot(), second.snapshot())
    advance(first, STEPS_PER_DAY)
    for (let step = 0; step < STEPS_PER_DAY; step++) {
      second.step()
      differentSeed.step()
    }
  }
  assert.deepEqual(first.snapshot(), second.snapshot())
  assert.notDeepEqual(first.snapshot(), differentSeed.snapshot())
})

test('zero transmission probability produces no secondary infections', () => {
  const engine = new Simulation({ ...config, transmissionProbability: 0 })
  for (let step = 0; step < 10 * STEPS_PER_DAY; step++) {
    engine.step()
    assert.equal(engine.snapshot().counts.susceptible, config.population - config.initialInfectious)
  }
  assert.deepEqual(engine.snapshot().counts, { susceptible: 174, infectious: 0, recovered: 6 })
})
