import { useEffect, useRef, useState } from 'react'
import { routeHref } from '../navigation/routes'
import type { GuidedRequest } from '../learn/content'
import { SettingSlider } from '../SettingSlider'
import { compareSettings } from '../scenarios/comparison'
import type { Scenario } from '../scenarios/scenarios'
import { DEFAULT_INTERVENTIONS, type SimulationConfig } from '../simulation/engine'
import { InterventionControls } from '../simulation/InterventionControls'
import { ExperimentResults } from './ExperimentResults'
import { experimentEducation } from './education'
import { experimentCsv } from './exports'
import { FOLLOW_UP_OPTIONS, MAX_DAYS, TRIAL_OPTIONS, type ExperimentInput, type ExperimentResult, type ExperimentSettings } from './runner'
import { readExperiments, saveExperiment, type SavedExperiment } from './storage'
import { startExperiment } from './workerClient'

function configuration({ population, initialInfectious, transmissionProbability, infectiousDays, interventions }: Omit<SimulationConfig, 'seed'>): ExperimentSettings {
  return { population, initialInfectious, transmissionProbability, infectiousDays,
    interventions: { ...DEFAULT_INTERVENTIONS, ...interventions } }
}

function Configuration({ role, settings, onChange, scenarios, current }: {
  role: 'baseline' | 'intervention'
  settings: ExperimentSettings
  onChange: (settings: ExperimentSettings) => void
  scenarios: readonly Scenario[]
  current: SimulationConfig
}) {
  const label = role === 'baseline' ? 'Baseline' : 'Intervention'
  return (
    <div className="experiment-config">
      <h3>{label}</h3>
      <div className="experiment-import">
        <label>Import {label.toLowerCase()} from a saved scenario
          <select value="" disabled={!scenarios.length} onChange={(event) => {
            const scenario = scenarios.find(({ id }) => id === event.currentTarget.value)
            if (scenario) onChange(configuration(scenario.settings))
          }}>
            <option value="">{scenarios.length ? 'Choose a saved scenario' : 'No saved scenarios'}</option>
            {scenarios.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
          </select>
        </label>
        <button type="button" onClick={() => onChange(configuration(current))}>Use current simulator settings</button>
      </div>
      <details className="settings-section">
        <summary>Edit {label.toLowerCase()} parameters</summary>
        <SettingSlider id={role + '-population'} label="Population" min={40} max={400} step={10}
          value={settings.population} explanation="Number of people in the community."
          onChange={(population) => onChange({ ...settings, population, initialInfectious: Math.min(population, settings.initialInfectious) })} />
        <SettingSlider id={role + '-cases'} label="Initial infectious cases" max={settings.population}
          value={settings.initialInfectious} explanation="People already infectious at day zero."
          onChange={(initialInfectious) => onChange({ ...settings, initialInfectious })} />
        <SettingSlider id={role + '-transmission'} label="Transmission per encounter" unit="%"
          value={Math.round(settings.transmissionProbability * 100)} explanation="Baseline infection chance per eligible encounter."
          onChange={(percent) => onChange({ ...settings, transmissionProbability: percent / 100 })} />
        <SettingSlider id={role + '-duration'} label="Infectious period" min={1} max={21} unit=" days"
          value={settings.infectiousDays} explanation="Time from infection to recovery."
          onChange={(infectiousDays) => onChange({ ...settings, infectiousDays })} />
        <InterventionControls idPrefix={role + '-'} settings={settings.interventions}
          onChange={(changes) => onChange({ ...settings, interventions: { ...settings.interventions, ...changes } })} />
      </details>
    </div>
  )
}

function ParameterTable({ baseline, intervention, seed }: {
  baseline: ExperimentSettings; intervention: ExperimentSettings; seed: number
}) {
  const rows = compareSettings({ ...baseline, seed }, { ...intervention, seed }).filter(({ label }) => label !== 'Random seed')
  const changed = rows.filter(({ differs }) => differs)
  return (
    <details className="experiment-parameters">
      <summary>Parameter differences · {changed.length ? changed.map(({ label }) => label).join(', ') : 'Identical configurations'}</summary>
      <div className="comparison-table-scroll" tabIndex={0} role="region" aria-label="Experiment parameters">
        <table><thead><tr><th scope="col">Parameter</th><th scope="col">Baseline</th><th scope="col">Intervention</th></tr></thead>
          <tbody>{rows.map((row) => <tr key={row.label} className={row.differs ? 'changed-parameter' : undefined}>
            <th scope="row">{row.label}{row.differs && <span className="parameter-changed">Changed</span>}</th>
            <td>{row.baseline}</td><td>{row.intervention}</td>
          </tr>)}</tbody>
        </table>
      </div>
    </details>
  )
}

export default function ExperimentLab({ defaults, current, scenarios, guidedRequest, onGuidedFinish }: {
  defaults: SimulationConfig
  current: SimulationConfig
  scenarios: readonly Scenario[]
  guidedRequest: GuidedRequest | null
  onGuidedFinish: (id: string, result?: ExperimentResult) => void
}) {
  const [lastGuide, setLastGuide] = useState<GuidedRequest | null>(null)
  const activeGuide = useRef<GuidedRequest | null>(null)
  const launchedGuide = useRef<GuidedRequest | null>(null)
  const [baseline, setBaseline] = useState(() => configuration(defaults))
  const [intervention, setIntervention] = useState(() => configuration(defaults))
  const [trials, setTrials] = useState<number>(50)
  const [maxDays, setMaxDays] = useState(MAX_DAYS)
  const [seed, setSeed] = useState(String(defaults.seed))
  const [progress, setProgress] = useState<number | null>(null)
  const [result, setResult] = useState<ExperimentResult | null>(null)
  const [notice, setNotice] = useState('')
  const [name, setName] = useState('')
  const [saved, setSaved] = useState(() => {
    try { return { entries: readExperiments(window.localStorage), error: '' } }
    catch { return { entries: [], error: 'Saved experiments could not be read from this browser.' } }
  })
  const stop = useRef<(() => void) | null>(null)
  const seedValid = /^\d+$/.test(seed) && Number(seed) <= 0xffffffff
  const running = progress !== null

  useEffect(() => () => stop.current?.(), [])

  useEffect(() => {
    if (!guidedRequest || running || launchedGuide.current === guidedRequest) return
    const launch = window.setTimeout(() => {
      if (stop.current) return
      launchedGuide.current = guidedRequest
      setBaseline(guidedRequest.input.baseline)
      setIntervention(guidedRequest.input.intervention)
      setTrials(guidedRequest.input.trials)
      setMaxDays(guidedRequest.input.maxDays ?? MAX_DAYS)
      setSeed(String(guidedRequest.input.masterSeed))
      run(guidedRequest.input, guidedRequest)
    }, 0)
    return () => window.clearTimeout(launch)
  }, [guidedRequest, running, onGuidedFinish])

  function run(input: ExperimentInput, guide: GuidedRequest | null = null) {
    if (stop.current) return
    activeGuide.current = guide
    setLastGuide(guide)
    setProgress(0)
    setNotice('')
    try {
      const worker = new Worker(new URL('./experiment.worker.ts', import.meta.url), { type: 'module' })
      const cancelWorker = startExperiment(worker, input, {
        progress: setProgress,
        complete(next) {
          stop.current = null
          setProgress(null)
          setResult(next)
          if (guide) onGuidedFinish(guide.id, next)
          activeGuide.current = null
          setName('')
          setNotice(`Experiment complete. ${next.pairs.length} trial pairs analyzed.`)
        },
        error(message) {
          stop.current = null
          setProgress(null)
          setNotice(message)
          if (guide) onGuidedFinish(guide.id)
          activeGuide.current = null
        },
      })
      stop.current = cancelWorker
    } catch {
      setProgress(null)
      setNotice('The experiment worker could not start.')
      if (guide) onGuidedFinish(guide.id)
      activeGuide.current = null
    }
  }

  function cancel() {
    if (activeGuide.current) onGuidedFinish(activeGuide.current.id)
    activeGuide.current = null
    stop.current?.()
    stop.current = null
    setProgress(null)
    setNotice('Experiment canceled. Partial results were discarded.')
  }

  function save() {
    if (!result || !name.trim()) return
    try {
      const entry = { id: crypto.randomUUID(), name: name.trim(), result }
      setSaved({ entries: saveExperiment(window.localStorage, entry), error: '' })
      setName('')
      setNotice(`Saved “${entry.name}” in this browser.`)
    } catch {
      setSaved({ ...saved, error: 'Could not save the experiment. Browser storage may be full or unavailable.' })
    }
  }

  function openSaved(entry: SavedExperiment) {
    setResult(entry.result)
    setName('')
    setNotice(`Viewing saved experiment “${entry.name}”.`)
  }

  function download(kind: 'trials' | 'summary') {
    if (!result) return
    const url = URL.createObjectURL(new Blob([experimentCsv(result, kind)], { type: 'text/csv;charset=utf-8' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `epidemic-lab-${kind}.csv`
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const guide = guidedRequest ?? lastGuide
  const resultsHeading = useRef<HTMLHeadingElement>(null)

  return (
    <section id="experiment" className="compare-workspace experiment-workspace" aria-labelledby="experiment-title">
      <div className="compare-heading page-intro">
        <div>
          <h1 id="experiment-title">Experiment Lab</h1>
          <p>Repeat two outbreak configurations to see how results vary. Change one parameter to study its effect within the model.</p>
        </div>
      </div>
      {guide && <div className="lesson-handoff">
        <p>Guided experiment · {guide.title}</p>
        <a href={routeHref('learn', guide.id)}>Return to lesson</a>
      </div>}
      <div className="panel experiment-panel">
        <fieldset className="experiment-setup" disabled={running} aria-label="Experiment setup">
          <div className="experiment-configs">
            <Configuration role="baseline" settings={baseline} onChange={setBaseline} scenarios={scenarios} current={current} />
            <Configuration role="intervention" settings={intervention} onChange={setIntervention} scenarios={scenarios} current={current} />
          </div>
          <button type="button" onClick={() => setIntervention(configuration(baseline))}>Copy baseline to intervention</button>
          <ParameterTable baseline={baseline} intervention={intervention} seed={Number(seed)} />
          <details className="settings-section experiment-parameters">
            <summary>Advanced settings</summary>
            <label>Maximum follow-up
              <select value={maxDays} onChange={(event) => setMaxDays(Number(event.currentTarget.value))}>
                {FOLLOW_UP_OPTIONS.map((days) => <option key={days} value={days}>{days} days</option>)}
              </select>
            </label>
            <p>A trial with active infections at this limit is marked incomplete.</p>
          </details>
          <div className="experiment-run-controls">
            <label>Trials per configuration<select value={trials} onChange={(event) => setTrials(Number(event.currentTarget.value))}>
              {TRIAL_OPTIONS.map((count) => <option key={count}>{count}</option>)}
            </select></label>
            <label>Master random seed<input inputMode="numeric" value={seed} aria-invalid={!seedValid}
              aria-describedby="experiment-seed-help" onChange={(event) => setSeed(event.currentTarget.value)} /></label>
            <button className="primary" type="button" disabled={!seedValid} onClick={() => run({ baseline, intervention, trials, maxDays, masterSeed: Number(seed) })}>Run experiment</button>
          </div>
          <p id="experiment-seed-help">{!seedValid ? 'Enter a whole number from 0 to 4,294,967,295. ' : ''}{experimentEducation.seed}</p>
        </fieldset>

        {running && <div className="experiment-progress">
          <label htmlFor="experiment-progress">Trial pairs completed · {progress} of {trials}</label>
          <progress id="experiment-progress" max={trials} value={progress} />
          <button type="button" onClick={cancel}>Cancel experiment</button>
        </div>}
        {notice && <div className="experiment-notice experiment-run-status">
          <p role="status">{notice}</p>
          {result && !running && <button type="button" className="text-action" onClick={() => {
            resultsHeading.current?.focus({ preventScroll: true })
            resultsHeading.current?.scrollIntoView({ block: 'start' })
          }}>View results</button>}
        </div>}
        {saved.error && <p className="scenario-error experiment-notice" role="alert">{saved.error}</p>}
        {saved.entries.length > 0 && <label className="experiment-saved">View a saved experiment
          <select value="" disabled={running} onChange={(event) => {
            const entry = saved.entries.find(({ id }) => id === event.currentTarget.value)
            if (entry) openSaved(entry)
          }}>
            <option value="">Choose a saved result</option>
            {saved.entries.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
          </select>
        </label>}
        {result && <div className="experiment-result">
          <h3 ref={resultsHeading} tabIndex={-1}>Completed experiment results</h3>
          {running && <p>Showing the previous experiment while the new trials run.</p>}
          <ExperimentResults result={result} />
          <details className="experiment-variation">
            <summary>Save or export results</summary>
            <div className="experiment-result-actions">
              <label>Result name<input value={name} maxLength={60} onChange={(event) => setName(event.currentTarget.value)} /></label>
              <button type="button" disabled={!name.trim()} onClick={save}>Save experiment</button>
              <button type="button" onClick={() => download('trials')}>Export trials CSV</button>
              <button type="button" onClick={() => download('summary')}>Export summary CSV</button>
            </div>
          </details>
          <ParameterTable baseline={result.input.baseline} intervention={result.input.intervention} seed={result.input.masterSeed} />
        </div>}
        {!result && !running && <p className="experiment-notice">Runs stop after the last recovery or at day {maxDays}.</p>}
      </div>
    </section>
  )
}
