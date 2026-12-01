import type { CSSProperties } from 'react'

export function SettingSlider({ id, label, explanation, value, min = 0, max = 100, step = 1, unit = '', onChange }: {
  id: string
  label: string
  explanation: string
  value: number
  min?: number
  max?: number
  step?: number
  unit?: string
  onChange: (value: number) => void
}) {
  const display = `${value}${unit}`
  const style = { '--range-fill': `${max > min ? (value - min) / (max - min) * 100 : 0}%` } as CSSProperties
  return (
    <div className="setting">
      <label htmlFor={id}>{label} <span aria-hidden="true">{display}</span></label>
      <input id={id} type="range" min={min} max={max} step={step} value={value} style={style}
        aria-valuetext={display} aria-describedby={`${id}-help`}
        onChange={(event) => onChange(event.currentTarget.valueAsNumber)} />
      <small id={`${id}-help`} className="setting-help">{explanation}</small>
    </div>
  )
}
