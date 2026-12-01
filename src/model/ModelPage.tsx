import { STEPS_PER_DAY } from '../simulation/engine'
import { experimentEducation } from '../experiments/education'

const sections = [
  ['sir', 'The SIR model'],
  ['agents', 'Agent-based simulation'],
  ['interventions', 'Intervention mechanics'],
  ['methods', 'Statistical methodology'],
  ['limitations', 'Assumptions and limitations'],
  ['references', 'Scientific references'],
] as const

export function ModelPage() {
  return (
    <article className="model-page" aria-labelledby="model-title">
      <header className="page-intro">
        <h1 id="model-title">Model</h1>
        <p>The rules behind Epidemic Lab’s fictional outbreaks and how to read the results.</p>
      </header>
      <div className="model-layout">
        <nav className="model-contents" aria-label="Model contents">
          <h2>On this page</h2>
          {sections.map(([id, label]) => <button type="button" key={id} onClick={() => {
            const heading = document.getElementById(`model-${id}`)
            heading?.focus({ preventScroll: true })
            heading?.scrollIntoView({ block: 'start' })
          }}>{label}</button>)}
        </nav>
        <div className="model-sections">
        <section>
          <h2 id="model-sir" tabIndex={-1}>The SIR model</h2>
          <ol className="sir-states" aria-label="Disease state progression">
            <li className="state-s"><strong>S</strong><span>Susceptible</span></li>
            <li className="state-i"><strong>I</strong><span>Infectious</span></li>
            <li className="state-r"><strong>R</strong><span>Recovered</span></li>
          </ol>
          <p>Every person occupies one of three states. Susceptible people may become infectious after an eligible encounter. Infectious people recover after the selected period and remain immune for the run.</p>
          <figure className="model-equation">
            <p><var>S</var> + <var>I</var> + <var>R</var> = <var>N</var></p>
            <figcaption>The three state counts add up to the fixed population size, <var>N</var>, at every step.</figcaption>
          </figure>
          <p>If one person starts <var>k</var> eligible encounters in a step and each transmits with independent probability <var>p</var>, the chance of at least one transmission is:</p>
          <figure className="model-equation"><p>1 − (1 − <var>p</var>)<sup><var>k</var></sup></p>
            <figcaption><var>p</var> is the per-encounter probability. <var>k</var> is the number of eligible encounters.</figcaption>
          </figure>
        </section>
        <section>
          <h2 id="model-agents" tabIndex={-1}>Agent-based simulation</h2>
          <p>Each point is one person moving at a constant speed and reflecting off the field boundaries. An encounter begins when an infectious and susceptible person come within range or first become eligible while already nearby. A pair gets one trial per eligible encounter. Separating and meeting again can start a new encounter. Newly infected people can transmit from the following step.</p>
          <p>The engine advances {STEPS_PER_DAY} fixed steps per simulated day. Playback speed controls how quickly those steps appear. The same settings and seed reproduce the same sequence.</p>
        </section>
        <section>
          <h2 id="model-interventions" tabIndex={-1}>Intervention mechanics</h2>
          <dl className="model-mechanics">
            <div><dt>Vaccination</dt><dd>At day zero, a seeded share of initially susceptible people is vaccinated. For vaccinated recipients, the selected effectiveness reduces infection risk per eligible encounter.</dd></div>
            <div><dt>Social distancing</dt><dd>Each new encounter has the selected chance of being skipped. A skipped encounter stays skipped until the pair separates.</dd></div>
            <div><dt>Masking</dt><dd>The selected reduction lowers the transmission probability per eligible encounter.</dd></div>
            <div><dt>Isolation</dt><dd>Detection is sampled once per case. After the selected delay, an isolated person has no effective contacts until recovery.</dd></div>
          </dl>
          <p>Isolation and distancing determine whether a transmission trial occurs. When it does, the trial probability is:</p>
          <figure className="model-equation">
            <p><var>p</var> × (1 − masking reduction) × (1 − vaccine effectiveness)</p>
            <figcaption><var>p</var> is the baseline transmission probability. The vaccine term uses zero effectiveness for an unvaccinated recipient.</figcaption>
          </figure>
        </section>
        <section>
          <h2 id="model-methods" tabIndex={-1}>Statistical methodology</h2>
          <p>Compare reports the results of two individual runs. Experiment Lab repeats the comparison with a reproducible sequence of paired seeds. {experimentEducation.seed}</p>
          <p>Histograms count runs in each outcome range. Box plots show the median, middle half, and full observed range. Mean curves average active infections by simulated day, and shaded bands show the 5th and 95th percentiles. {experimentEducation.variability}</p>
          <p>Outbreaks still active at the follow-up limit contribute observed results through that day. {experimentEducation.duration}</p>
        </section>
        <section>
          <h2 id="model-limitations" tabIndex={-1}>Assumptions and limitations</h2>
          <p>The model assumes equal baseline susceptibility, equal infectiousness, a fixed infectious period, and immunity through the end of the run. It omits latency, households, and real-world contact patterns. Intervention values are hypothetical classroom inputs. Isolation assumes complete prevention of effective contacts throughout the isolation period.</p>
        </section>
        <section>
          <h2 id="model-references" tabIndex={-1}>Scientific references</h2>
          <ul>
            <li><a href="https://doi.org/10.1098/rspa.1927.0118">Kermack and McKendrick (1927), A Contribution to the Mathematical Theory of Epidemics</a></li>
            <li><a href="https://www.cdc.gov/field-epi-manual/php/chapters/describing-epi-data.html">CDC Field Epidemiology Manual, Describing Epidemiologic Data</a></li>
          </ul>
          <p>The CDC reference describes field outbreak data. Epidemic Lab’s active-infections curves show the number currently infectious at each time.</p>
        </section>
        </div>
      </div>
    </article>
  )
}
