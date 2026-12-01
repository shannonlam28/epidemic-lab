import { STEPS_PER_DAY } from '../simulation/engine'
import { experimentEducation } from '../experiments/education'

export function ModelPage() {
  return (
    <article className="model-page" aria-labelledby="model-title">
      <header className="page-intro">
        <h1 id="model-title">Model</h1>
        <p>The rules behind Epidemic Lab’s fictional outbreaks and how to read the results.</p>
      </header>
      <div className="model-sections">
        <section>
          <h2>The SIR model</h2>
          <ol className="sir-states" aria-label="Disease state progression">
            <li><span className="dot susceptible" />Susceptible</li>
            <li><span className="dot infectious" />Infectious</li>
            <li><span className="dot recovered" />Recovered</li>
          </ol>
          <p>Every person occupies one of three states. Susceptible people may become infectious after an eligible encounter. Infectious people recover after the selected period and remain immune for the run. In this closed population, <var>S</var> + <var>I</var> + <var>R</var> = <var>N</var> at every step.</p>
          <p>If one person starts <var>k</var> eligible encounters in a step and each transmits with independent probability <var>p</var>, the chance of at least one transmission is 1 − (1 − <var>p</var>)<sup><var>k</var></sup>.</p>
        </section>
        <section>
          <h2>Agent-based simulation</h2>
          <p>Each point is one person moving at a constant speed and reflecting off the field boundaries. An encounter begins when an infectious and susceptible person come within range or first become eligible while already nearby. A pair gets one trial per eligible encounter. Separating and meeting again can start a new encounter. Newly infected people can transmit from the following step.</p>
          <p>The engine advances {STEPS_PER_DAY} fixed steps per simulated day. Playback speed controls how quickly those steps appear. The same settings and seed reproduce the same sequence.</p>
        </section>
        <section>
          <h2>Intervention mechanics</h2>
          <dl className="model-mechanics">
            <div><dt>Vaccination</dt><dd>At day zero, a seeded share of initially susceptible people is vaccinated. For vaccinated recipients, the selected effectiveness reduces infection risk per eligible encounter.</dd></div>
            <div><dt>Social distancing</dt><dd>Each new encounter has the selected chance of being skipped. A skipped encounter stays skipped until the pair separates.</dd></div>
            <div><dt>Masking</dt><dd>The selected reduction lowers the transmission probability per eligible encounter.</dd></div>
            <div><dt>Isolation</dt><dd>Detection is sampled once per case. After the selected delay, an isolated person has no effective contacts until recovery.</dd></div>
          </dl>
          <p>Isolation and distancing determine whether a transmission trial occurs. When it does, the trial probability is <var>p</var> × (1 − masking reduction) × (1 − vaccine effectiveness). The vaccine term uses zero effectiveness for an unvaccinated recipient.</p>
        </section>
        <section>
          <h2>Statistical methodology</h2>
          <p>Compare reports the results of two individual runs. Experiment Lab repeats the comparison with a reproducible sequence of paired seeds. {experimentEducation.seed}</p>
          <p>Histograms count runs in each outcome range. Box plots show the median, middle half, and full observed range. Mean curves average active infections by simulated day, and shaded bands show the 5th and 95th percentiles. {experimentEducation.variability}</p>
          <p>Outbreaks still active at the follow-up limit contribute observed results through that day. {experimentEducation.duration}</p>
        </section>
        <section>
          <h2>Assumptions and limitations</h2>
          <p>The model assumes equal baseline susceptibility, equal infectiousness, a fixed infectious period, and immunity through the end of the run. It omits latency, households, and real-world contact patterns. Intervention values are hypothetical classroom inputs. Isolation assumes complete prevention of effective contacts throughout the isolation period.</p>
        </section>
        <section>
          <h2>Scientific references</h2>
          <ul>
            <li><a href="https://doi.org/10.1098/rspa.1927.0118">Kermack and McKendrick (1927), A Contribution to the Mathematical Theory of Epidemics</a></li>
            <li><a href="https://www.cdc.gov/field-epi-manual/php/chapters/describing-epi-data.html">CDC Field Epidemiology Manual, Describing Epidemiologic Data</a></li>
          </ul>
          <p>The CDC reference describes field outbreak data. Epidemic Lab’s active-infections curves show the number currently infectious at each time.</p>
        </section>
      </div>
    </article>
  )
}
