import { DEFAULT_INTERVENTIONS } from '../simulation/engine.ts'
import type { ScenarioSettings } from '../scenarios/scenarios.ts'
import type { ExperimentInput } from '../experiments/runner.ts'

type InterventionKey = keyof typeof DEFAULT_INTERVENTIONS
type Variable = InterventionKey | 'population' | 'initialInfectious' | 'transmissionProbability' | 'seed'
type Condition = { label: string; changes: Partial<Record<Variable, number>> }

const lessonWriting = {
  flatten: {
    background: "Reducing contact between individuals limits opportunities for transmission, which can help *flatten the curve* and ease pressure on health services.[1] Brauner and colleagues estimated changes in COVID-19 transmission associated with government measures that limited contacts.[2] Talic and colleagues found an association between physical distancing and reduced COVID-19 incidence, with substantial variation across studies.[12]",
    takeaways: "Flattening the curve can lower or delay the outbreak peak.[1] A lower peak can ease pressure on healthcare services. Whether demand stays within capacity depends on the resources available. Outbreak duration can vary, so compare it alongside cumulative infections and peak simultaneous infections.",
  },
  immunity: {
    background: "Vaccination coverage is the proportion of a target population that has been vaccinated.[4] Real-world vaccine effectiveness measures how much vaccination reduces the risk of a specified outcome under real-world conditions.[5] With enough immunity, sustained transmission can become difficult. This is one meaning of *herd immunity*. Unvaccinated people can benefit indirectly through reduced exposure even before that threshold is reached.[3]",
    takeaways: "Vaccination coverage and population immunity describe different things. Protection depends on vaccine effectiveness, the pathogen, and how people mix.[3][5][9] Epidemic Lab represents vaccine protection as a reduction in infection probability per eligible encounter. The lesson compares two coverage levels and cannot establish a herd immunity threshold.",
  },
  timing: {
    background: "Controlling an outbreak can be a *race against time*. Isolation separates infectious individuals from others. Quarantine restricts the movement of people who have been exposed and are not known to be infected.[1] Early isolation can prevent some opportunities for onward transmission. Its impact depends in part on how much transmission occurs before symptoms or detection.[6]",
    takeaways: "Some transmission can occur before symptoms or without symptoms, limiting what symptom-based detection can prevent.[6] UK survey data linked lower adherence to financial hardship and working in a key sector.[7] In Epidemic Lab, the isolation delay starts at infection. Changing the delay changes contact opportunities while the infectious period stays fixed.",
  },
  crowding: {
    background: "In a *crowded community*, higher density can create more opportunities for infectious encounters, but the relationship between density and contact rate can vary and need not be linear.[8] Transmission also depends on who mixes with whom and the setting in which contacts occur.[9] Comparing percentages lets us evaluate proportional outbreak impact across populations of different sizes.",
    takeaways: "Population density alone does not determine outbreak severity. Contact patterns can differ between communities of similar density.[8][9] Household crowding is a housing condition associated with health risks, including some infectious diseases.[10] In this experiment, compare the proportion affected in each population.",
  },
  chance: {
    background: "Outbreaks with identical epidemiological parameters can have different outcomes due to *stochasticity*, or randomness.[9][11] Stochastic models use random draws for events such as transmission. Repeated trials show a distribution of possible outcomes under a fixed configuration.[11]",
    takeaways: "Chance can be especially important early in an outbreak, when transmission may expand or die out.[9] In Epidemic Lab, the same settings and seed reproduce the same sequence of random events. Different seeds explore alternative trajectories within the same stochastic model.",
  },
  layers: {
    background: "Public health measures can provide multiple *layers of protection* by targeting different opportunities for transmission.[1] Vaccination can reduce susceptibility to infection.[5] Masks can reduce exposure to infectious respiratory particles, distancing can reduce opportunities for contact, and isolation separates infectious individuals from others.[1][6] Studies of COVID-19 measures have estimated changes in transmission associated with different interventions.[2] A systematic review found associations between masking or distancing and reduced COVID-19 incidence, with substantial variation across studies.[12]",
    takeaways: "The benefit of layering interventions depends on the pathogen, the measures used, and how they are implemented.[1][2][12] This experiment estimates the incremental effect of adding masking under one fixed distancing policy. It does not establish synergy.",
  },
}

function lesson(id: keyof typeof lessonWriting, title: string, objective: string, question: string, variable: string,
  dependent: string, predictedOutcome: string, control: Condition, test: Condition) {
  return {
    id, title, objective, question, variable, dependent, predictedOutcome, control, test,
    ...lessonWriting[id],
    reflection: ['What did the two runs or groups show?', 'What does this experiment leave uncertain?'],
  }
}

export const chancePrimary = { initialInfectious: 1, transmissionProbability: 0.15 } as const

const unchanged = { label: 'Baseline', changes: {} }

export const layersResearch = {
  interpretation: 'Adding masking to social distancing reduced the average number of cumulative infections and peak simultaneous infections across 100 paired simulation trials. Although the outbreak lasted longer on average, fewer individuals became infected, and fewer were infectious simultaneously. These findings illustrate how complementary interventions can reduce transmission and potentially alleviate pressure on healthcare systems.',
  limitations: "Layered measures require planning and coordination.[1] Financial hardship and work obligations can make isolation harder to follow.[7] Epidemic Lab represents interventions with fixed numerical parameters. Its results illustrate transmission principles rather than predict the effectiveness of interventions against a specific disease.",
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
