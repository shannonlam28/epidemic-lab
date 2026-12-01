import { DEFAULT_INTERVENTIONS } from '../simulation/engine.ts'
import type { ScenarioSettings } from '../scenarios/scenarios.ts'
import type { ExperimentInput } from '../experiments/runner.ts'

type InterventionKey = keyof typeof DEFAULT_INTERVENTIONS
type Variable = InterventionKey | 'population' | 'initialInfectious' | 'seed'
type Condition = { label: string; changes: Partial<Record<Variable, number>> }

function lesson(id: string, title: string, objective: string, question: string, variable: string,
  dependent: string, predictedOutcome: string, control: Condition, test: Condition) {
  return {
    id, title, objective, question, variable, dependent, predictedOutcome, control, test,
    background: '[Research placeholder] Add the scientific background for this question.',
    takeaways: '[Research placeholder] Add evidence-based takeaways after reviewing the literature.',
    references: [] as readonly { title: string; url: string }[],
    reflection: ['What did the two runs or groups show?', 'What does this experiment leave uncertain?'],
  }
}

const unchanged = { label: 'Baseline', changes: {} }

export const lessons = [
  lesson('flatten', 'Flatten the Curve', 'Compare the height and timing of simulated outbreaks.',
    'How does reducing effective contacts change the peak number infectious at once?', 'Contact reduction',
    'Peak infectious count and the active-infection curve', 'peak infectious count', unchanged, { label: 'Fewer contacts', changes: { contactReduction: 0.45 } }),
  lesson('immunity', 'The Power of Immunity', 'Explore how vaccination coverage changes simulated outbreaks.',
    'How does higher vaccination coverage influence the percentage ever infected when vaccine effectiveness stays the same?', 'Vaccination coverage',
    'Share ever infected and its variation across trials', 'percentage ever infected', { label: 'Lower coverage', changes: { vaccinationCoverage: 0.2, vaccineEffectiveness: 0.8 } },
    { label: 'Higher coverage', changes: { vaccinationCoverage: 0.65, vaccineEffectiveness: 0.8 } }),
  lesson('timing', 'Race Against Time', 'Compare two timings for the same detection policy.',
    'How does the isolation delay change the number ever infected?', 'Isolation delay',
    'Cumulative infections and peak infectious count', 'cumulative infections', { label: 'Longer delay', changes: { detectionProbability: 0.7, isolationDelayDays: 4 } },
    { label: 'Shorter delay', changes: { detectionProbability: 0.7, isolationDelayDays: 1 } }),
  lesson('crowding', 'The Crowded Community', 'Compare differently sized communities in the same simulation field.',
    'How does increasing population in a fixed area change the share ever infected?', 'Population size',
    'Percentage of each population ever infected', 'percentage ever infected', unchanged, { label: 'Larger population', changes: { population: 300, initialInfectious: 10 } }),
  lesson('chance', 'The Role of Chance', 'Compare individual outcomes and the spread of results across repeated trials.',
    'How much can epidemic outcomes vary when settings stay the same and only the random seed varies?', 'Random seed across trials',
    'Variation in cumulative infections across trials', 'cumulative infections', unchanged, { label: 'Same settings, second single-run seed', changes: { seed: 73 } }),
  lesson('layers', 'Layers of Protection', 'Compare a single intervention with a layered configuration.',
    'What changes when masking is added to the same contact reduction policy?', 'Masking reduction',
    'Share ever infected and peak infectious count', 'percentage ever infected', { label: 'Contact reduction only', changes: { contactReduction: 0.25 } },
    { label: 'Contact reduction and masking', changes: { contactReduction: 0.25, maskingReduction: 0.3 } }),
] as const

export type Lesson = typeof lessons[number]
export type LessonRole = 'baseline' | 'intervention'
export type LessonOutcome = { cumulative: number; peak: number; percent: number; samples: number; peakDay?: number; range?: [number, number]; incomplete?: number }

export const steps = ['Question', 'Hypothesis', 'Experiment', 'Results', 'Reflection'] as const
export const lessonCopy = {
  controls: 'The listed settings are controlled within each comparison. These are hypothetical configurations for the classroom model.',
  practice: 'Watch each condition in the simulator, or run both configurations in Experiment Lab. Save the two finished simulator runs to overlay their curves in Compare.',
  uncertainty: 'These are outcomes from this simulation. Individual runs can vary, and the results do not establish effects in real communities.',
}

const starting = { population: 180, initialInfectious: 6, transmissionProbability: 0.4, infectiousDays: 6, seed: 42 }

export function lessonConfig(item: Lesson, role: LessonRole): ScenarioSettings {
  const { population, initialInfectious, seed, ...interventions } = role === 'baseline' ? item.control.changes : item.test.changes
  return { ...starting, population: population ?? starting.population, initialInfectious: initialInfectious ?? starting.initialInfectious, seed: seed ?? starting.seed,
    interventions: { ...DEFAULT_INTERVENTIONS, ...interventions } }
}

export function lessonExperiment(item: Lesson): ExperimentInput {
  const { seed, interventions: baselineInterventions, ...baseline } = lessonConfig(item, 'baseline')
  const { interventions: interventionSettings, population, initialInfectious, infectiousDays, transmissionProbability } =
    lessonConfig(item, 'intervention')
  return {
    baseline: { ...baseline, interventions: { ...DEFAULT_INTERVENTIONS, ...baselineInterventions } },
    intervention: { population, initialInfectious, infectiousDays, transmissionProbability,
      interventions: { ...DEFAULT_INTERVENTIONS, ...interventionSettings } },
    masterSeed: seed, trials: 50, maxDays: 90,
  }
}

export interface GuidedRequest {
  id: string
  title: string
  input: ExperimentInput
}

export function lessonHypotheses(item: Lesson): string[] {
  const metric = item.predictedOutcome
  return item.id === 'chance'
    ? [`The ${metric} will vary noticeably across seeds.`, `The ${metric} will be similar across seeds.`]
    : ['lower', 'higher', 'similar'].map((direction) =>
      `The ${metric} will be ${direction} in the test condition compared with the reference.`)
}
