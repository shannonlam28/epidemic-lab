# Epidemic Lab research guide

Use this inventory with the editable [research worksheet](RESEARCH_CONTENT.md). The current app has **18 essential lesson placeholders** and **one optional Experiment Lab placeholder**. Workspace, Compare, and Model have no explicit research blanks. Their entries below are optional supplements to existing copy, with exact code anchors for later integration.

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

### Essential placeholders

All three fields per lesson live in [src/learn/content.ts](src/learn/content.ts) and currently come from shared defaults in `lesson()`. The IDs below identify individual `lessons` entries. Supply separate text by lesson ID so each lesson can receive its own content. [src/learn/LearnWorkspace.tsx](src/learn/LearnWorkspace.tsx) renders `background` in Question, `references` in Question → Scientific references, and `takeaways` in Reflection → Key takeaways. Each reference entry takes a `title` and `url`.

Existing objectives, hypotheses, and reflection prompts are populated. Keep the authoring separate from student responses and simulation outcomes.

### Flatten the Curve

Source: [src/learn/content.ts](src/learn/content.ts), `lessons` entry `flatten`. The test sets contact reduction to 45%. The other preset settings match the reference.

| Section and field | Existing content and purpose | Concepts to research independently | Research questions | Suggested length | Simulation assumptions and limitations | Where citations are needed |
| --- | --- | --- | --- | --- | --- | --- |
| Learn → Question · `flatten.background` | Visible background research placeholder. Introduce what students should look for in the curves. | Effective contacts, concurrent infectious prevalence, incidence, peak height, time to peak, and how these differ from total infections. | What does a snapshot of active infections measure? How does a reduction in effective contacts enter this experiment? | 100–140 words | Contact reduction skips a share of new encounters. The active-infection curve reports how many people are infectious at a given time. | Cite epidemiological definitions and any general claim about contact reduction. |
| Learn → Reflection → Key takeaways · `flatten.takeaways` | Visible key-takeaways research placeholder. Help students interpret changes in curve shape and timing after they run both conditions. | How peak height, peak timing, and cumulative infections can describe different aspects of an outbreak. How to interpret ties and stochastic variation. | Did the observed peak height, time to peak, and total infections move together? How should students interpret a tied peak? | 60–100 words | Learn's individual-run time to peak is the first simulated day at the maximum. The Experiment Lab mean curve summarizes trials by day. Distinguish its peak from the peaks of individual runs. | Link real-world claims to references. Treat the first-maximum rule and the observed values as app facts. |
| Learn → Question → Scientific references · `flatten.references` | Empty reference list with a visible fallback. Give students sources for the terms and interpretation used in the lesson. | Definitions of prevalence and incidence, outbreak curves, and contact reduction in epidemic models. | Which sources distinguish prevalence from incidence? Which support any general claim about contact reduction? | 2–3 entries, one display title and URL each | Use references suited to the claims they support, especially when a source describes incident case counts or hospital demand instead of concurrent infectious counts. | Attach sources to the specific definitions or claims in the background and takeaways. |

### The Power of Immunity

Source: [src/learn/content.ts](src/learn/content.ts), `lessons` entry `immunity`. Coverage is 20% versus 65% among initially susceptible people. Both conditions set vaccine effectiveness against infection to 80%.

| Section and field | Existing content and purpose | Concepts to research independently | Research questions | Suggested length | Simulation assumptions and limitations | Where citations are needed |
| --- | --- | --- | --- | --- | --- | --- |
| Learn → Question · `immunity.background` | Visible background research placeholder. Explain what changes between the conditions and what students measure. | Vaccination coverage, vaccine effectiveness against infection, breakthrough infection, direct protection, and possible indirect effects. | What denominator defines coverage here? What outcome does effectiveness describe, and how can a breakthrough occur? | 110–150 words | A seeded share of initially susceptible people receives vaccination at day zero. Vaccination reduces per-encounter infection probability for recipients. Coverage excludes the initial infectious cases. | Cite definitions of coverage, effectiveness, and breakthrough infection. Cite any claim about indirect effects. |
| Learn → Reflection → Key takeaways · `immunity.takeaways` | Visible key-takeaways research placeholder. Help students interpret the share ever infected and how much it varies across trials. | Attack proportion, variation across trials, interpretation of a coverage comparison, and the evidence required to assess an immunity threshold. | What can two coverage settings show in this model? What evidence would be needed to support a threshold claim? | 65–100 words | Both conditions use the same hypothetical effectiveness. Partial protection permits breakthroughs. The lesson compares two coverage settings within one model. | Cite threshold concepts or findings about indirect protection if used. Use run output for the actual results. |
| Learn → Question → Scientific references · `immunity.references` | Empty reference list with a visible fallback. Support definitions of coverage, vaccine effectiveness, and protection. | Measurement of coverage and effectiveness against infection, evidence on direct and indirect protection, and assumptions behind threshold concepts if discussed. | What population, endpoint, and conditions apply to each source’s estimate or definition? | 2–4 entries, one display title and URL each | Match any effectiveness claim to the endpoint and context studied. Treat the specified percentages as model inputs. | Place citations beside statements about effectiveness, direct or indirect protection, and thresholds. |

### Race Against Time

Source: [src/learn/content.ts](src/learn/content.ts), `lessons` entry `timing`. Both conditions use 70% detection. The reference isolates detected cases after four simulated days and the test after one.

| Section and field | Existing content and purpose | Concepts to research independently | Research questions | Suggested length | Simulation assumptions and limitations | Where citations are needed |
| --- | --- | --- | --- | --- | --- | --- |
| Learn → Question · `timing.background` | Visible background research placeholder. Introduce why the timing of isolation is a separate experimental variable from detection. | Detection, isolation, time from infection to effective isolation, opportunities for transmission before isolation, and the distinction between isolation and quarantine. | What is the difference between being detected and entering effective isolation? How does the delay’s starting point affect the comparison? | 100–140 words | Detection is sampled once per infectious case. Delay is measured from infection. Isolation prevents all effective contacts until recovery. | Cite definitions of isolation and quarantine and any evidence about when transmission occurs. |
| Learn → Reflection → Key takeaways · `timing.takeaways` | Visible key-takeaways research placeholder. Guide interpretation of cumulative infections and the concurrent infectious peak. | How to interpret a comparison with detection fixed, how transmission timing affects interpretation, and what implementation limits matter in practice. | Which outcome changes under each delay with detection fixed? Which assumptions limit transfer to a real program? | 60–100 words | The model has a fixed infectious period and no explicit symptom-onset or testing process. The completed experiment varies delay while holding detection probability fixed. | Cite claims about real-world timing, testing, or adherence. Report app observations as simulation results. |
| Learn → Question → Scientific references · `timing.references` | Empty reference list with a visible fallback. Give context for isolation terminology and timing assumptions. | Definitions of case isolation, links between transmission timing and detection, and models or studies of delayed isolation. | Does each source measure time from infection, symptom onset, or a test? Which claims can it support? | 2–3 entries, one display title and URL each | Check each source's timing reference point, such as infection, symptom onset, or test confirmation, before applying its findings. | Place citations next to timing definitions and empirical claims in the lesson text. |

### The Crowded Community

Source: [src/learn/content.ts](src/learn/content.ts), `lessons` entry `crowding`. The reference has 180 people with six initially infectious. The test has 300 people with ten initially infectious. Field area and initial infectious proportion are held constant.

| Section and field | Existing content and purpose | Concepts to research independently | Research questions | Suggested length | Simulation assumptions and limitations | Where citations are needed |
| --- | --- | --- | --- | --- | --- | --- |
| Learn → Question · `crowding.background` | Visible background research placeholder. Explain what the density comparison changes and why the outcome is expressed as a share. | Population size versus density, proximity-based mixing, how contact rates can depend on density, and why denominators matter. | How does increasing population in a fixed field change density? What is being held equal by changing both initial counts? | 105–145 words | The same bounded field, movement rule, and contact radius apply to both conditions. Initial infectious counts differ to preserve the same starting proportion. | Cite density and contact-mixing concepts if used. The fixed field and counts are preset details. |
| Learn → Reflection → Key takeaways · `crowding.takeaways` | Visible key-takeaways research placeholder. Help students compare the percentage ever infected and identify what the experiment holds constant. | Normalized outcomes, contact opportunities, and limits to transferring a simulated density comparison to communities with different contact patterns. | Why compare the percentage ever infected? What aspects of real contact networks could change that interpretation? | 60–100 words | Use the percentage of each population ever infected as the primary comparison. The field has no households or structured social contacts. Earlier runs with six initial cases in both groups come from a different preset. | Cite claims about transfer to real settings or contact patterns. The fractions observed in the runs need no external citation. |
| Learn → Question → Scientific references · `crowding.references` | Empty reference list with a visible fallback. Support distinctions between density, contact frequency, and outcome proportions. | Density- and frequency-dependent mixing, contacts in spatial or agent-based models, and selection of denominators in epidemiology. | Does the source measure physical density, contact rates, or household crowding? Is its outcome comparable? | 2–3 entries, one display title and URL each | Note whether a source measures physical density, household crowding, or a contact rate. Different measures can support different claims. | Match citations to each use of density, contact behavior, or normalized outcomes. |

### The Role of Chance

Source: [src/learn/content.ts](src/learn/content.ts), `lessons` entry `chance`. The two single runs use seeds 42 and 73. The repeated experiment uses identical settings in both conditions and matches the seed within each pair.

| Section and field | Existing content and purpose | Concepts to research independently | Research questions | Suggested length | Simulation assumptions and limitations | Where citations are needed |
| --- | --- | --- | --- | --- | --- | --- |
| Learn → Question · `chance.background` | Visible background research placeholder. Explain why the same configuration can yield a range of outcomes and why a seed is useful. | Stochastic simulations, pseudorandom seeds, reproducibility, chance variation, and early extinction. | What does a seed reproduce? Why can runs with different seeds differ even when the configuration stays fixed? | 100–140 words | A fixed seed reproduces the run under the same settings. In paired trials, the two conditions use the same seed, and the seed changes across pairs. | Cite general explanations of stochastic modeling and early extinction if discussed. Describe engine behavior as an app fact. |
| Learn → Reflection → Key takeaways · `chance.takeaways` | Visible key-takeaways research placeholder. Help students interpret both a single pair and the distribution across many seeds. | Within-pair agreement under identical settings, variation across seeds, spread summaries, and limits of inference from a single run. | How does agreement within a matched pair differ from variability across seeds? What does a single run leave uncertain? | 65–100 words | Focus on spread **across seeds**. Identical configurations with the same seed produce the same result within a pair. Variation in this model differs from uncertainty about real-world outcomes. | Cite methodological claims about replication or real-world inference. Label observed spread as a simulation result. |
| Learn → Question → Scientific references · `chance.references` | Empty reference list with a visible fallback. Provide support for the lesson's treatment of stochastic variation and repeatability. | Stochastic epidemic models, simulation replication, reproducible seeds, and interpretation of outcome distributions. | Which sources distinguish simulation variability, uncertainty about inputs, and uncertainty about a real outbreak? | 2–3 entries, one display title and URL each | Check whether a source addresses variability inside a specified model, uncertainty about its inputs, or inference about real outbreaks. | Place sources beside the distinction they support in the background or takeaways. |

### Layers of Protection

Source: [src/learn/content.ts](src/learn/content.ts), `lessons` entry `layers`. Both conditions use 25% contact reduction. The test adds a 30% reduction in transmission probability per eligible encounter through the masking parameter.

| Section and field | Existing content and purpose | Concepts to research independently | Research questions | Suggested length | Simulation assumptions and limitations | Where citations are needed |
| --- | --- | --- | --- | --- | --- | --- |
| Learn → Question · `layers.background` | Visible background research placeholder. Explain the two points at which controls act in this experiment. | Layered interventions, effective contact opportunities, per-encounter transmission risk, and distinctions between additive and multiplicative effects. | Which control changes the number of eligible encounters, and which changes what happens during an eligible encounter? | 100–145 words | Distancing can filter out encounters. The masking parameter reduces the probability of transmission at each remaining eligible encounter. Both parameters represent hypothetical effects. | Cite externally sourced descriptions of intervention mechanisms or effectiveness. Identify the rules here as model assumptions. |
| Learn → Reflection → Key takeaways · `layers.takeaways` | Visible key-takeaways research placeholder. Help students interpret what adding masking changes within the fixed distancing policy. | Incremental effects, interaction between interventions, comparison of peak and total infections, and what a two-condition design can test. | What does adding masking to a fixed distancing policy test? What additional arms would support a separate interaction question? | 65–100 words | The reference already includes distancing. There is no masking-only condition in this lesson. Avoid treating the two selected percentages as a combined real-world effectiveness estimate. | Cite methodological claims about interaction and any general claim about layered controls. |
| Learn → Question → Scientific references · `layers.references` | Empty reference list with a visible fallback. Support discussion of contact reduction, per-encounter protection, and combinations of controls. | Intervention mechanisms, modeling of layered controls, and evidence sources appropriate to any real-world claim. | Which sources cover contact reduction, per-encounter protection, or their combination? What behavior assumptions do they use? | 2–4 entries, one display title and URL each | Keep the implemented mechanics distinct from mechanisms, settings, or adherence assumptions in the sources. | Connect each reference to a mechanism or empirical claim and identify the context it covers. |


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
