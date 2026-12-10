# Epidemic Lab research guide

Use this inventory with the editable [research worksheet](RESEARCH_CONTENT.md). The current app has **six completed scientific citation lists, completed scientific writing, and seven verified reference experiments** and **one optional Experiment Lab placeholder**. Workspace, Compare, and Model have no explicit research blanks. Their entries below are optional supplements to existing copy, with exact code anchors for later integration.

- **Essential** means content needed to complete an existing Learn lesson for classroom use.
- **Optional** means a supplement you can add independently. It includes the existing empty Experiment Lab field and supplementary ideas for otherwise populated sections.
- **Citation placement** below identifies where a source is needed. Fill in the source details independently. Classroom inputs, current engine behavior, and values generated from your own runs can be attributed to the app or run.

## Workspace

**Essential** — No explicit research placeholders.

### Optional supplement · WS-1 · Reading the population field and outcomes

| Item | Research brief |
| --- | --- |
| **Page and section** | Workspace → Population field and Population over time → metric help |
| **Existing content** | The canvas legend identifies simulation states. Metric tooltips already explain active infections, cumulative infections, the peak, and outbreak duration. |
| **Exact source and field** | [src/App.tsx](src/App.tsx), `App()` → `Population field` legend. [src/simulation/OutbreakReadout.tsx](src/simulation/OutbreakReadout.tsx), the `Metric` components and their `explanation` props for Active infections, Cumulative infections, and New infections per day. An optional reading note would need a new field. |
| **Concepts** | Prevalence, incidence, cumulative infections, denominators, and time to peak. |
| **Research questions** | Which values describe a moment, which count new infections over a time window, and which accumulate over the run? How should initial cases and day boundaries be explained? |
| **Length** | 65–100 words. |
| **Simulation assumptions and limitations** | A closed population with fixed timesteps. Daily new infections exclude the initial cases. Vaccination and isolation annotations can overlap with SIR states. |
| **Where citations are needed** | Cite formal epidemiological definitions and any comparison with field surveillance. The calculation and display conventions can point to the app. |

## Compare

**Essential** — No explicit research placeholders.

### Optional supplement · CP-1 · Interpreting a two-run comparison

| Item | Research brief |
| --- | --- |
| **Page and section** | Compare → Outcomes, near the comparison note and parameter differences |
| **Existing content** | A note advises changing one setting and keeping the seed. It also cautions against using one comparison to establish effectiveness. |
| **Exact source and field** | [src/scenarios/CompareWorkspace.tsx](src/scenarios/CompareWorkspace.tsx), `CompareWorkspace()` → `p.compare-note` and the outcome-table explanation. This supplements populated inline copy. |
| **Concepts** | Controlled comparisons, absolute versus relative changes, percentage points, population normalization, and stochastic variability. |
| **Research questions** | When should students compare counts versus shares? Why is relative change undefined for a zero baseline? What can a matched-seed comparison of two completed runs support? |
| **Length** | 80–120 words. |
| **Simulation assumptions and limitations** | The axis is shared in simulated days. Each scenario retains its own denominator. One saved pair represents one realization per configuration. Matching seeds does not guarantee matching contacts under different settings. |
| **Where citations are needed** | Cite statistical definitions or pedagogical claims about matching. Cite empirical sources for any claim about an intervention outside the model. |

## Experiment Lab

**Essential** — No required research blank. The interface already provides metric explanations and a selection-bias note.

### Optional placeholder · EL-1 · Interpreting a repeated experiment

| Item | Research brief |
| --- | --- |
| **Page and section** | Experiment Lab → Completed experiment results → How to read these statistics |
| **Existing content** | An empty lesson string. It appears below the existing explanations only after it is populated. |
| **Exact source and field** | [src/experiments/education.ts](src/experiments/education.ts), `experimentEducation.lesson`, authored as one string. [src/experiments/ExperimentResults.tsx](src/experiments/ExperimentResults.tsx) renders it as a paragraph. |
| **Concepts** | Replication, paired differences, mean, median, sample standard deviation, percentile bands, confidence intervals, normalized outcomes, and selection bias. |
| **Research questions** | What does the spread across simulated runs show? How do matched seeds help and what do they leave unmatched? When is a percentage-point difference useful? How can excluding incomplete outbreaks affect the duration comparison? |
| **Length** | 120–180 words in one paragraph. |
| **Simulation assumptions and limitations** | Conditions share each trial seed. Percentile bands summarize variability across simulated outcomes by day. No-start trials contribute zero infections and are excluded from mean outbreak duration. Incomplete trials contribute infection outcomes observed up to the selected cap. Duration averages use completed outbreaks only. |
| **Where citations are needed** | Cite statistical definitions and methodological statements about pairing, percentile intervals, or selection bias. Attribute actual values and follow-up rules to the experiment or app. |

## Learn

### Completed writing and verified simulation evidence

Scientific background and takeaways are implemented for all six lessons. The Results step separates recorded outcomes from the verified examples. The worksheet records the approved text, full configurations, completion status, and reproduction protocol. The two Chance examples both demonstrate agreement within matched pairs and variation across seeds. Their settings differ in both initial infectious cases and transmission probability.

### Scientific citation mapping

All six lesson lists and The Science bibliography are populated. The stable IDs and approved URLs are in the [scientific bibliography](RESEARCH_CONTENT.md#scientific-bibliography). Individual citations appear next to the claim they support. Classroom simulation results remain original Epidemic Lab evidence.

| Location | Claims and references |
| --- | --- |
| flatten | [1](RESEARCH_CONTENT.md#ref-1), [2](RESEARCH_CONTENT.md#ref-2) contact reduction, epidemic peaks, and capacity context; [12](RESEARCH_CONTENT.md#ref-12) distancing and COVID-19 incidence |
| immunity | [3](RESEARCH_CONTENT.md#ref-3) herd immunity and indirect protection; [4](RESEARCH_CONTENT.md#ref-4) coverage; [5](RESEARCH_CONTENT.md#ref-5) effectiveness; [9](RESEARCH_CONTENT.md#ref-9) population mixing |
| timing | [1](RESEARCH_CONTENT.md#ref-1) isolation and quarantine; [6](RESEARCH_CONTENT.md#ref-6) timing and presymptomatic or asymptomatic transmission; [7](RESEARCH_CONTENT.md#ref-7) adherence and employment barriers |
| crowding | [8](RESEARCH_CONTENT.md#ref-8) density and contact rates; [9](RESEARCH_CONTENT.md#ref-9) mixing and setting; [10](RESEARCH_CONTENT.md#ref-10) household crowding and housing-related risks |
| chance | [9](RESEARCH_CONTENT.md#ref-9), [11](RESEARCH_CONTENT.md#ref-11) stochastic modeling and trial variability; [9](RESEARCH_CONTENT.md#ref-9) early stochastic effects |
| layers | [1](RESEARCH_CONTENT.md#ref-1) layered measures; [2](RESEARCH_CONTENT.md#ref-2), [12](RESEARCH_CONTENT.md#ref-12) intervention evidence; [5](RESEARCH_CONTENT.md#ref-5) vaccine protection; [6](RESEARCH_CONTENT.md#ref-6) isolation; [7](RESEARCH_CONTENT.md#ref-7) adherence barriers |
| The Science | [13](RESEARCH_CONTENT.md#ref-13) historical modeling; [14](RESEARCH_CONTENT.md#ref-14) SIR and agent-based models; [9](RESEARCH_CONTENT.md#ref-9), [11](RESEARCH_CONTENT.md#ref-11) stochastic models; [15](RESEARCH_CONTENT.md#ref-15) agent-based uses and limitations; [5](RESEARCH_CONTENT.md#ref-5), [6](RESEARCH_CONTENT.md#ref-6) intervention context |

### Active Chance preset

Experiment B is the primary guided setup. Both conditions start with one infectious person among 180, use a 15% transmission probability per eligible encounter and a six-day infectious period, and have all interventions disabled. The guided batch uses 100 trial pairs, master seed 42, and a 90-day follow-up. Reference and Test share the seed within each pair. Single-run comparisons use seeds 42 and 73.

Experiment A remains a supplementary reproducibility example. Earlier guided evidence is shown under its original six-case, 40% configuration. Existing notes, step access, and completion status carry forward. The lesson records new Experiment B outcomes separately.

### Optional supplement · LN-1 · A follow-up reflection prompt

| Item | Research brief |
| --- | --- |
| **Page and section** | Learn → Reflection, within each guided lesson |
| **Existing content** | Two shared questions prompt students to describe their results and state what remains uncertain. |
| **Exact source and field** | [src/learn/content.ts](src/learn/content.ts), `lesson().reflection` for each `lessons` entry. [src/learn/LearnWorkspace.tsx](src/learn/LearnWorkspace.tsx) renders the prompts. |
| **Concepts** | Replication, sensitivity to assumptions, counterfactual comparisons, and interpretation of discrepant runs. |
| **Research questions** | What additional comparison would help distinguish two plausible interpretations? Which variable or assumption would you change next, and which would you keep fixed? |
| **Length** | One optional question per lesson, up to 35 words each. |
| **Simulation assumptions and limitations** | The next comparison should use controls available in the app or clearly identify where another model would be necessary. |
| **Where citations are needed** | Cite an external claim or method if the question embeds one. A question that asks students to reason from their own run needs no scientific citation. |

## Model

**Essential** — No explicit research placeholders. The page already contains model explanations, assumptions, and a populated reference list.

### Optional supplement · MD-1 · Where the model applies

| Item | Research brief |
| --- | --- |
| **Page and section** | Model → Assumptions and limitations, with any supporting citations in Scientific references |
| **Existing content** | The page describes SIR states, finite-step encounters, intervention mechanics, repeated trials, and current limitations. The Scientific references section already has entries. |
| **Exact source and field** | [src/model/ModelPage.tsx](src/model/ModelPage.tsx), `ModelPage()` → section with heading `model-limitations` and reference list under `model-references`. A new paragraph or extended reference list would supplement existing inline JSX. |
| **Concepts** | Agent-based versus compartmental modeling, model calibration and validation, structural assumptions, and application limits. |
| **Research questions** | Which questions is this teaching model suited to explore? What kinds of data and validation would be required to apply a model to an actual outbreak? How do assumptions about movement, latency, or mixing limit the scope? |
| **Length** | 100–150 words and any independently verified references the explanation uses. |
| **Simulation assumptions and limitations** | Closed population, proximity-based contacts, fixed infectious periods, immunity through the run, hypothetical effect sizes, and no explicit latent state or household network. |
| **Where citations are needed** | Cite general statements about modeling methods or empirical validation where they appear. Point descriptions of this implementation to its documented mechanics. |

## Submission checklist

- Keep preset inputs, app-generated results, and scientific findings distinguishable.
- For Learn, identify each submission by lesson ID and field. Record the claim or definition each reference supports.
- Keep takeaways applicable across seeds. Record any example simulation result with the settings and seed needed to reproduce it.
- Verify the final text against the app's observable output before handing it off for website integration.
