export const STEPS_PER_DAY = 30
export const FIELD = { width: 1000, height: 560, contactRadius: 32 } as const
const MOVEMENT_PER_STEP = 72 / STEPS_PER_DAY

export type Health = 'susceptible' | 'infectious' | 'recovered'

export interface SimulationConfig {
  population: number
  initialInfectious: number
  transmissionProbability: number
  infectiousDays: number
  seed: number
}

interface Agent {
  x: number
  y: number
  vx: number
  vy: number
  health: Health
  recoveryTick: number
}

export interface Snapshot {
  readonly tick: number
  readonly counts: Readonly<Record<Health, number>>
  readonly agents: readonly Readonly<Pick<Agent, 'x' | 'y' | 'health'>>[]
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

    this.random = seededRandom(seed)
    this.infectiousTicks = infectiousTicks
    this.probability = transmissionProbability
    this.agents = Array.from({ length: population }, (_, index) => {
      const heading = this.random() * 2 * Math.PI
      return {
        x: this.random() * FIELD.width,
        y: this.random() * FIELD.height,
        vx: Math.cos(heading) * MOVEMENT_PER_STEP,
        vy: Math.sin(heading) * MOVEMENT_PER_STEP,
        health: index < initialInfectious ? 'infectious' : 'susceptible',
        recoveryTick: infectiousTicks,
      }
    })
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
      for (const targetIndex of susceptible) {
        const target = this.agents[targetIndex]
        const dx = source.x - target.x
        const dy = source.y - target.y
        if (dx * dx + dy * dy > FIELD.contactRadius ** 2) continue

        const contact = sourceIndex * this.agents.length + targetIndex
        contacts.add(contact)
        if (!this.contacts.has(contact) && this.random() < this.probability) {
          newInfections.add(targetIndex)
        }
      }
      if (source.recoveryTick === nextTick) source.health = 'recovered'
    }
    for (const index of newInfections) {
      this.agents[index].health = 'infectious'
      this.agents[index].recoveryTick = nextTick + this.infectiousTicks
    }

    this.contacts = contacts
    this.tick = nextTick
  }

  snapshot(): Snapshot {
    const counts = { susceptible: 0, infectious: 0, recovered: 0 }
    const agents = this.agents.map(({ x, y, health }) => {
      counts[health]++
      return { x, y, health }
    })
    return { tick: this.tick, counts, agents }
  }
}
