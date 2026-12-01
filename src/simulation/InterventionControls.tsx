import { InfoTip } from '../InfoTip'
import type { Interventions } from './engine'

type Proportion = Exclude<keyof Interventions, 'isolationDelayDays'>

export function InterventionControls({ settings, onChange }: {
  settings: Interventions
  onChange: (settings: Partial<Interventions>) => void
}) {
  function proportion(key: Proportion, label: string) {
    const percent = Math.round(settings[key] * 100)
    return (
      <>
        <label htmlFor={key}>{label} <span aria-hidden="true">{percent}%</span></label>
        <input id={key} type="range" min="0" max="100" value={percent}
          aria-valuetext={`${percent} percent`}
          onChange={(event) => onChange({ [key]: event.currentTarget.valueAsNumber / 100 })} />
      </>
    )
  }

  return (
    <fieldset>
      <legend>Public health interventions</legend>
      <div className="intervention-group">
        <h3>Vaccination <InfoTip label="Vaccination"
          explanation="A share of initially susceptible people is vaccinated at day zero. Effectiveness lowers their risk per encounter. Partial protection allows breakthrough infections." /></h3>
        {proportion('vaccinationCoverage', 'Coverage')}
        {proportion('vaccineEffectiveness', 'Effectiveness against infection')}
      </div>
      <div className="intervention-group">
        <h3>Social distancing <InfoTip label="Social distancing"
          explanation="Each new proximity encounter has the selected chance of being skipped. A skipped encounter stays skipped until the pair separates." /></h3>
        {proportion('contactReduction', 'Contact reduction')}
      </div>
      <div className="intervention-group">
        <h3>Masking <InfoTip label="Masking"
          explanation="Reduces infection risk per eligible encounter by the selected fraction. This is a simplified model assumption with no universal real-world effectiveness value." /></h3>
        {proportion('maskingReduction', 'Transmission reduction')}
      </div>
      <div className="intervention-group">
        <h3>Isolation <InfoTip label="Isolation"
          explanation="Each infectious person has the selected chance of detection. After the delay, detected cases make no effective contacts until they recover." /></h3>
        {proportion('detectionProbability', 'Detection and isolation')}
        <label htmlFor="isolationDelayDays">Delay after infection <span aria-hidden="true">{settings.isolationDelayDays} days</span></label>
        <input id="isolationDelayDays" type="range" min="0" max="21" step="0.5"
          value={settings.isolationDelayDays} aria-valuetext={`${settings.isolationDelayDays} days`}
          onChange={(event) => onChange({ isolationDelayDays: event.currentTarget.valueAsNumber })} />
      </div>
    </fieldset>
  )
}
