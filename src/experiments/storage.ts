import type { ExperimentResult } from './runner'

const KEY = 'epidemic-lab.experiments.v1'

export interface SavedExperiment {
  id: string
  name: string
  result: ExperimentResult
}

export function readExperiments(storage: Pick<Storage, 'getItem'>): SavedExperiment[] {
  const raw = storage.getItem(KEY)
  if (!raw) return []
  const list = JSON.parse(raw) as SavedExperiment[]
  if (!Array.isArray(list) || list.some((item) =>
    !item || typeof item.id !== 'string' || typeof item.name !== 'string' ||
    !item.result?.input?.baseline?.interventions || !item.result.input.intervention?.interventions ||
    !Array.isArray(item.result.pairs) || !item.result.pairs.length || item.result.pairs.length !== item.result.input.trials ||
    item.result.pairs.some((pair) => !Array.isArray(pair.baseline?.daily) || !Array.isArray(pair.intervention?.daily)))) {
    throw new Error('Saved experiments could not be read.')
  }
  return list
}

export function saveExperiment(storage: Pick<Storage, 'getItem' | 'setItem'>, entry: SavedExperiment) {
  const updated = [...readExperiments(storage), entry]
  storage.setItem(KEY, JSON.stringify(updated))
  return updated
}
