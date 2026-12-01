import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Simulation, STEPS_PER_DAY } from '../src/simulation/engine.ts'
import { OutbreakTelemetry } from '../src/simulation/telemetry.ts'

const config = {
  population: 180,
  initialInfectious: 6,
  transmissionProbability: 0.4,
  infectiousDays: 6,
  seed: 42,
}

test('tallies live engine counts and keeps the outbreak result at the last recovery', () => {
  const engine = new Simulation(config)
  const telemetry = new OutbreakTelemetry(engine.snapshot())
  let snapshot = engine.snapshot()
  let peak = snapshot.counts.infectious
  let dayStartSusceptible = snapshot.counts.susceptible
  const priorHistory = telemetry.history

  for (let tick = 1; tick <= 60 * STEPS_PER_DAY && !telemetry.ended; tick++) {
    if ((tick - 1) % STEPS_PER_DAY === 0) dayStartSusceptible = snapshot.counts.susceptible
    engine.step()
    snapshot = engine.snapshot()
    telemetry.record(snapshot)

    const { susceptible, infectious, recovered } = snapshot.counts
    peak = Math.max(peak, infectious)
    assert.deepEqual(telemetry.metrics, {
      activeInfections: infectious,
      cumulativeInfections: infectious + recovered,
      peakInfections: peak,
      everInfectedPercent: (infectious + recovered) / config.population * 100,
      dailyInfections: dayStartSusceptible - susceptible,
      incidenceDay: Math.ceil(tick / STEPS_PER_DAY),
      durationDays: tick / STEPS_PER_DAY,
    })
    assert.deepEqual(telemetry.history.at(-1), {
      tick, day: tick / STEPS_PER_DAY, counts: snapshot.counts,
    })
  }

  assert.equal(telemetry.ended, true)
  assert.ok(peak > config.initialInfectious)
  assert.equal(priorHistory.length, 1)
  const finalMetrics = telemetry.metrics
  const finalHistory = telemetry.history
  engine.step()
  telemetry.record(engine.snapshot())
  assert.deepEqual(telemetry.metrics, finalMetrics)
  assert.deepEqual(telemetry.history, finalHistory)
})

test('keeps exact chart transitions and counts peak infections between daily boundaries', () => {
  const sample = (tick, susceptible, infectious, recovered) => ({ tick, counts: { susceptible, infectious, recovered } })
  const telemetry = new OutbreakTelemetry(sample(0, 9, 1, 0))

  for (let tick = 1; tick < STEPS_PER_DAY; tick++) telemetry.record(sample(tick, 9, 1, 0))
  assert.deepEqual(telemetry.history.map(({ tick }) => tick), [0, STEPS_PER_DAY - 1])

  telemetry.record(sample(STEPS_PER_DAY, 7, 3, 0))
  assert.equal(telemetry.metrics.incidenceDay, 1)
  assert.equal(telemetry.metrics.dailyInfections, 2)
  telemetry.record(sample(STEPS_PER_DAY + 1, 7, 2, 1))
  assert.equal(telemetry.metrics.incidenceDay, 2)
  assert.equal(telemetry.metrics.dailyInfections, 0)
  assert.equal(telemetry.metrics.peakInfections, 3)
  assert.deepEqual(telemetry.history.map(({ tick }) => tick), [0, STEPS_PER_DAY, STEPS_PER_DAY + 1])
})

test('a fresh run clears all data except its new initial population', () => {
  const snapshot = new Simulation({ ...config, initialInfectious: 0 }).snapshot()
  const telemetry = new OutbreakTelemetry(snapshot)
  assert.equal(telemetry.hasOutbreak, false)
  assert.equal(telemetry.ended, false)
  assert.deepEqual(telemetry.metrics, {
    activeInfections: 0,
    cumulativeInfections: 0,
    peakInfections: 0,
    everInfectedPercent: 0,
    dailyInfections: 0,
    incidenceDay: 1,
    durationDays: 0,
  })
  assert.deepEqual(telemetry.history, [{ day: 0, tick: 0, counts: snapshot.counts }])
})
