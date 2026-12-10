import { ScrollableTable } from '../ScrollableTable'
import { CitedParagraph, ScientificReferences } from '../ScientificReferences'
import { citationIds } from '../bibliography'
import { referenceExperiments, referenceProtocol } from './referenceExperiments'
import { useEffect, useRef, useState } from 'react'
import { LessonIllustration } from './LessonIllustration'
import { routeHref } from '../navigation/routes'
import { compareSettings } from '../scenarios/comparison'
import { lessonConfig, lessonCopy, lessonHypotheses, layersResearch, lessons, steps, type Lesson, type LessonOutcome, type LessonRole } from './content'
import { advanceLesson, canAdvance, initialLessonProgress, visitStep, type LessonProgress, type Progress } from './progress'

function ResultTable({ title, results, normalized, repeated = false }: {
  title: string
  results: Partial<Record<LessonRole, LessonOutcome>>
  normalized: boolean
  repeated?: boolean
}) {
  const showPeakDay = Object.values(results).some((result) => result.peakDay !== undefined)
  const format = (value: number) => value.toLocaleString(undefined, { maximumFractionDigits: 2 })
  return (
    <div className="comparison-results learn-results">
      <h3>{title}</h3>
      <ScrollableTable label={title}>
        <table>
          <thead><tr><th scope="col">Condition</th><th scope="col">{repeated ? 'Mean population ever infected' : 'Population ever infected'}</th>
            {!normalized && <><th scope="col">{repeated ? 'Mean cumulative infections' : 'Cumulative infections'}</th>
              <th scope="col">{repeated ? 'Mean peak simultaneous infections' : 'Peak simultaneous infections'}</th></>}
            {showPeakDay && <th scope="col">Time to peak (days)</th>}<th scope="col">Runs</th>{Object.values(results).some((result) => result.range) && !normalized && <th scope="col">Cumulative infections range</th>}</tr></thead>
          <tbody>{Object.entries(results).map(([role, result]) =>
            <tr key={role}><th scope="row">{role === 'baseline' ? 'Reference' : 'Test'}</th><td>{format(result.percent)}%</td>
              {!normalized && <><td>{format(result.cumulative)}</td><td>{format(result.peak)}</td></>}
              {showPeakDay && <td>{result.peakDay === undefined ? '—' : format(result.peakDay)}</td>}<td>{result.samples}{result.incomplete ? ` (${result.incomplete} incomplete)` : ''}</td>
              {result.range && !normalized && <td>{result.range.map(format).join('–')}</td>}</tr>)}</tbody>
        </table>
      </ScrollableTable>
    </div>
  )
}

function RecordedResultNotes({ lesson, results, repeated }: {
  lesson: Lesson
  results: Partial<Record<LessonRole, LessonOutcome>>
  repeated?: Record<LessonRole, LessonOutcome>
}) {
  const { baseline, intervention } = repeated ?? results
  if (!baseline || !intervention) return null

  if (lesson.id === 'chance') return <p>{repeated && baseline.range
    ? `Your trials ranged from ${baseline.range[0]} to ${baseline.range[1]} cumulative infections. A total of one means no secondary transmission. Use the Experiment Lab histogram to see how frequent those outcomes were. Identical settings and seeds reproduce the outcome within each pair.`
    : 'Compare your two runs across seeds. Use paired trials to examine how much outcomes vary across many seeds.'}</p>

  const direction = (metric: 'cumulative' | 'peak' | 'percent') =>
    intervention[metric] < baseline[metric] ? 'lower' : intervention[metric] > baseline[metric] ? 'higher' : 'the same'
  const prefix = repeated ? 'Across your paired trials, the mean population ever infected' : 'In your simulator runs, the population ever infected'
  return <p>{prefix} was {direction('percent')} in the Test condition relative to the Reference.
    {lesson.id !== 'crowding' && ` ${repeated ? 'Mean cumulative infections' : 'Cumulative infections'} were ${direction('cumulative')}, and ${repeated ? 'mean peak simultaneous infections' : 'peak simultaneous infections'} were ${direction('peak')}.`}
  </p>
}

function ReferenceExamples({ lesson }: { lesson: Lesson }) {
  return referenceExperiments[lesson.id].map(({ title, setup, columns, outcomes, interpretation, caveat }) => (
    <details key={title}>
      <summary>Verified {title === 'Reference experiment' ? 'reference experiment' : title} (100 paired trials)</summary>
      <p>This is original Epidemic Lab simulation evidence from a separate set of runs. Compare it with your recorded outcomes above.</p>
      <p>{setup}</p>
      <p>{referenceProtocol}</p>
      <div className="comparison-results learn-results">
        <ScrollableTable label={`${title} outcomes`}>
          <table>
            <thead><tr><th scope="col">Outcome</th>{columns.map((column) => <th scope="col" key={column}>{column}</th>)}</tr></thead>
            <tbody>{outcomes.map(([label, ...values]) =>
              <tr key={label}><th scope="row">{label}</th>{values.map((value, index) => <td key={columns[index]}>{value}</td>)}</tr>)}</tbody>
          </table>
        </ScrollableTable>
      </div>
      <p>{interpretation}</p>
      {caveat && <p>{caveat}</p>}
    </details>
  ))
}

export function LearnWorkspace({ selectedId, progress, onProgress, onSimulate, onRepeat, onCompare, compareReady, pending, storageError, storageBlocked, onResetProgress }: {
  selectedId?: string
  progress: Progress
  onProgress: (id: string, progress: LessonProgress) => void
  onSimulate: (lesson: Lesson, role: LessonRole) => void
  onRepeat: (lesson: Lesson) => void
  onCompare: (id: string) => void
  compareReady: boolean
  pending: boolean
  storageError: boolean
  storageBlocked: boolean
  onResetProgress: () => void
}) {
  const selectedLesson = lessons.find((item) => item.id === selectedId)
  const lesson = selectedLesson ??
    lessons.find((item) => progress[item.id] && !progress[item.id].completed) ?? lessons[0]
  const { id } = lesson
  const [confirmReset, setConfirmReset] = useState(false)
  const state = progress[id] ?? initialLessonProgress(id)
  const body = useRef<HTMLDivElement>(null)
  const pageHeading = useRef<HTMLHeadingElement>(null)
  const previous = useRef({ id, selectedId, step: state.step })
  useEffect(() => {
    if (previous.current.selectedId !== selectedId) {
      pageHeading.current?.focus({ preventScroll: true })
      window.scrollTo(0, 0)
    } else if (previous.current.id !== id || previous.current.step !== state.step) {
      body.current?.querySelector('h3')?.focus({ preventScroll: true })
      body.current?.scrollIntoView({ block: 'nearest' })
    }
    previous.current = { id, selectedId, step: state.step }
  }, [id, selectedId, state.step])
  const baseline = lessonConfig(lesson, 'baseline')
  const intervention = lessonConfig(lesson, 'intervention')
  const rows = compareSettings(baseline, intervention)
  const controlled = rows.filter(({ differs }) => !differs)
  const normalized = baseline.population !== intervention.population
  const update = (changes: Partial<LessonProgress>) => onProgress(id, { ...state, ...changes })

  const nextRequirement = canAdvance(state) ? '' : [
    '', 'Choose a prediction or write your own hypothesis to continue.',
    'Record both simulator conditions or finish one batch of paired trials to continue.',
    '', 'Write a reflection to complete this lesson.',
  ][state.step]
  const compareAction = (
    <div>
      <button type="button" disabled={!compareReady} onClick={() => onCompare(id)}>
        Open lesson scenarios in Compare
      </button>
      {!compareReady && <p>Finish both Simulator conditions and save Reference as Baseline and Test as Intervention to enable comparison.</p>}
    </div>
  )

  return (
    <section id="learn" className="compare-workspace learn-workspace" aria-labelledby="learn-title">
      <div className={selectedLesson ? 'page-intro active-lesson-intro' : 'compare-heading page-intro'}
        data-lesson={selectedLesson?.id}>
        <div>
          <h1 id="learn-title" tabIndex={-1} ref={pageHeading}>{selectedLesson?.title ?? 'Guided Lessons'}</h1>
          <p>{selectedLesson?.objective ?? 'Conduct a structured scientific investigation. Ask a question, test it in the lab, and record what the model shows.'}</p>
        </div>
        {selectedLesson ? <LessonIllustration id={selectedLesson.id} /> :
          <p>{lessons.filter((item) => progress[item.id]?.completed).length} of {lessons.length} completed</p>}
      </div>
      {storageError && <p role="alert">{storageBlocked
        ? 'Saved lesson progress could not be read. The stored value is preserved. New progress stays in this session until you reset.'
        : 'Lesson progress could not be saved. Your changes are available in this session.'}</p>}
      {storageBlocked && <div className="lesson-actions">
        {confirmReset ? <>
          <button type="button" onClick={onResetProgress}>Confirm reset of saved lesson progress</button>
          <button type="button" onClick={() => setConfirmReset(false)}>Cancel</button>
        </> : <button type="button" onClick={() => setConfirmReset(true)}>Reset saved lesson progress</button>}
      </div>}
      {!selectedLesson ? <ul className="lesson-overview" aria-label="All guided lessons">
        {lessons.map((item) => {
          const saved = progress[item.id]
          return <li key={item.id} data-lesson={item.id}>
            <a className="lesson-entry" href={routeHref('learn', item.id)}>
              <LessonIllustration id={item.id} />
              <div className="lesson-entry-copy">
                <h2>{item.title}</h2>
                <p>{item.objective}</p>
                <span className="lesson-entry-status">{saved?.completed ? 'Completed' : saved
                  ? `In progress · Step ${saved.step + 1} of ${steps.length}` : 'Start lesson'}</span>
              </div>
            </a>
          </li>
        })}
      </ul> : <div className="learn-layout">
        <nav className="lesson-index" aria-label="Guided experiments">
          <a href={routeHref('learn')} className="all-lessons-link">← All guided lessons</a>
          {lessons.map((item) => <a key={item.id} href={routeHref('learn', item.id)}
            aria-current={item.id === id ? 'page' : undefined} data-lesson={item.id}>
            {item.title}
            {progress[item.id]?.completed && <small>Completed</small>}
          </a>)}
        </nav>
        <div className="lesson-panel" data-lesson={id}>
        <a className="mobile-lessons-link action-link" href={routeHref('learn')}>← All guided lessons</a>
        <label className="lesson-picker">Guided experiment
          <select value={id} onChange={(event) => window.location.hash = routeHref('learn', event.currentTarget.value)}>
            {lessons.map((item) => <option key={item.id} value={item.id}>
              {item.title}{progress[item.id]?.completed ? ' (completed)' : ''}
            </option>)}
          </select>
        </label>
        {state.previousCrowding && <details>
          <summary>Results from the earlier crowding setup</summary>
          <p>The earlier exercise used six initial infections in both communities. Your notes are preserved. Run the updated experiment to compare communities with the same initial infectious share.</p>
          {Object.keys(state.previousCrowding.results).length > 0 &&
            <ResultTable title="Earlier simulator runs" results={state.previousCrowding.results} normalized />}
          {state.previousCrowding.repeated &&
            <ResultTable title="Earlier repeated trials" results={state.previousCrowding.repeated} normalized repeated />}
        </details>}
        {state.previousChance && <details>
          <summary>Results from the earlier Chance configuration</summary>
          <p>These saved results used 180 people, 6 initially infectious, 40% transmission probability per eligible encounter, a 6-day infectious period, and no interventions.</p>
          {Object.keys(state.previousChance.results).length > 0 && <>
            <p>Simulator seeds: Reference 42, Test 73.</p>
            <ResultTable title="Earlier simulator runs" results={state.previousChance.results} normalized={false} />
          </>}
          {state.previousChance.repeated && <>
            <p>Earlier repeated trials used master seed 42 and a 90-day follow-up.</p>
            <ResultTable title="Earlier repeated trials" results={state.previousChance.repeated} normalized={false} repeated />
          </>}
          {state.previousChance.compareIds && <p><a className="action-link" href={routeHref('compare')}>Find earlier saved scenarios in Compare</a></p>}
        </details>}
        <ol className="lesson-steps" aria-label="Lesson steps">
          {steps.map((step, index) => {
            const current = state.step === index
            const completed = state.completed || index < state.unlocked
            const status = current ? 'current' : completed ? 'completed' : 'upcoming'
            return <li key={step} data-step-status={status}>
              <button type="button" aria-current={current ? 'step' : undefined}
                disabled={index > state.unlocked} onClick={() => onProgress(id, visitStep(state, index))}>
                <span className="lesson-step-number">{index + 1}</span>
                {step}
                {status === 'completed' && <span aria-hidden="true" className="lesson-step-check">✓</span>}
                {status !== 'current' && <span className="sr-only"> ({status})</span>}
              </button>
            </li>
          })}
        </ol>
        <div className="lesson-body" ref={body} key={`${id}-${state.step}`}>
          {state.step === 0 && <>
            <h3 tabIndex={-1}>{lesson.question}</h3>
            <CitedParagraph text={lesson.background} />
            <details><summary>Scientific References</summary>
              <ScientificReferences ids={citationIds(lesson.background, lesson.takeaways,
                id === 'layers' ? layersResearch.limitations : '')} />
            </details>
          </>}
          {state.step === 1 && <>
            <h3 tabIndex={-1}>What do you predict?</h3><p>{lesson.question}</p>
            <div className="lesson-actions">
              {lessonHypotheses(lesson).map((choice) =>
                <button key={choice} type="button" aria-pressed={choice === state.hypothesis}
                  onClick={() => update({ hypothesis: choice })}>{choice}</button>)}
            </div>
            <label>Your hypothesis<textarea rows={2} maxLength={2000} value={state.hypothesis}
              onChange={(event) => update({ hypothesis: event.currentTarget.value })} /></label>
          </>}
          {state.step === 2 && <>
            <h3 tabIndex={-1}>Set up the comparison</h3>
            <dl className="lesson-design">
              <div><dt>Change</dt><dd>{lesson.variable}</dd></div>
              <div><dt>Measure</dt><dd>{lesson.dependent}</dd></div>
            </dl>
            <div className="lesson-conditions" aria-label="Reference and test conditions">
              <div><strong>Reference</strong><span>{lesson.control.label}</span></div>
              <div><strong>Test</strong><span>{lesson.test.label}</span></div>
            </div>
            {rows.filter(({ differs }) => differs).map((row) =>
              <p className="lesson-variable" key={row.label}>{row.label} <strong>{row.baseline} → {row.intervention}</strong></p>)}
            {id === 'crowding' && <p>The field area stays constant. The initial infectious count rises from 6 to 10 so both populations start at the same infectious proportion. Compare the percentage ever infected.</p>}
            <details><summary>Controlled variables</summary><p>{lessonCopy.controls}</p>
              <ul>{controlled.map((row) => <li key={row.label}>{row.label} · {row.baseline}</li>)}</ul>
            </details>
            <p>{lessonCopy.practice} In Experiment Lab, Reference appears as Baseline and Test appears as Intervention.</p>
            {id === 'chance' && <p>Each run starts with one infectious person. In the 100 paired trials, Reference and Test share settings and the same seed within each pair. Seeds vary between pairs. Use the histogram to look for trials with no secondary transmission.</p>}
            <div className="lesson-actions">
              <button type="button" onClick={() => onSimulate(lesson, 'baseline')}>Run reference in simulator</button>
              <button type="button" onClick={() => onSimulate(lesson, 'intervention')}>Run test in simulator</button>
              <button type="button" disabled={pending} onClick={() => onRepeat(lesson)}>Run paired trials</button>

            </div>
            {compareAction}
            <p>{state.repeated ? 'Paired trials recorded.' : `${Object.keys(state.results).length} of 2 simulator conditions recorded.`}</p>
          </>}
          {state.step === 3 && <>
            <h3 tabIndex={-1}>Record what happened</h3>
            {Object.keys(state.results).length > 0 && <ResultTable title="Simulator runs" results={state.results} normalized={normalized} />}
            {state.repeated && <ResultTable title="Mean outcomes across trials" results={state.repeated} normalized={normalized} repeated />}
            {id === 'flatten' && state.repeated && <p>In Experiment Lab, find the simulated day when the mean active-infections curve reaches its peak. The daily percentile bands show variation in active infections on each day.</p>}
            <RecordedResultNotes lesson={lesson} results={state.results} repeated={state.repeated} />
            <ReferenceExamples lesson={lesson} />
            <p>{lessonCopy.uncertainty}</p>
            {compareAction}
            <label>Observations<textarea rows={3} maxLength={4000} value={state.observations}
              onChange={(event) => update({ observations: event.currentTarget.value })} /></label>
          </>}
          {state.step === 4 && <>
            <h3 tabIndex={-1}>Reflect on the evidence</h3>
            <ul>{(id === 'chance' ? [
              'What range of cumulative infections did you see? Did any runs end without secondary transmission?',
              'What does agreement within a matched pair show? What does variation across pairs tell you?',
            ] : lesson.reflection).map((question) => <li key={question}>{question}</li>)}</ul>
            <label>Your reflection<textarea rows={4} maxLength={4000} value={state.reflection}
              onChange={(event) => update({ reflection: event.currentTarget.value })} /></label>
            {id === 'layers' && <details><summary>Real-world considerations and limitations</summary>
              <CitedParagraph text={layersResearch.limitations} />
            </details>}
            <details><summary>Key takeaways</summary><CitedParagraph text={lesson.takeaways} /></details>
          </>}
          {nextRequirement && <p className="lesson-requirement">{nextRequirement}</p>}
          <div className="lesson-actions">
            {state.step > 0 && <button type="button" onClick={() => onProgress(id, visitStep(state, state.step - 1))}>Back</button>}
            <button type="button" className="primary" disabled={!canAdvance(state) || (state.step === 4 && state.completed)}
              onClick={() => onProgress(id, advanceLesson(state))}>
              {state.step < 4 ? 'Continue' : state.completed ? 'Lesson completed' : 'Complete lesson'}
            </button>
          </div>
        </div>
        </div>
      </div>}
    </section>
  )
}
