interface Reference {
  id: number
  author: string
  title: string
  venue: string
  url: string
}

export const bibliography: readonly Reference[] = [
  {
    id: 1,
    author: "Qualls N, et al. (2017)",
    title: "Community Mitigation Guidelines to Prevent Pandemic Influenza — United States, 2017",
    venue: "MMWR Recommendations and Reports, 66(1), 1–34",
    url: "https://www.cdc.gov/mmwr/volumes/66/rr/rr6601a1.htm",
  },
  {
    id: 2,
    author: "Brauner JM, et al. (2021)",
    title: "Inferring the effectiveness of government interventions against COVID-19",
    venue: "Science, 371(6531), eabd9338",
    url: "https://doi.org/10.1126/science.abd9338",
  },
  {
    id: 3,
    author: "Fine P, Eames K, Heymann DL. (2011)",
    title: "“Herd immunity”: a rough guide",
    venue: "Clinical Infectious Diseases, 52(7), 911–916",
    url: "https://doi.org/10.1093/cid/cir007",
  },
  {
    id: 4,
    author: "World Health Organization (2026)",
    title: "Immunization coverage",
    venue: "WHO fact sheet, updated 15 July 2026",
    url: "https://www.who.int/news-room/fact-sheets/detail/immunization-coverage/",
  },
  {
    id: 5,
    author: "World Health Organization (2025)",
    title: "Vaccine efficacy, effectiveness and protection",
    venue: "WHO Vaccines Explained",
    url: "https://www.who.int/news-room/feature-stories/detail/vaccine-efficacy-effectiveness-and-protection",
  },
  {
    id: 6,
    author: "Fraser C, Riley S, Anderson RM, Ferguson NM. (2004)",
    title: "Factors that make an infectious disease outbreak controllable",
    venue: "Proceedings of the National Academy of Sciences, 101(16), 6146–6151",
    url: "https://doi.org/10.1073/pnas.0307506101",
  },
  {
    id: 7,
    author: "Smith LE, et al. (2021)",
    title: "Adherence to the test, trace, and isolate system in the UK: results from 37 nationally representative surveys",
    venue: "BMJ, 372, n608",
    url: "https://doi.org/10.1136/bmj.n608",
  },
  {
    id: 8,
    author: "Hu H, Nigmatulina K, Eckhoff P. (2013)",
    title: "The scaling of contact rates with population density for the infectious disease models",
    venue: "Mathematical Biosciences, 244(2), 125–134",
    url: "https://doi.org/10.1016/j.mbs.2013.04.013",
  },
  {
    id: 9,
    author: "Grassly NC, Fraser C. (2008)",
    title: "Mathematical models of infectious disease transmission",
    venue: "Nature Reviews Microbiology, 6, 477–487",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC7097581/",
  },
  {
    id: 10,
    author: "World Health Organization (2018)",
    title: "Household crowding",
    venue: "WHO Housing and Health Guidelines, chapter 3",
    url: "https://www.ncbi.nlm.nih.gov/books/NBK535289/",
  },
  {
    id: 11,
    author: "Britton T. (2010)",
    title: "Stochastic epidemic models: a survey",
    venue: "Mathematical Biosciences, 225(1), 24–35",
    url: "https://doi.org/10.1016/j.mbs.2010.01.006",
  },
  {
    id: 12,
    author: "Talic S, et al. (2021)",
    title: "Effectiveness of public health measures in reducing the incidence of covid-19, SARS-CoV-2 transmission, and covid-19 mortality: systematic review and meta-analysis",
    venue: "BMJ, 375, e068302",
    url: "https://doi.org/10.1136/bmj-2021-068302",
  },
  {
    id: 13,
    author: "Kermack WO, McKendrick AG. (1927)",
    title: "A contribution to the mathematical theory of epidemics",
    venue: "Proceedings of the Royal Society A, 115(772), 700–721",
    url: "https://doi.org/10.1098/rspa.1927.0118",
  },
  {
    id: 14,
    author: "Centers for Disease Control and Prevention (2025)",
    title: "Infectious disease transmission models",
    venue: "Center for Forecasting and Outbreak Analytics",
    url: "https://www.cdc.gov/cfa-modeling-and-forecasting/about/explainer-transmission-models.html",
  },
  {
    id: 15,
    author: "Steinhöfel KK, Heslop D, MacIntyre CR. (2025)",
    title: "Agent-Based Models of Virus Infection",
    venue: "Current Clinical Microbiology Reports, 12, Article 2",
    url: "https://doi.org/10.1007/s40588-024-00238-5",
  },
]

export function citationIds(...texts: string[]): number[] {
  return [...new Set(texts.flatMap((text) =>
    Array.from(text.matchAll(/\[(\d+)\]/g), ([, id]) => Number(id))))].sort((a, b) => a - b)
}
