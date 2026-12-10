# Epidemic Lab

Epidemic Lab is an interactive educational tool for exploring infectious disease transmission and public health interventions. It runs in the browser and uses simulated outbreak data for classroom investigations.

## Explore the lab

| Page | What you can do |
| --- | --- |
| Simulator | Set up and run a single outbreak, explore interventions, and save completed scenarios. |
| Compare | Compare curves, settings, and outcomes for two saved outbreak scenarios. |
| Experiment Lab | Repeat two configurations with paired seeds, examine variability, and export CSV results. |
| Guided Lessons | Work through six investigations from a hypothesis to an experiment and reflection. |
| The Science | Read the model mechanics, equations, statistical methods, limitations, and scientific bibliography. |

Saved scenarios, experiments, and lesson progress live in the browser profile and origin where they were created.

## Model and limitations

The stochastic, agent-based SIR model tracks each person as susceptible, infectious, or recovered. Agents move through a bounded field. Eligible encounters can transmit infection according to a seeded probability, so the same settings and seed reproduce a run. Vaccination, distancing, masking, and isolation affect different parts of that process.

The model uses a closed population, a fixed infectious period, and immunity through the end of each run. It omits latency, households, and real contact networks. Intervention settings are hypothetical teaching inputs. The simulation illustrates transmission principles and does not forecast actual outbreaks or healthcare demand.

## Local setup

Use **Node.js 24.24.0 LTS** and **pnpm 11.25.0**, the versions pinned in the Pages workflow. Install those versions before running these commands from the repository root.

```sh
pnpm install --frozen-lockfile
pnpm dev
pnpm test
pnpm run build
pnpm preview
```

Open the local URL printed by Vite. The app is served under `/epidemic-lab/`, and the production build is written to `dist`.

## GitHub Pages

1. In repository settings, select **Pages → Build and deployment → Source → GitHub Actions**.
2. After approving the release, push the reviewed commit to `main`. You can also dispatch **Deploy Epidemic Lab to GitHub Pages** manually from `main`. The workflow tests and builds the project before uploading `dist` and deploying it.
3. Open the deployment URL shown by GitHub Actions. Verify the `/epidemic-lab/` entry point and refresh a lesson hash link. Try a worker experiment, browser-local saving, and a CSV download over HTTPS.

The configured Vite base is `/epidemic-lab/`. Hash routes work on the static host without rewrite rules.

## Scientific references and research

- **The Science → Scientific references** contains the consolidated bibliography. Guided Lessons include inline citations and expandable source lists.
- [Research worksheet](RESEARCH_CONTENT.md) records the scientific content, source URLs, and reproducible reference experiments.
- [Research guide](RESEARCH_GUIDE.md) documents citation placement and optional supplementary work.
