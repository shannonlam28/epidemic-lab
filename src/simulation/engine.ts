export const STEPS_PER_DAY = 30
export const FIELD = { width: 1000, height: 560, contactRadius: 32 } as const
const MOVEMENT_PER_STEP = 72 / STEPS_PER_DAY

export type Health = 'susceptible' | 'infectious' | 'recovered'

export interface Interventions {
  vaccinationCoverage: number
  vaccineEffectiveness: number
  contactReduction: number
  maskingReduction: number
  detectionProbability: number
  isolationDelayDays: number
}

export const DEFAULT_INTERVENTIONS: Readonly<Interventions> = {
  vaccinationCoverage: 0,
  vaccineEffectiveness: 0,
  contactReduction: 0,
  maskingReduction: 0,
  detectionProbability: 0,
  isolationDelayDays: 0,
}

export interface SimulationConfig {
  population: number
  initialInfectious: number
  transmissionProbability: number
  infectiousDays: number
  seed: number
  interventions?: Partial<Interventions>
}

interface Agent {
  x: number
  y: number
  vx: number
  vy: number
  health: Health
  recoveryTick: number
  vaccinated: boolean
  isolationTick: number
}

export interface Snapshot {
  readonly tick: number
  readonly counts: Readonly<Record<Health, number>>
  readonly agents: readonly Readonly<Pick<Agent, 'x' | 'y' | 'health' | 'vaccinated'> & { isolated: boolean }>[]
  readonly interventionCounts: Readonly<{ vaccinated: number; breakthroughs: number; isolated: number }>
}

function seededRandom(seed: number) {
  let state = seed >>> 0
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
}

function moveAxis(position: number, velocity: number, limit: number): [number, number] {
  const next = position + velocity
  if (next < 0) return [-next, -velocity]
  if (next > limit) return [2 * limit - next, -velocity]
  return [next, velocity]
}

export class Simulation {
  private readonly agents: Agent[]
  private readonly random: () => number
  private readonly infectiousTicks: number
  private readonly probability: number
  private readonly interventions: Interventions
  private readonly isolationDelayTicks: number
  private readonly contactRandom: () => number
  private readonly detectionRandom: () => number
  private tick = 0
  private contacts = new Set<number>()

  constructor(config: SimulationConfig) {
    const { population, initialInfectious, transmissionProbability, infectiousDays, seed } = config
    const infectiousTicks = Math.round(infectiousDays * STEPS_PER_DAY)
    if (!Number.isSafeInteger(population) || population < 1 ||
      !Number.isSafeInteger(initialInfectious) || initialInfectious < 0 || initialInfectious > population ||
      !Number.isFinite(transmissionProbability) || transmissionProbability < 0 || transmissionProbability > 1 ||
      !Number.isSafeInteger(infectiousTicks) || infectiousTicks < 1 ||
      !Number.isInteger(seed) || seed < 0 || seed > 0xffffffff) {
      throw new RangeError('Invalid simulation settings')
    }

    const interventions = { ...DEFAULT_INTERVENTIONS, ...config.interventions }
    const { isolationDelayDays, ...proportions } = interventions
    const isolationDelayTicks = Math.round(isolationDelayDays * STEPS_PER_DAY)
    if (Object.values(proportions).some((value) => !Number.isFinite(value) || value < 0 || value > 1) ||
      !Number.isSafeInteger(isolationDelayTicks) || isolationDelayDays < 0) {
      throw new RangeError('Invalid intervention settings')
    }

    this.random = seededRandom(seed)
    // Intervention draws must never consume baseline position or transmission draws.
    const vaccinationRandom = seededRandom(seed ^ 0x9e3779b9)
    this.contactRandom = seededRandom(seed ^ 0x85ebca6b)
    this.detectionRandom = seededRandom(seed ^ 0xc2b2ae35)
    this.interventions = interventions
    this.isolationDelayTicks = isolationDelayTicks
    this.infectiousTicks = infectiousTicks
    this.probability = transmissionProbability * (1 - interventions.maskingReduction)
    this.agents = Array.from({ length: population }, (_, index) => {
      const heading = this.random() * 2 * Math.PI
      return {
        x: this.random() * FIELD.width,
        y: this.random() * FIELD.height,
        vx: Math.cos(heading) * MOVEMENT_PER_STEP,
        vy: Math.sin(heading) * MOVEMENT_PER_STEP,
        health: index < initialInfectious ? 'infectious' : 'susceptible',
        recoveryTick: infectiousTicks,
        vaccinated: false,
        isolationTick: index < initialInfectious ? this.scheduleIsolation(0) : Infinity,
      }
    })

    // Select an exact rounded share without replacement from the initially susceptible group.
    const eligible = Array.from({ length: population - initialInfectious }, (_, index) => index + initialInfectious)
    const vaccinatedCount = Math.round(eligible.length * interventions.vaccinationCoverage)
    for (let index = 0; index < vaccinatedCount; index++) {
      const selected = index + Math.floor(vaccinationRandom() * (eligible.length - index))
      this.agents[eligible[selected]].vaccinated = true
      eligible[selected] = eligible[index]
    }
  }

  private scheduleIsolation(infectionTick: number) {
    const { detectionProbability } = this.interventions
    if (this.isolationDelayTicks >= this.infectiousTicks || detectionProbability === 0) return Infinity
    return this.detectionRandom() < detectionProbability ? infectionTick + this.isolationDelayTicks : Infinity
  }

  step(): void {
    const nextTick = this.tick + 1
    const infectious: number[] = []
    const susceptible: number[] = []
    this.agents.forEach((agent, index) => {
      const [x, vx] = moveAxis(agent.x, agent.vx, FIELD.width)
      const [y, vy] = moveAxis(agent.y, agent.vy, FIELD.height)
      agent.x = x
      agent.vx = vx
      agent.y = y
      agent.vy = vy
      if (agent.health === 'infectious') infectious.push(index)
      if (agent.health === 'susceptible') susceptible.push(index)
    })

    const contacts = new Set<number>()
    const newInfections = new Set<number>()
    for (const sourceIndex of infectious) {
      const source = this.agents[sourceIndex]
      const canContact = this.tick < source.isolationTick
      for (const targetIndex of canContact ? susceptible : []) {
        const target = this.agents[targetIndex]
        const dx = source.x - target.x
        const dy = source.y - target.y
        if (dx * dx + dy * dy > FIELD.contactRadius ** 2) continue

        const contact = sourceIndex * this.agents.length + targetIndex
        contacts.add(contact)
        if (this.contacts.has(contact)) continue
        const { contactReduction, vaccineEffectiveness } = this.interventions
        // Keep rejected encounters in contacts until separation, so they cannot retry next step.
        if (contactReduction > 0 && this.contactRandom() < contactReduction) continue

        const protection = target.vaccinated ? vaccineEffectiveness : 0
        if (this.random() < this.probability * (1 - protection)) {
          newInfections.add(targetIndex)
        }
      }
      if (source.recoveryTick === nextTick) source.health = 'recovered'
    }
    for (const index of newInfections) {
      this.agents[index].health = 'infectious'
      this.agents[index].recoveryTick = nextTick + this.infectiousTicks
      this.agents[index].isolationTick = this.scheduleIsolation(nextTick)
    }

    this.contacts = contacts
    this.tick = nextTick
  }

  populationCounts(): Snapshot['counts'] {
    const counts = { susceptible: 0, infectious: 0, recovered: 0 }
    for (const { health } of this.agents) counts[health]++
    return counts
  }

  snapshot(): Snapshot {
    const counts = { susceptible: 0, infectious: 0, recovered: 0 }
    const interventionCounts = { vaccinated: 0, breakthroughs: 0, isolated: 0 }
    const agents = this.agents.map(({ x, y, health, vaccinated, isolationTick }) => {
      const isolated = health === 'infectious' && this.tick >= isolationTick
      counts[health]++
      if (isolated) interventionCounts.isolated++
      if (vaccinated) {
        interventionCounts.vaccinated++
        if (health !== 'susceptible') interventionCounts.breakthroughs++
      }
      return { x, y, health, vaccinated, isolated }
    })
    return { tick: this.tick, counts, agents, interventionCounts }
  }
}
