import { lazy, Suspense, useState } from 'react'
import { SettingSlider } from './SettingSlider'
import { InterventionControls } from './simulation/InterventionControls'
import { PopulationCanvas } from './simulation/PopulationCanvas'
import { DEFAULT_INTERVENTIONS, STEPS_PER_DAY, type SimulationConfig } from './simulation/engine'
import { useSimulation } from './simulation/useSimulation'

const OutbreakReadout = lazy(() => import('./simulation/OutbreakReadout'))

const defaults: SimulationConfig = {
  population: 180,
  initialInfectious: 6,
  transmissionProbability: 0.4,
  infectiousDays: 6,
  seed: 42,
}

export function App() {
  const [setup, setSetup] = useState(defaults)
  const [seedText, setSeedText] = useState(String(defaults.seed))
  const { snapshot, history, metrics, ended, hasOutbreak, running, setRunning, speed, setSpeed, reset } = useSimulation(defaults)
  const { counts, interventionCounts, tick } = snapshot
  const interventions = { ...DEFAULT_INTERVENTIONS, ...setup.interventions }
  const seedValid = /^\d+$/.test(seedText) && Number(seedText) <= 0xffffffff

  function updateSetup(changes: Partial<SimulationConfig>) {
    const next = { ...setup, ...changes }
    next.initialInfectious = Math.min(next.initialInfectious, next.population)
    setSetup(next)
    reset(next)
  }

  return (
    <>
      <header className="site-header">
        <div className="shell flex items-center justify-between gap-4">
          <a className="brand" href="#workspace"><span aria-hidden="true">✳</span> Epidemic Lab</a>
          <nav aria-label="Main navigation" className="flex gap-5">
            <a href="#workspace">Workspace</a>
            <a href="#model">Model</a>
          </nav>
        </div>
      </header>

      <main id="workspace" className="shell">
        <section className="intro" aria-labelledby="page-title">
          <p className="eyebrow">Virology &amp; public health</p>
          <h1 id="page-title">Epidemic Lab</h1>
          <p>Watch an outbreak unfold as individuals move, meet, and recover.</p>
        </section>

        <div className="lab-grid">
          <section className="panel" aria-labelledby="field-title">
            <div className="panel-heading">
              <h2 id="field-title">Population field</h2>
              <div className="field-status">
                <span role="status" className={ended ? 'outbreak-ended' : 'outbreak-status'}>
                  {ended ? 'Outbreak ended' : !hasOutbreak ? 'No initial infections' : ''}
                </span>
                <span className="day">Day <strong>{(tick / STEPS_PER_DAY).toFixed(1)}</strong></span>
              </div>
            </div>
            <div className="field">
              <PopulationCanvas snapshot={snapshot} />
            </div>
            <dl className="legend flex flex-wrap gap-x-7 gap-y-2">
              <div><dt><span className="dot susceptible" />Susceptible</dt><dd>{counts.susceptible}</dd></div>
              <div><dt><span className="dot infectious" />Infectious</dt><dd>{counts.infectious}</dd></div>
              <div><dt><span className="dot recovered" />Recovered</dt><dd>{counts.recovered}</dd></div>
              <div className="vaccination-legend"><dt><span className="dot vaccinated-ring" />Vaccinated (ring)</dt><dd>{interventionCounts.vaccinated}</dd></div>
              <div><dt><span className="isolated-marker" />Isolated (square)</dt><dd>{interventionCounts.isolated}</dd></div>
            </dl>
            <div className="playback">
              <button className="primary" type="button" disabled={!seedValid || ended || !hasOutbreak}
                onClick={() => setRunning(!running)}>{running ? 'Pause' : tick > 0 ? 'Resume' : 'Start'}</button>
              <button type="button" onClick={() => {
                setSeedText(String(setup.seed))
                reset(setup)
              }}>Reset</button>
              <label className="speed">Speed
                <select aria-describedby="speed-help" value={speed} onChange={(event) => setSpeed(Number(event.currentTarget.value))}>
                  <option value="0.5">0.5×</option>
                  <option value="1">1×</option>
                  <option value="2">2×</option>
                  <option value="4">4×</option>
                </select>
              </label>
              <span id="speed-help" className="setting-help playback-help">Speed changes how quickly simulated time passes.</span>
            </div>
          </section>

          <aside className="panel setup" aria-label="Simulation settings">
            <p>Pause to edit settings. Changes return the run to day zero.</p>
            <fieldset disabled={running} className="setup-groups" aria-label="Simulation parameters">
              <details className="settings-section" open>
                <summary>Outbreak settings</summary>
                <SettingSlider id="population" label="Population" min={40} max={400} step={10}
                  value={setup.population} explanation="Number of people in the simulated community."
                  onChange={(population) => updateSetup({ population })} />
                <SettingSlider id="cases" label="Initial infectious cases" max={setup.population}
                  value={setup.initialInfectious} explanation="People who are already infectious at day zero."
                  onChange={(initialInfectious) => updateSetup({ initialInfectious })} />
                <SettingSlider id="probability" label="Transmission per encounter" unit="%"
                  value={Math.round(setup.transmissionProbability * 100)}
                  explanation="Baseline chance of infection in one eligible encounter."
                  onChange={(percent) => updateSetup({ transmissionProbability: percent / 100 })} />
                <SettingSlider id="duration" label="Infectious period" unit=" days" min={1} max={21}
                  value={setup.infectiousDays} explanation="How long a person stays infectious before recovery."
                  onChange={(infectiousDays) => updateSetup({ infectiousDays })} />
              </details>
              <InterventionControls settings={interventions}
                onChange={(changes) => updateSetup({ interventions: { ...interventions, ...changes } })} />
              <details className="settings-section">
                <summary>Advanced settings{!seedValid && <span className="advanced-error"> Check seed</span>}</summary>
                <label htmlFor="seed">Random seed</label>
                <input id="seed" className="seed" inputMode="numeric" value={seedText}
                  aria-invalid={!seedValid} aria-describedby={seedValid ? 'seed-help' : 'seed-help seed-error'}
                  onChange={(event) => {
                    const value = event.currentTarget.value
                    setSeedText(value)
                    if (/^\d+$/.test(value) && Number(value) <= 0xffffffff && Number(value) !== setup.seed) {
                      updateSetup({ seed: Number(value) })
                    }
                  }} />
                <small id="seed-help" className="setting-help">Use the same seed and settings to replay the same outbreak.</small>
                {!seedValid && <small id="seed-error">Enter a whole number from 0 to 4,294,967,295.</small>}
              </details>
            </fieldset>
          </aside>

          <Suspense fallback={<p className="chart-loading" role="status">Loading population graph…</p>}>
            <OutbreakReadout history={history} metrics={metrics} population={snapshot.agents.length}
              interventions={interventionCounts} />
          </Suspense>
        </div>

        <section id="model" className="model" aria-labelledby="model-title">
          <h2 id="model-title">Model &amp; assumptions</h2>
          <p>Each point is one person in a closed, fictional population. People move at a constant speed and reflect off the field boundaries. An encounter begins when an infectious and susceptible person first come within range, or first become eligible while already nearby. Each encounter has one independent chance of transmission. Staying in range adds no further trials, and separating and meeting again starts a new encounter.</p>
          <p>If a susceptible person begins <var>k</var> eligible encounters in a step and each has probability <var>p</var> of transmitting, their chance of infection in that step is 1 − (1 − <var>p</var>)<sup><var>k</var></sup>. Newly infected people can transmit starting on the following step. Each infectious person recovers after the selected infectious period and remains immune for the run.</p>
          <p>The engine advances 30 fixed steps per simulated day. Playback speed changes how quickly those steps are shown. The same settings and seed reproduce the same sequence. The model assumes equal baseline susceptibility, equal infectiousness, and a fixed infectious period. It omits latency, households, and real-world contact patterns, so its results illustrate model behavior in a classroom setting.</p>
          <h3>How interventions combine</h3>
          <p>Vaccination is assigned at day zero among initially susceptible people. Distancing skips a share of new encounters, and isolated infectious people make no effective contacts from their isolation time until recovery. An encounter that remains eligible gets one transmission trial with probability <var>p</var> × (1 − masking reduction) × (1 − vaccine effectiveness), with vaccine effectiveness set to zero for unvaccinated recipients. Detection is sampled once per case. Intervention effectiveness values are hypothetical classroom inputs. Isolation assumes complete prevention of effective contacts throughout the isolation period.</p>
        </section>
      </main>
    </>
  )
}
