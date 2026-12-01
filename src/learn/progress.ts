import { steps, type LessonOutcome, type LessonRole } from './content.ts'

export interface LessonProgress {
  step: number
  unlocked: number
  hypothesis: string
  observations: string
  reflection: string
  completed: boolean
  results: Partial<Record<LessonRole, LessonOutcome>>
  compareIds?: Partial<Record<LessonRole, string>>
  repeated?: Record<LessonRole, LessonOutcome>
}

export type Progress = Record<string, LessonProgress>
export const emptyLesson: LessonProgress = {
  step: 0, unlocked: 0, hypothesis: '', observations: '', reflection: '', completed: false, results: {},
}

export function canAdvance(progress: LessonProgress) {
  if (progress.step === 1) return !!progress.hypothesis.trim()
  if (progress.step === 2) return !!progress.repeated || !!(progress.results.baseline && progress.results.intervention)
  if (progress.step === 4) return !!progress.reflection.trim()
  return true
}

export function advanceLesson(progress: LessonProgress): LessonProgress {
  if (!canAdvance(progress)) return progress
  if (progress.step === steps.length - 1) return { ...progress, completed: true }
  const step = progress.step + 1
  return { ...progress, step, unlocked: Math.max(step, progress.unlocked) }
}

export function visitStep(progress: LessonProgress, step: number): LessonProgress {
  return Number.isInteger(step) && step >= 0 && step <= progress.unlocked ? { ...progress, step } : progress
}

const key = 'epidemic-lab.learn.v1'

export function readProgress(storage: Pick<Storage, 'getItem'>): Progress {
  const raw = storage.getItem(key)
  if (!raw) return {}
  const data: unknown = JSON.parse(raw)
  if (!data || typeof data !== 'object' || Array.isArray(data)) return {}
  return Object.fromEntries(Object.entries(data).filter(([, value]) =>
    value && Number.isInteger(value.step) && Number.isInteger(value.unlocked) &&
    value.step >= 0 && value.step <= value.unlocked && value.unlocked < steps.length &&
    typeof value.hypothesis === 'string' && typeof value.observations === 'string' &&
    typeof value.reflection === 'string' && value.results && typeof value.results === 'object'))
}

export function saveProgress(storage: Pick<Storage, 'setItem'>, progress: Progress) {
  storage.setItem(key, JSON.stringify(progress))
}
