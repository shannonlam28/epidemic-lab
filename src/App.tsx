import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { captureScenario, deleteScenario, MAX_NAME_LENGTH, inspectScenarios, recoverScenarios, SCENARIO_STORAGE_KEY, storeScenario, type Scenario, type ScenarioRole } from './scenarios/scenarios'
import { LearnWorkspace } from './learn/LearnWorkspace'
import { lessonConfig, lessonExperiment, type GuidedRequest, type Lesson, type LessonRole } from './learn/content'
import { initialLessonProgress, lessonCompareIds, loadProgressSession, persistProgressSession, resetProgressSession, type LessonProgress, type ProgressSession } from './learn/progress'
import type { ExperimentResult } from './experiments/runner'
import { summarize } from './experiments/statistics'
import { ModelPage } from './model/ModelPage'
import { pages, readRoute, routeHref } from './navigation/routes'
import { SettingSlider } from './SettingSlider'
import { InterventionControls } from './simulation/InterventionControls'
import { PopulationCanvas } from './simulation/PopulationCanvas'
import { DEFAULT_INTERVENTIONS, STEPS_PER_DAY, type SimulationConfig } from './simulation/engine'
import { firstPeakDay } from './simulation/telemetry'
import { useSimulation } from './simulation/useSimulation'

const ExperimentLab = lazy(() => import('./experiments/ExperimentLab'))
const CompareWorkspace = lazy(() => import('./scenarios/CompareWorkspace'))
const OutbreakReadout = lazy(() => import('./simulation/OutbreakReadout'))

const defaults: SimulationConfig = {
  population: 180,
  initialInfectious: 6,
  transmissionProbability: 0.4,
  infectiousDays: 6,
  seed: 42,
}

function savedRuns(): { scenarios: readonly Scenario[]; damagedRaw: string | null; unavailable: boolean; message: string; error: boolean } {
  try {
    const { scenarios, raw, damaged } = inspectScenarios(window.localStorage)
    return { scenarios, damagedRaw: damaged ? raw : null, unavailable: false, message: '', error: false }
  } catch {
    return { scenarios: [], damagedRaw: null, unavailable: true, message: '', error: false }
  }
}

function loadLessonProgress(): ProgressSession {
  try { return loadProgressSession(window.localStorage) }
  catch { return { progress: {}, blocked: true, error: true } }
}

export function App() {
  const [route, setRoute] = useState(() => readRoute(window.location.hash))
  useEffect(() => {
    function onHashChange() { setRoute(readRoute(window.location.hash)) }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  const previousPage = useRef(route.page)
  const main = useRef<HTMLElement>(null)
  useEffect(() => {
    const pageChanged = previousPage.current !== route.page
    previousPage.current = route.page
    const title = pages.find(([id]) => id === route.page)?.[1]
    document.title = title + ' · Epidemic Lab'
    const navigation = document.querySelector('.site-header nav')
    const activeLink = navigation?.querySelector('[aria-current="page"]')
    if (navigation && activeLink && navigation.scrollWidth > navigation.clientWidth) {
      const rail = navigation.getBoundingClientRect()
      const link = activeLink.getBoundingClientRect()
      if (link.left < rail.left) navigation.scrollLeft += link.left - rail.left
      if (link.right > rail.right) navigation.scrollLeft += link.right - rail.right
    }
    if (route.page === 'workspace' && route.detail === 'save') {
      document.getElementById('save-run-title')?.scrollIntoView()
    } else if (pageChanged) {
      window.scrollTo(0, 0)
      main.current?.focus({ preventScroll: true })
    }
  }, [route.page, route.detail])

  const [lessonProgress, setLessonProgress] = useState(loadLessonProgress)
  const [guidedRun, setGuidedRun] = useState<{ lesson: Lesson; role: LessonRole; recorded: boolean } | null>(null)
  const [guidedRequest, setGuidedRequest] = useState<GuidedRequest | null>(null)
  const [setup, setSetup] = useState(defaults)
  const [seedText, setSeedText] = useState(String(defaults.seed))
  const [library, setLibrary] = useState(savedRuns)
  useEffect(() => {
    function refresh(event: StorageEvent) {
      if (event.key === SCENARIO_STORAGE_KEY || event.key === null) setLibrary(savedRuns())
    }
    window.addEventListener('storage', refresh)
    return () => window.removeEventListener('storage', refresh)
  }, [])
  const scenarioWritesBlocked = library.damagedRaw !== null || library.unavailable
  const [selection, setSelection] = useState<Partial<Record<ScenarioRole, string>>>({})
  const [scenarioName, setScenarioName] = useState('')
  const [scenarioRole, setScenarioRole] = useState<ScenarioRole>('baseline')
  const { snapshot, history, metrics, ended, hasOutbreak, running, setRunning, speed, setSpeed, reset } = useSimulation(defaults)
  const { counts, interventionCounts, tick } = snapshot
  const interventions = { ...DEFAULT_INTERVENTIONS, ...setup.interventions }
  const seedValid = /^\d+$/.test(seedText) && Number(seedText) <= 0xffffffff

  useEffect(() => {
    if (lessonProgress.blocked) return
    try { persistProgressSession(window.localStorage, lessonProgress) }
    catch { setLessonProgress((current) => current.error ? current : { ...current, error: true }) }
  }, [lessonProgress.blocked, lessonProgress.progress])

  const changeLesson = useCallback((id: string, update: (state: LessonProgress) => LessonProgress) => {
    setLessonProgress((current) => ({ ...current, progress: {
      ...current.progress, [id]: update(current.progress[id] ?? initialLessonProgress(id)),
    } }))
  }, [])

  function resetUnreadableProgress() {
    try { setLessonProgress(resetProgressSession(window.localStorage)) }
    catch { setLessonProgress((current) => ({ ...current, error: true })) }
  }

  useEffect(() => {
    if (!ended || !guidedRun || guidedRun.recorded) return
    const { lesson, role } = guidedRun
    setGuidedRun({ ...guidedRun, recorded: true })
    changeLesson(lesson.id, (state) => ({ ...state, results: { ...state.results, [role]: {
      samples: 1, peakDay: firstPeakDay(history, metrics.peakInfections), cumulative: metrics.cumulativeInfections, peak: metrics.peakInfections, percent: metrics.everInfectedPercent,
    } } }))
  }, [changeLesson, ended, guidedRun, history, metrics])

  function guidedSimulation(lesson: Lesson, role: LessonRole) {
    const settings = lessonConfig(lesson, role)
    setGuidedRun({ lesson, role, recorded: false })
    setSeedText(String(settings.seed))
    setScenarioName(`${lesson.title} · ${role === 'baseline' ? 'Reference' : 'Test'}`)
    setScenarioRole(role)
    updateSetup(settings)
    setRunning(true)
    window.location.hash = routeHref('workspace')
  }

  function guidedExperiment(lesson: Lesson) {
    setGuidedRequest({ id: lesson.id, title: lesson.title, input: lessonExperiment(lesson) })
    window.location.hash = routeHref('experiment')
  }

  const finishGuidedExperiment = useCallback((id: string, result?: ExperimentResult) => {
    setGuidedRequest(null)
    if (!result) return
    const outcome = (role: LessonRole) => {
      const summary = summarize(result.pairs.map((pair) => pair[role]), result.input[role].population)
      return { samples: result.pairs.length, cumulative: summary.cumulative.mean, peak: summary.meanPeak,
        percent: summary.everInfected, incomplete: summary.incomplete,
        range: [summary.cumulative.min, summary.cumulative.max] as [number, number] }
    }
    changeLesson(id, (state) => ({ ...state, repeated: { baseline: outcome('baseline'), intervention: outcome('intervention') } }))
  }, [changeLesson])

  function selectedRun(role: ScenarioRole) {
    const id = selection[role]
    return id === undefined ? [...library.scenarios].reverse().find((scenario) => scenario.role === role)
      : library.scenarios.find((scenario) => scenario.id === id)
  }

  const linkedPair = lessonCompareIds(lessonProgress.progress, route.detail)
  const linkedBaseline = linkedPair?.baseline
  const linkedIntervention = linkedPair?.intervention
  useEffect(() => {
    if (route.page !== 'compare' || !route.detail) return
    setSelection({ baseline: linkedBaseline ?? '', intervention: linkedIntervention ?? '' })
  }, [route.page, route.detail, linkedBaseline, linkedIntervention])

  const baseline = selectedRun('baseline')
  const selectedIntervention = selectedRun('intervention')
  const intervention = selectedIntervention?.id === baseline?.id ? undefined : selectedIntervention

  function recoverScenarioLibrary() {
    if (library.damagedRaw === null || !window.confirm(
      `Recover the scenario library? This keeps ${library.scenarios.length} readable scenarios and permanently removes unreadable data from this browser.`,
    )) return
    try {
      recoverScenarios(window.localStorage, library.damagedRaw)
      setLibrary({ ...savedRuns(), message: 'Scenario library recovered.' })
    } catch (error) {
      setLibrary({ ...savedRuns(), error: true, message: error instanceof DOMException
        ? 'Could not recover scenarios. Browser storage may be full or unavailable.'
        : error instanceof Error ? error.message : 'Could not recover scenarios.' })
    }
  }

  const scenarioRecovery = scenarioWritesBlocked && <div className="scenario-recovery">
    {library.unavailable ? <>
      <p role="alert">Browser storage is unavailable. Check your browser settings and retry access.</p>
      <button type="button" onClick={() => setLibrary(savedRuns())}>Retry scenario storage</button>
    </> : <>
      <p role="alert">Some saved scenarios could not be read. You can use the {library.scenarios.length} readable scenarios.
        Recover the library to save or delete scenarios again.</p>
      <button type="button" onClick={recoverScenarioLibrary}>Recover saved scenarios</button>
    </>}
  </div>

  const lessonPair = lessonCompareIds(lessonProgress.progress, route.detail)
  const lessonCompareReady = !!lessonPair?.baseline && !!lessonPair.intervention &&
    library.scenarios.some((item) => item.id === lessonPair.baseline && item.role === 'baseline') &&
    library.scenarios.some((item) => item.id === lessonPair.intervention && item.role === 'intervention')

  function saveCompletedRun() {
    try {
      const scenario = captureScenario(crypto.randomUUID(), scenarioName, scenarioRole, setup, { ended, history, metrics })
      const scenarios = storeScenario(window.localStorage, scenario)
      setLibrary({ ...library, scenarios, message: `Saved “${scenario.name}” as ${scenario.role}.`, error: false })
      setSelection({ ...selection, [scenarioRole]: scenario.id })
      if (guidedRun?.recorded && scenario.role === guidedRun.role) {
        changeLesson(guidedRun.lesson.id, (state) => ({
          ...state, compareIds: { ...state.compareIds, [scenario.role]: scenario.id },
        }))
      }
      setScenarioName('')
      setScenarioRole('intervention')
    } catch (error) {
      const message = error instanceof DOMException && error.name === 'QuotaExceededError'
        ? 'Browser storage is full. Delete an unused scenario or experiment, then try saving again.'
        : error instanceof Error && error.name === 'Error' ? error.message : 'Could not save this run in this browser.'
      setLibrary({ ...savedRuns(), message, error: true })
    }
  }

  function loadSavedRun(scenario: Scenario) {
    setGuidedRun(null)
    const copy = { ...scenario.settings, interventions: { ...scenario.settings.interventions } }
    setSeedText(String(copy.seed))
    updateSetup(copy)
    window.location.hash = routeHref('workspace')
  }

  function removeSavedRun(scenario: Scenario) {
    try {
      const scenarios = deleteScenario(window.localStorage, scenario.id)
      setLibrary({ ...library, scenarios, message: `Deleted “${scenario.name}”.`, error: false })
      setSelection({
        baseline: baseline?.id === scenario.id ? '' : selection.baseline,
        intervention: intervention?.id === scenario.id ? '' : selection.intervention,
      })
    } catch {
      setLibrary({ ...savedRuns(), message: 'Could not delete this scenario from browser storage.', error: true })
    }
  }

  function updateSetup(changes: Partial<SimulationConfig>) {
    const next = { ...setup, ...changes }
    next.initialInfectious = Math.min(next.initialInfectious, next.population)
    setSetup(next)
    reset(next)
  }

  return (
    <>
      <a className="skip-link" href="#main-content" onClick={(event) => {
        event.preventDefault()
        main.current?.focus()
        main.current?.scrollIntoView({ block: 'start' })
      }}>Skip to content</a>
      <header className="site-header">
        <div className="shell">
          <a className="brand" href={routeHref('workspace')}><img src={import.meta.env.BASE_URL + 'epidemic-lab.svg'} alt="" width="32" height="32" />Epidemic Lab</a>
          <nav aria-label="Main navigation">
            {pages.map(([id, label]) => <a key={id} href={routeHref(id)} aria-current={route.page === id ? 'page' : undefined}>
              {label}
            </a>)}
          </nav>
        </div>
      </header>

      <main id="main-content" className="shell app-main" ref={main} tabIndex={-1}>
        {route.page === 'workspace' && <>
        <header className="page-intro workspace-intro">
          <h1>Simulator</h1>
          <p>Epidemic Lab is an interactive educational tool for exploring infectious disease transmission and public health interventions. Start in Simulator to explore one outbreak as individuals move, meet, and recover.</p>
          <a href={routeHref('learn')}>Try a guided experiment</a>
        </header>

        {guidedRun && <div className="lesson-handoff" role="status">
          <p>{guidedRun.lesson.title} · {guidedRun.role === 'baseline' ? 'Reference' : 'Test'} condition
            {guidedRun.recorded ? ' · Result recorded in Guided Lessons' : ' · Lesson settings locked'}</p>
          <div className="lesson-actions">
            <a href={routeHref('learn', guidedRun.lesson.id)}>Return to lesson</a>
            {guidedRun.recorded && ended && <a href={routeHref('workspace', 'save')}>Save to Compare</a>}
            <button type="button" onClick={() => { setRunning(false); setGuidedRun(null) }}>Exit guided run</button>
          </div>
        </div>}
        <details className="simulator-orientation">
          <summary>What is SIR?</summary>
          <p><strong>Susceptible</strong> individuals can become infected. <strong>Infectious</strong> individuals can transmit infection.
            {' '}<strong>Recovered</strong> individuals are no longer infectious and remain immune for the simulation.</p>
        </details>
        <div className="lab-grid">
          <section className="panel field-instrument" aria-labelledby="field-title">
            <div className="panel-heading">
              <h2 id="field-title">Population field</h2>
              <div className="field-status">
                <span role="status" className={ended ? 'outbreak-ended' : 'outbreak-status'}>
                  {ended ? 'Run complete' : !hasOutbreak ? 'No initial infections' : ''}
                </span>
                <span className="day">Day <strong>{(tick / STEPS_PER_DAY).toFixed(1)}</strong></span>
              </div>
            </div>
            <div className="playback">
              {!ended && <button className="primary" type="button" disabled={!seedValid || !hasOutbreak}
                onClick={() => setRunning(!running)}>{running ? 'Pause' : tick > 0 ? 'Resume' : 'Start'}</button>}
              <button type="button" onClick={() => {
                setSeedText(String(setup.seed))
                reset(setup)
              }}>{ended ? 'Reset run' : 'Reset'}</button>
              <label className="speed">Speed
                <select aria-describedby="speed-help" value={speed} onChange={(event) => setSpeed(Number(event.currentTarget.value))}>
                  <option value="0.5">0.5×</option>
                  <option value="1">1×</option>
                  <option value="2">2×</option>
                  <option value="4">4×</option>
                </select>
              </label>
              <span id="speed-help" className="sr-only">Speed changes how quickly simulated time passes.</span>
            </div>
            <dl className="legend live-states" aria-label="Live population counts">
              <div><dt><span className="dot susceptible" />Susceptible</dt><dd>{counts.susceptible}</dd></div>
              <div><dt><span className="dot infectious" />Infectious</dt><dd>{counts.infectious}</dd></div>
              <div><dt><span className="dot recovered" />Recovered</dt><dd>{counts.recovered}</dd></div>
            </dl>
            <div className="field">
              <PopulationCanvas snapshot={snapshot} />
            </div>
            <dl className="legend field-annotations flex flex-wrap gap-x-7 gap-y-2" aria-label="Intervention annotations">
              <div className="vaccination-legend"><dt><span className="dot vaccinated-ring" />Vaccinated (ring)</dt><dd>{interventionCounts.vaccinated}</dd></div>
              <div><dt><span className="isolated-marker" />Isolated (square)</dt><dd>{interventionCounts.isolated}</dd></div>
            </dl>
          </section>

          <aside className="setup" aria-labelledby="simulation-settings-title">
            <h2 id="simulation-settings-title">Simulation settings</h2>
            <p>{running ? 'Pause to edit settings.' : 'Changes start a new run at day zero.'}</p>
            <fieldset disabled={running || !!guidedRun} className="setup-groups" aria-label="Simulation parameters">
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

          <Suspense fallback={<p className="chart-loading chart-placeholder" role="status">Loading population graph…</p>}>
            <OutbreakReadout history={history} metrics={metrics} population={snapshot.agents.length}
              interventions={interventionCounts} />
          </Suspense>
        </div>

        <section className="save-run panel" aria-labelledby="save-run-title">
          <div>
            <h2 id="save-run-title">Save a scenario</h2>
            <p>{ended ? 'Save this completed outbreak to compare it with another run.' : 'Finish an outbreak to save its settings and results.'}</p>
          </div>
          {scenarioRecovery}
          {ended && <form className="scenario-save-form" onSubmit={(event) => {
            event.preventDefault()
            saveCompletedRun()
          }}>
            <label>Scenario name<input required maxLength={MAX_NAME_LENGTH} value={scenarioName}
              onChange={(event) => setScenarioName(event.currentTarget.value)} /></label>
            <label>Save as<select value={scenarioRole}
              onChange={(event) => setScenarioRole(event.currentTarget.value === 'baseline' ? 'baseline' : 'intervention')}>
              <option value="baseline">Baseline</option><option value="intervention">Intervention</option>
            </select></label>
            <button className="primary" type="submit" disabled={!scenarioName.trim() || !seedValid || scenarioWritesBlocked}>Save scenario</button>
          </form>}
          {library.message && <p role={library.error ? 'alert' : 'status'} className={library.error ? 'scenario-error' : 'scenario-message'}>
            {library.message} {!library.error && <a href={routeHref('compare', guidedRun?.lesson.id)}>View scenarios</a>}
          </p>}
        </section>

        </>}

        {route.page === 'compare' && <Suspense fallback={<p className="page-intro" role="status">Loading Compare…</p>}>
          <CompareWorkspace scenarios={library.scenarios} baseline={baseline} intervention={intervention}
            onSelect={(role, id) => setSelection({ ...selection, [role]: id })}
            onLoad={loadSavedRun} onDelete={removeSavedRun} message={library.message} error={library.error}
            lessonId={route.detail} writesBlocked={scenarioWritesBlocked} recovery={scenarioRecovery} />
        </Suspense>}

        <div hidden={route.page !== 'experiment'}>
          <Suspense fallback={<p className="page-intro" role="status">Loading Experiment Lab…</p>}>
            <ExperimentLab defaults={defaults} current={setup} scenarios={library.scenarios}
              guidedRequest={guidedRequest} onGuidedFinish={finishGuidedExperiment} />
          </Suspense>
        </div>

        {route.page === 'learn' && <LearnWorkspace selectedId={route.detail} progress={lessonProgress.progress}
          compareReady={lessonCompareReady} storageError={lessonProgress.error} storageBlocked={lessonProgress.blocked} onResetProgress={resetUnreadableProgress}
          onProgress={(id, progress) => changeLesson(id, () => progress)}
          onSimulate={guidedSimulation} onRepeat={guidedExperiment} pending={!!guidedRequest}
          onCompare={(id) => { window.location.hash = routeHref('compare', id) }} />}

        {route.page === 'model' && <ModelPage />}
      </main>
    </>
  )
}
