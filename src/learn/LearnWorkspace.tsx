import { routeHref } from '../navigation/routes'
import { compareSettings } from '../scenarios/comparison'
import { lessonConfig, lessonCopy, lessons, steps, type Lesson, type LessonOutcome, type LessonRole } from './content'
import { advanceLesson, canAdvance, emptyLesson, visitStep, type LessonProgress, type Progress } from './progress'

function ResultTable({ title, results, normalized }: {
  title: string
  results: Partial<Record<LessonRole, LessonOutcome>>
  normalized: boolean
}) {
  const format = (value: number) => value.toLocaleString(undefined, { maximumFractionDigits: 2 })
  return (
    <div className="comparison-results learn-results">
      <h3>{title}</h3>
      <div className="comparison-table-scroll" role="region" aria-label={title} tabIndex={0}>
        <table>
          <thead><tr><th scope="col">Condition</th><th scope="col">Ever infected</th>
            {!normalized && <><th scope="col">Cumulative</th><th scope="col">Peak infectious</th></>}
            <th scope="col">Runs</th>{Object.values(results).some((result) => result.range) && !normalized && <th scope="col">Cumulative range</th>}</tr></thead>
          <tbody>{Object.entries(results).map(([role, result]) =>
            <tr key={role}><th scope="row">{role === 'baseline' ? 'Reference' : 'Test'}</th><td>{format(result.percent)}%</td>
              {!normalized && <><td>{format(result.cumulative)}</td><td>{format(result.peak)}</td></>}
              <td>{result.samples}{result.incomplete ? ` (${result.incomplete} incomplete)` : ''}</td>
              {result.range && !normalized && <td>{result.range.map(format).join('–')}</td>}</tr>)}</tbody>
        </table>
      </div>
    </div>
  )
}

export function LearnWorkspace({ selectedId, progress, onProgress, onSimulate, onRepeat, onCompare, pending, storageError }: {
  selectedId?: string
  progress: Progress
  onProgress: (id: string, progress: LessonProgress) => void
  onSimulate: (lesson: Lesson, role: LessonRole) => void
  onRepeat: (lesson: Lesson) => void
  onCompare: (id: string) => void
  pending: boolean
  storageError: boolean
}) {
  const lesson = lessons.find((item) => item.id === selectedId) ??
    lessons.find((item) => progress[item.id] && !progress[item.id].completed) ?? lessons[0]
  const { id } = lesson
  const state = progress[id] ?? emptyLesson
  const baseline = lessonConfig(lesson, 'baseline')
  const intervention = lessonConfig(lesson, 'intervention')
  const rows = compareSettings(baseline, intervention)
  const controlled = rows.filter(({ differs }) => !differs)
  const normalized = baseline.population !== intervention.population
  const update = (changes: Partial<LessonProgress>) => onProgress(id, { ...state, ...changes })

  return (
    <section id="learn" className="compare-workspace learn-workspace" aria-labelledby="learn-title">
      <div className="compare-heading page-intro">
        <div><h1 id="learn-title">Learn</h1><p>Ask a question, test it in the lab, and record what the model shows.</p></div>
        <p>{lessons.filter((item) => progress[item.id]?.completed).length} of {lessons.length} completed</p>
      </div>
      {storageError && <p role="alert">Lesson progress is available for this session. Browser storage could not be accessed.</p>}
      <div className="panel lesson-panel">
        <label className="lesson-picker">Guided experiment
          <select value={id} onChange={(event) => window.location.hash = routeHref('learn', event.currentTarget.value)}>
            {lessons.map((item) => <option key={item.id} value={item.id}>
              {item.title}{progress[item.id]?.completed ? ' (completed)' : ''}
            </option>)}
          </select>
        </label>
        <div className="lesson-heading"><h3>{lesson.title}</h3><p>{lesson.objective}</p></div>
        <ol className="lesson-steps" aria-label="Lesson steps">
          {steps.map((step, index) => <li key={step}>
            <button type="button" aria-current={state.step === index ? 'step' : undefined}
              disabled={index > state.unlocked} onClick={() => onProgress(id, visitStep(state, index))}>{step}</button>
          </li>)}
        </ol>
        <div className="lesson-body" key={`${id}-${state.step}`}>
          {state.step === 0 && <>
            <h4>{lesson.question}</h4>
            <p>{lesson.background}</p>
            <details><summary>Scientific references</summary>
              {lesson.references.length ? <ul>{lesson.references.map((reference) =>
                <li key={reference.url}><a href={reference.url}>{reference.title}</a></li>)}</ul>
                : <p>[Research placeholder] Add independently verified scientific references here.</p>}
            </details>
          </>}
          {state.step === 1 && <>
            <h4>What do you predict?</h4><p>{lesson.question}</p>
            <div className="lesson-actions">
              {(id === 'chance' ? lessonCopy.chanceHypotheses : lessonCopy.hypotheses).map((choice) =>
                <button key={choice} type="button" aria-pressed={choice === state.hypothesis}
                  onClick={() => update({ hypothesis: choice })}>{choice}</button>)}
            </div>
            <label>Your hypothesis<textarea rows={2} maxLength={2000} value={state.hypothesis}
              onChange={(event) => update({ hypothesis: event.currentTarget.value })} /></label>
          </>}
          {state.step === 2 && <>
            <h4>Set up the comparison</h4>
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
            <details><summary>Controlled variables</summary><p>{lessonCopy.controls}</p>
              <ul>{controlled.map((row) => <li key={row.label}>{row.label} · {row.baseline}</li>)}</ul>
            </details>
            <p>{lessonCopy.practice}</p>
            {id === 'chance' && <p>In repeated trials, the two configurations match within each pair. Read the histogram for variation between seeds.</p>}
            <div className="lesson-actions">
              <button type="button" onClick={() => onSimulate(lesson, 'baseline')}>Run reference in simulator</button>
              <button type="button" onClick={() => onSimulate(lesson, 'intervention')}>Run test in simulator</button>
              <button type="button" disabled={pending} onClick={() => onRepeat(lesson)}>Run paired trials</button>
              <button type="button" onClick={() => onCompare(id)}>Open lesson scenarios in Compare</button>
            </div>
            <p>{state.repeated ? 'Paired trials recorded.' : `${Object.keys(state.results).length} of 2 simulator conditions recorded.`}</p>
          </>}
          {state.step === 3 && <>
            <h4>Record what happened</h4>
            {Object.keys(state.results).length > 0 && <ResultTable title="Simulator runs" results={state.results} normalized={normalized} />}
            {state.repeated && <ResultTable title="Mean outcomes across trials" results={state.repeated} normalized={normalized} />}
            <p>{lessonCopy.uncertainty}</p>
            {state.compareIds && <div><button type="button" onClick={() => onCompare(id)}>Open lesson scenarios in Compare</button></div>}
            <label>Observations<textarea rows={3} maxLength={4000} value={state.observations}
              onChange={(event) => update({ observations: event.currentTarget.value })} /></label>
          </>}
          {state.step === 4 && <>
            <h4>Reflect on the evidence</h4>
            <ul>{lesson.reflection.map((question) => <li key={question}>{question}</li>)}</ul>
            <label>Your reflection<textarea rows={4} maxLength={4000} value={state.reflection}
              onChange={(event) => update({ reflection: event.currentTarget.value })} /></label>
            <details><summary>Key takeaways</summary><p>{lesson.takeaways}</p></details>
          </>}
          <div className="lesson-actions">
            {state.step > 0 && <button type="button" onClick={() => onProgress(id, visitStep(state, state.step - 1))}>Back</button>}
            <button type="button" className="primary" disabled={!canAdvance(state) || (state.step === 4 && state.completed)}
              onClick={() => onProgress(id, advanceLesson(state))}>
              {state.step < 4 ? 'Continue' : state.completed ? 'Lesson completed' : 'Complete lesson'}
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
