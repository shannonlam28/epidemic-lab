import { steps, type LessonOutcome, type LessonRole } from './content.ts'

type RecordedEvidence = Pick<LessonProgress, 'results' | 'repeated' | 'compareIds'>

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
  crowdingRevision?: 2
  previousCrowding?: RecordedEvidence
  chanceRevision?: 2
  previousChance?: RecordedEvidence
}

export type Progress = Record<string, LessonProgress>
export const emptyLesson: LessonProgress = {
  step: 0, unlocked: 0, hypothesis: '', observations: '', reflection: '', completed: false, results: {},
}

export function initialLessonProgress(id: string): LessonProgress {
  if (id === 'chance') return { ...emptyLesson, chanceRevision: 2 }
  if (id === 'crowding') return { ...emptyLesson, crowdingRevision: 2 }
  return emptyLesson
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

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function validOutcome(value: unknown): boolean {
  if (!record(value)) return false
  return ['cumulative', 'peak', 'percent', 'samples'].every((key) =>
    typeof value[key] === 'number' && Number.isFinite(value[key])) &&
    (value.peakDay === undefined || (typeof value.peakDay === 'number' && Number.isFinite(value.peakDay))) &&
    (value.range === undefined || (Array.isArray(value.range) && value.range.length === 2 &&
      value.range.every((item) => typeof item === 'number' && Number.isFinite(item))))
}

function validProgress(value: unknown): value is LessonProgress {
  if (!record(value)) return false
  const { step, unlocked, hypothesis, observations, reflection, completed, results, repeated, compareIds } = value
  return typeof step === 'number' && typeof unlocked === 'number' && Number.isInteger(step) &&
    Number.isInteger(unlocked) && step >= 0 && step <= unlocked && unlocked < steps.length &&
    typeof hypothesis === 'string' && typeof observations === 'string' && typeof reflection === 'string' &&
    typeof completed === 'boolean' && record(results) && Object.values(results).every(validOutcome) &&
    (repeated === undefined || (record(repeated) && validOutcome(repeated.baseline) && validOutcome(repeated.intervention))) &&
    (compareIds === undefined || (record(compareIds) && Object.values(compareIds).every((id) => typeof id === 'string')))
}

export function readProgress(storage: Pick<Storage, 'getItem'>): Progress {
  const raw = storage.getItem(key)
  if (raw === null) return {}
  const data: unknown = JSON.parse(raw)
  if (!record(data) || !Object.values(data).every(validProgress)) throw new Error('Unreadable lesson progress.')
  const progress = data as Progress
  const crowding = progress.crowding
  if (crowding && crowding.crowdingRevision !== 2) {
    const { results, repeated, compareIds } = crowding
    const hasEarlierEvidence = Object.keys(results).length > 0 || !!repeated || !!compareIds
    progress.crowding = {
      ...crowding,
      crowdingRevision: 2,
      ...(hasEarlierEvidence ? {
        previousCrowding: { results, repeated, compareIds },
        results: {}, repeated: undefined, compareIds: undefined,
        step: Math.min(crowding.step, 2), unlocked: Math.min(crowding.unlocked, 2), completed: false,
      } : {}),
    }
  }
  const chance = progress.chance
  if (chance && chance.chanceRevision !== 2) {
    const { results, repeated, compareIds } = chance
    progress.chance = {
      ...chance,
      chanceRevision: 2,
      ...(Object.keys(results).length > 0 || repeated || compareIds ? {
        previousChance: { results, repeated, compareIds },
        results: {}, repeated: undefined, compareIds: undefined,
      } : {}),
    }
  }
  return progress
}

export function saveProgress(storage: Pick<Storage, 'setItem'>, progress: Progress) {
  storage.setItem(key, JSON.stringify(progress))
}

export interface ProgressSession {
  progress: Progress
  blocked: boolean
  error: boolean
}

export function loadProgressSession(storage: Pick<Storage, 'getItem'>): ProgressSession {
  try { return { progress: readProgress(storage), blocked: false, error: false } }
  catch { return { progress: {}, blocked: true, error: true } }
}

export function persistProgressSession(storage: Pick<Storage, 'setItem'>, session: ProgressSession) {
  if (!session.blocked) saveProgress(storage, session.progress)
}

export function resetProgressSession(storage: Pick<Storage, 'setItem'>): ProgressSession {
  saveProgress(storage, {})
  return { progress: {}, blocked: false, error: false }
}

export function lessonCompareIds(progress: Progress, lessonId?: string) {
  return lessonId ? progress[lessonId]?.compareIds : undefined
}
