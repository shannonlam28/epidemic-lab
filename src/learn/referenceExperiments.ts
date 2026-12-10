import { layersResearch, type Lesson } from './content'

interface ReferenceExperiment {
  title: string
  setup: string
  columns: readonly string[]
  outcomes: readonly (readonly string[])[]
  interpretation: string
  caveat?: string
}

export const referenceProtocol = '100 paired trials, master seed 42, and 90 days of follow-up. All trials completed in both conditions.'

export const referenceExperiments: Record<Lesson['id'], readonly ReferenceExperiment[]> = {
  flatten: [
    {
      title: "Reference experiment",
      setup: "180 people, 6 initially infectious, 40% transmission probability per eligible encounter, and a 6-day infectious period. Distancing contact reduction: 0% → 45%.",
      columns: ["Reference", "Test"],
      outcomes: [["Mean cumulative infections", "175.16", "154.95"], ["Mean peak simultaneous infections", "132.71", "83.27"], ["Mean outbreak duration", "19.76 days", "28.34 days"]],
      interpretation: "Reduced contact opportunities lowered the outbreak peak and cumulative infections while prolonging average outbreak duration. A lower peak can reduce potential healthcare pressure. Healthcare capacity is outside this model.",
    },
  ],
  immunity: [
    {
      title: "Reference experiment",
      setup: "180 people, 6 initially infectious, 40% transmission probability per eligible encounter, and a 6-day infectious period. Vaccination coverage among initially susceptible people: 20% → 65%. Vaccine effectiveness against infection per eligible encounter: 80% in both conditions.",
      columns: ["Reference", "Test"],
      outcomes: [["Mean cumulative infections", "160.13", "108.57"], ["Mean peak simultaneous infections", "108.66", "49.75"], ["Mean population ever infected", "88.96%", "60.32%"], ["Mean outbreak duration", "22.77 days", "31.90 days"]],
      interpretation: "Increasing vaccination coverage reduced outbreak intensity and cumulative infections. Coverage measures who receives vaccination, while population immunity depends on how much protection people have. This experiment does not establish a herd immunity threshold or directly quantify indirect protection among unvaccinated individuals.",
    },
  ],
  timing: [
    {
      title: "Reference experiment",
      setup: "180 people, 6 initially infectious, 40% transmission probability per eligible encounter, and a 6-day infectious period. Isolation delay from infection: 4 days → 1 day. Detection probability: 70% in both conditions.",
      columns: ["Reference", "Test"],
      outcomes: [["Mean cumulative infections", "167.68", "123.31"], ["Mean peak simultaneous infections", "123.99", "67.21"], ["Mean population ever infected", "93.16%", "68.51%"], ["Mean outbreak duration", "20.67 days", "27.41 days"]],
      interpretation: "Earlier isolation reduces opportunities for onward transmission without shortening an individual’s infectious period.",
    },
  ],
  crowding: [
    {
      title: "Reference experiment",
      setup: "Population: 180 → 300. Initial infectious cases: 6 → 10, or 3.33% in both conditions. Simulation field size was unchanged. Both conditions used 40% transmission probability, a 6-day infectious period, and no interventions.",
      columns: ["Reference", "Test"],
      outcomes: [["Mean population ever infected", "97.31%", "99.80%"], ["Mean peak simultaneous infections (% of population)", "73.73%", "96.36%"], ["Mean outbreak duration", "19.76 days", "14.56 days"]],
      interpretation: "In this fixed simulation field, the denser condition had a higher share ever infected, a higher peak infectious share, and a shorter outbreak. Compare shares within each population. Real-world contact rates also depend on how people interact.",
    },
  ],
  chance: [
    {
      title: "Experiment B — Stochastic extinction (primary configuration)",
      setup: "180 people, 1 initially infectious, 15% transmission probability per eligible encounter, and a 6-day infectious period. Both conditions used identical settings. All interventions were disabled.",
      columns: ["Cumulative infections"],
      outcomes: [["Mean", "71.69"], ["Median", "101.5"], ["Sample standard deviation", "56.36"], ["Minimum", "1"], ["Maximum", "141"], ["5th percentile", "1"], ["95th percentile", "136.15"]],
      interpretation: "Across seeds, outcomes ranged from no secondary transmission to 141 cumulative infections. Identical outcomes within each pair demonstrate seeded reproducibility, while the spread across pairs demonstrates stochasticity. Both initial infectious cases and transmission probability differ from Experiment A.",
    },
    {
      title: "Experiment A — Reproducibility (supplementary example)",
      setup: "180 people, 6 initially infectious, 40% transmission probability per eligible encounter, and a 6-day infectious period. Both conditions use the same settings and each pair shares a seed.",
      columns: ["Cumulative infections"],
      outcomes: [["Mean", "175.16"], ["Median", "176"], ["Sample standard deviation", "3.56"], ["Minimum", "160"], ["Maximum", "180"], ["5th percentile", "169"], ["95th percentile", "179"]],
      interpretation: "All paired outcomes matched. This demonstrates seeded reproducibility. The spread across distinct trial seeds demonstrates stochasticity.",
    },
  ],
  layers: [{
    title: 'Reference experiment',
    setup: layersResearch.reference.setup,
    columns: ['Distancing only', 'Distancing and masking'],
    outcomes: layersResearch.reference.outcomes,
    interpretation: layersResearch.interpretation,
    caveat: 'The model tracks infections. It does not estimate healthcare demand. This comparison measures the change from adding masking under one distancing policy. Estimating an interaction would also require masking-only and neither-intervention conditions.',
  }],
}
