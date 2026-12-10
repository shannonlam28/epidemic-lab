import { DEFAULT_INTERVENTIONS } from '../simulation/engine.ts'
import type { ScenarioSettings } from '../scenarios/scenarios.ts'
import type { ExperimentInput } from '../experiments/runner.ts'

type InterventionKey = keyof typeof DEFAULT_INTERVENTIONS
type Variable = InterventionKey | 'population' | 'initialInfectious' | 'transmissionProbability' | 'seed'
type Condition = { label: string; changes: Partial<Record<Variable, number>> }

const lessonWriting = {
  flatten: {
    background: "Reducing contact between individuals decreases opportunities for infectious individuals to transmit a pathogen to susceptible individuals. This can help *flatten the curve* by slowing transmission and reducing the number of people infected simultaneously. Flattening the epidemic curve can reduce the risk of overwhelming healthcare systems while providing additional time to prepare resources and medical supplies.",
    takeaways: "Flattening the curve can lower and delay the peak of an outbreak, even when transmission continues over a longer period. A longer outbreak does not necessarily indicate that an intervention was unsuccessful. Both cumulative infections and peak simultaneous infections are important measures of public health impact.",
  },
  immunity: {
    background: "Increasing vaccination coverage can reduce the effective susceptibility of a population, limiting opportunities for disease transmission. Vaccination coverage describes the proportion of individuals vaccinated, whereas vaccine effectiveness describes the degree of protection against a specified outcome. When enough individuals develop sufficient immunity to interrupt sustained transmission, a population can achieve *herd immunity*. Vaccination can also provide indirect protection to unvaccinated individuals before this threshold is reached by reducing their likelihood of encountering infectious individuals.",
    takeaways: "The power of immunity extends beyond individual protection. Increasing vaccination coverage can reduce cumulative infections and peak simultaneous infections, even when vaccines provide incomplete protection. However, higher vaccination coverage does not necessarily guarantee herd immunity or prevent an outbreak entirely. Population-level protection depends on vaccine effectiveness, pathogen characteristics, and population interactions.",
  },
  timing: {
    background: "Controlling an infectious disease outbreak is often a *race against time*. Isolation reduces transmission by separating infectious individuals from others. Earlier detection and isolation can prevent transmission opportunities that would otherwise occur before isolation begins. Isolation differs from quarantine, which restricts the movement of individuals who have been exposed but are not known to be infected.",
    takeaways: "Timing matters in outbreak control. Earlier isolation can interrupt chains of transmission before they expand throughout a population. However, this race against time is complicated by presymptomatic and asymptomatic transmission, access to testing, adherence, and practical barriers such as employment responsibilities.",
  },
  crowding: {
    background: "In a *crowded community*, higher population density can increase opportunities for infectious encounters, particularly when more individuals occupy the same physical space. However, transmission also depends on contact patterns, pathogen characteristics, environmental conditions, and socioeconomic factors. Comparing percentages rather than absolute infection counts allows researchers to evaluate the proportional impact of an outbreak across populations of different sizes.",
    takeaways: "Crowded communities may experience faster transmission and a greater proportion of individuals infected simultaneously. However, population density alone does not determine outbreak severity. Shared infrastructure, ventilation, housing conditions, and socioeconomic disparities also influence how diseases spread within communities.",
  },
  chance: {
    background: "Chance plays an important role in infectious disease transmission. Outbreaks with identical epidemiological parameters can produce different outcomes due to *stochasticity*, or randomness. Unlike deterministic models, stochastic models incorporate random events into their processes. Repeated simulation trials allow researchers to examine the distribution of possible outcomes rather than relying on a single realization.",
    takeaways: "The role of chance is particularly important during the early stages of an outbreak, when random events can determine whether transmission expands or dies out. Multiple simulation trials provide a more informative picture of expected outcomes and variability. Identical parameters and random seeds reproduce results in Epidemic Lab, while different seeds allow researchers to explore alternative outbreak trajectories.",
  },
  layers: {
    background: "Public health interventions can provide multiple *layers of protection* by targeting different aspects of disease transmission. Vaccination can reduce susceptibility to infection, masking can reduce exposure to infectious respiratory particles, social distancing reduces opportunities for infectious encounters, and isolation separates infectious individuals from others. Combining these strategies can provide additional protection when individual measures are insufficient.",
    takeaways: "Multiple layers of protection can reduce disease transmission by targeting different opportunities for infection. However, their combined effectiveness depends on the pathogen, intervention characteristics, population behavior, and implementation conditions.",
  },
}

function lesson(id: keyof typeof lessonWriting, title: string, objective: string, question: string, variable: string,
  dependent: string, predictedOutcome: string, control: Condition, test: Condition) {
  return {
    id, title, objective, question, variable, dependent, predictedOutcome, control, test,
    ...lessonWriting[id],
    references: [] as readonly { title: string; url: string }[],
    reflection: ['What did the two runs or groups show?', 'What does this experiment leave uncertain?'],
  }
}

export const chancePrimary = { initialInfectious: 1, transmissionProbability: 0.15 } as const

const unchanged = { label: 'Baseline', changes: {} }

export const layersResearch = {
  interpretation: 'Adding masking to social distancing reduced the average number of cumulative infections and peak simultaneous infections across 100 paired simulation trials. Although the outbreak lasted longer on average, fewer individuals became infected, and fewer were infectious simultaneously. These findings illustrate how complementary interventions can reduce transmission and potentially alleviate pressure on healthcare systems.',
  limitations: 'Implementing multiple interventions simultaneously can introduce resource constraints, coordination challenges, public resistance, and inequities in access and adherence. Epidemic Lab simplifies these complexities by representing interventions through fixed numerical parameters. Its results illustrate general transmission principles rather than predict the effectiveness of interventions against a specific disease.',
  reference: {
    setup: '180 people with 6 initially infectious, 40% transmission probability per encounter, and a 6-day infectious period. Both conditions used 25% contact reduction. Masking reduction changed from 0% to 30%. Vaccination and isolation were disabled.',
    outcomes: [
      ['Mean cumulative infections', '169.17', '153.17'],
      ['Mean peak simultaneous infections', '110.23', '78.92'],
      ['Mean population ever infected', '93.98%', '85.09%'],
      ['Mean outbreak duration', '23.72 days', '29.46 days'],
    ],
  },
}

export const lessons = [
  lesson('flatten', 'Flatten the Curve', 'Compare the height and timing of simulated outbreaks.',
    'How does reducing effective contacts change the peak number infectious at once?', 'Contact reduction',
    'Peak simultaneous infections and the active-infection curve', 'peak simultaneous infections', unchanged, { label: 'Fewer contacts', changes: { contactReduction: 0.45 } }),
  lesson('immunity', 'The Power of Immunity', 'Explore how vaccination coverage changes simulated outbreaks.',
    'How does higher vaccination coverage influence the percentage ever infected when vaccine effectiveness stays the same?', 'Vaccination coverage',
    'Population ever infected and its variation across trials', 'percentage ever infected', { label: 'Lower coverage', changes: { vaccinationCoverage: 0.2, vaccineEffectiveness: 0.8 } },
    { label: 'Higher coverage', changes: { vaccinationCoverage: 0.65, vaccineEffectiveness: 0.8 } }),
  lesson('timing', 'Race Against Time', 'Compare two timings for the same detection policy.',
    'How does the isolation delay change the number ever infected?', 'Isolation delay',
    'Cumulative infections and peak simultaneous infections', 'cumulative infections', { label: 'Longer delay', changes: { detectionProbability: 0.7, isolationDelayDays: 4 } },
    { label: 'Shorter delay', changes: { detectionProbability: 0.7, isolationDelayDays: 1 } }),
  lesson('crowding', 'The Crowded Community', 'Compare differently sized communities in the same simulation field.',
    'How does increasing population in a fixed area change the share ever infected?', 'Population size',
    'Percentage of each population ever infected', 'percentage ever infected', unchanged, { label: 'Larger population', changes: { population: 300, initialInfectious: 10 } }),
  lesson('chance', 'The Role of Chance', 'Compare individual outcomes and the spread of results across repeated trials.',
    'Starting with one infectious person, how much can the outbreak vary when only the random seed changes?', 'Random seed across trials',
    'Variation in cumulative infections across trials', 'cumulative infections', { label: 'Stochastic extinction setup', changes: chancePrimary },
    { label: 'Same settings, second single-run seed', changes: { ...chancePrimary, seed: 73 } }),
  lesson('layers', 'Layers of Protection', 'Compare a single intervention with a layered configuration.',
    'What changes when masking is added to the same contact reduction policy?', 'Masking reduction',
    'Population ever infected and peak simultaneous infections', 'percentage ever infected', { label: 'Contact reduction only', changes: { contactReduction: 0.25 } },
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
  const { population, initialInfectious, transmissionProbability, seed, ...interventions } = role === 'baseline' ? item.control.changes : item.test.changes
  return { ...starting, population: population ?? starting.population, initialInfectious: initialInfectious ?? starting.initialInfectious, transmissionProbability: transmissionProbability ?? starting.transmissionProbability, seed: seed ?? starting.seed,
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
    masterSeed: seed, trials: item.id === 'chance' ? 100 : 50, maxDays: 90,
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
    ? [`I expect ${metric} to vary widely across seeds, with some trials showing no secondary transmission.`,
      `I expect ${metric} to stay similar across seeds, with secondary transmission in most trials.`]
    : ['lower', 'higher', 'similar'].map((direction) =>
      `The ${metric} will be ${direction} in the test condition compared with the reference.`)
}
