import { SettingSlider } from '../SettingSlider'
import type { Interventions } from './engine'

type Proportion = Exclude<keyof Interventions, 'isolationDelayDays'>

export function InterventionControls({ settings, onChange, idPrefix = '' }: {
  idPrefix?: string
  settings: Interventions
  onChange: (settings: Partial<Interventions>) => void
}) {
  function proportion(key: Proportion, label: string, explanation: string) {
    return <SettingSlider id={idPrefix + key} label={label} explanation={explanation} unit="%"
      value={Math.round(settings[key] * 100)} onChange={(percent) => onChange({ [key]: percent / 100 })} />
  }

  return (
    <details className="settings-section">
      <summary>Public health interventions</summary>
      <div className="intervention-group">
        <h3>Vaccination</h3>
        {proportion('vaccinationCoverage', 'Coverage (% of initially susceptible)',
          'Share of people who start susceptible and receive the vaccine at day zero.')}
        {proportion('vaccineEffectiveness', 'Effectiveness against infection',
          'Reduces a vaccinated person’s chance of infection per encounter. Partial protection allows breakthroughs.')}
      </div>
      <div className="intervention-group">
        <h3>Social distancing</h3>
        {proportion('contactReduction', 'Contact reduction',
          'Chance that a new encounter is skipped, even if the two people stay close.')}
      </div>
      <div className="intervention-group">
        <h3>Masking</h3>
        {proportion('maskingReduction', 'Transmission reduction',
          'Hypothetical reduction in the chance of infection during an encounter that goes ahead.')}
      </div>
      <div className="intervention-group">
        <h3>Isolation</h3>
        {proportion('detectionProbability', 'Detection and isolation',
          'Chance an infectious person is detected. Once isolated, they make zero effective contacts until recovery.')}
        <SettingSlider id={idPrefix + 'isolationDelayDays'} label="Delay after infection" unit=" days"
          min={0} max={21} step={0.5} value={settings.isolationDelayDays}
          explanation="Time from infection to isolation for a detected case."
          onChange={(isolationDelayDays) => onChange({ isolationDelayDays })} />
      </div>
    </details>
  )
}
