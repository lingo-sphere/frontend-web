import type { TimeGrowth } from '../../progress/services/progress.service'

export type StudyDay = TimeGrowth['daily_breakdown_7d'][number]
const nonNegative = (value: unknown): number | null =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0 ? value : null

export function studyDayMetrics(day: StudyDay) {
  const questions = nonNegative(day.questions_attempted ?? day.attempts) ?? 0
  const hasActivity = day.has_activity === true || questions > 0 || (day.exercises_count ?? 0) > 0 || (day.time_spent_seconds ?? 0) > 0
  // A question is part of an activity, never a substitute for its count.
  const activities = nonNegative(day.exercises_count) ?? (hasActivity ? null : 0)
  const seconds = nonNegative(day.time_spent_seconds) ?? (hasActivity ? null : 0)
  const accuracy = questions > 0 && nonNegative(day.accuracy) !== null && day.accuracy <= 100 ? day.accuracy : null
  return { activities, questions, seconds, accuracy }
}

export function studyRhythmTotals(days: readonly StudyDay[]) {
  const metrics = days.map(studyDayMetrics)
  const sumKnown = (field: 'activities' | 'seconds') =>
    metrics.length && metrics.every(day => day[field] !== null)
      ? metrics.reduce((sum, day) => sum + day[field]!, 0) : null
  return { activities: sumKnown('activities'), seconds: sumKnown('seconds') }
}

export function studyRhythmTime(seconds: number | null) {
  if (seconds === null) return '—'
  const rounded = Math.round(seconds)
  return `${Math.floor(rounded / 60)}m ${rounded % 60}s`
}
