import { STEPS_PER_DAY, type Snapshot } from './engine.ts'

type PopulationState = Pick<Snapshot, 'tick' | 'counts'>

export interface PopulationSample extends PopulationState {
  readonly day: number
}

export function firstPeakDay(history: readonly PopulationSample[], peak: number) {
  return history.find((sample) => sample.counts.infectious === peak)?.day
}

export class OutbreakTelemetry {
  private readonly population: number
  private readonly changes: PopulationSample[]
  private latest: PopulationSample
  private peak: number
  private incidenceDay = 1
  private dailyInfections = 0
  private endTick: number | null = null
  readonly hasOutbreak: boolean

  constructor({ tick, counts }: PopulationState) {
    const { susceptible, infectious, recovered } = counts
    this.population = susceptible + infectious + recovered
    this.peak = infectious
    this.hasOutbreak = infectious > 0
    this.latest = { tick, counts, day: tick / STEPS_PER_DAY }
    this.changes = [this.latest]
  }

  /** Observes every fixed step in order, including steps batched in one browser frame. */
  record({ tick, counts }: PopulationState) {
    if (this.ended || !this.hasOutbreak) return
    const previous = this.latest.counts
    const newlyInfected = previous.susceptible - counts.susceptible

    // A step ending exactly at a day boundary belongs to the day it just completed.
    const day = Math.ceil(tick / STEPS_PER_DAY)
    if (day !== this.incidenceDay) {
      this.incidenceDay = day
      this.dailyInfections = 0
    }
    this.dailyInfections += newlyInfected
    this.peak = Math.max(this.peak, counts.infectious)
    this.latest = { tick, counts, day: tick / STEPS_PER_DAY }
    if (newlyInfected > 0 || counts.recovered !== previous.recovered) {
      this.changes.push(this.latest)
    }
    if (counts.infectious === 0) this.endTick = tick
  }

  get ended() {
    return this.endTick !== null
  }

  get metrics() {
    const cumulativeInfections = this.population - this.latest.counts.susceptible
    return {
      activeInfections: this.latest.counts.infectious,
      cumulativeInfections,
      peakInfections: this.peak,
      everInfectedPercent: cumulativeInfections / this.population * 100,
      dailyInfections: this.dailyInfections,
      incidenceDay: this.incidenceDay,
      durationDays: (this.endTick ?? this.latest.tick) / STEPS_PER_DAY,
    }
  }

  get history(): readonly PopulationSample[] {
    if (this.changes.at(-1) === this.latest) return [...this.changes]
    return [...this.changes, this.latest]
  }
}
