import type { GrowthChartDataPoint } from '@/components/growth.area.chart'
import type { CourseTestAttemptItem } from '@/features/progress/types/course.test.attempt'
import { getCourseSkillsMode, type ChapterCourseMetadata } from './course.chapter.analytics'
import { tUi, uiLocale } from '@/i18n/ui.text'

export type CourseGrowthView = 'internal' | 'chapter' | 'final'
export type CourseGrowthSkill = 'lr' | 'speaking' | 'writing'
export type CourseGrowthMode = '2SKILLS' | '4SKILLS'

export interface CourseGrowthAttempt {
  attempt: CourseTestAttemptItem
  courseTitle: string
  mode: CourseGrowthMode
  stage: 'chapter' | 'final'
  title: string
  shortLabel: string
  ordinal: number
  internalScore: number | null
  lr: number | null
  speaking: number | null
  writing: number | null
  date: string
  shortDate: string
}

const scoreInRange = (value: unknown, max: number): number | null =>
  typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= max ? value : null

export function buildCourseGrowthAttempts(
  attempts: CourseTestAttemptItem[],
  courses: ReadonlyMap<string, ChapterCourseMetadata>,
): CourseGrowthAttempt[] {
  const seen = new Set<string>()
  const counts = new Map<string, number>()
  return [...attempts]
    .filter(attempt => {
      if (!['challenge', 'post-mini', 'post-mini-test', 'final-test'].includes(attempt.test_type) || !attempt.attempt_id) return false
      const key = JSON.stringify([attempt.course_id, attempt.test_type, attempt.attempt_id])
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
    .sort((a, b) => (Date.parse(a.submitted_at) || 0) - (Date.parse(b.submitted_at) || 0))
    .map(attempt => {
      const course = courses.get(attempt.course_id)
      const estimate = attempt.toeic_estimate
      const mode = getCourseSkillsMode(course) ?? (
        attempt.skill_scores?.SPEAKING != null || attempt.skill_scores?.WRITING != null ||
        estimate?.speaking_scaled_score != null || estimate?.writing_scaled_score != null ? '4SKILLS' : '2SKILLS'
      )
      const stage = attempt.test_type === 'final-test' ? 'final' : 'chapter'
      const scope = JSON.stringify([attempt.course_id, stage, stage === 'chapter' ? attempt.module_id || attempt.order_index || '' : '', attempt.test_type])
      const ordinal = (counts.get(scope) || 0) + 1
      counts.set(scope, ordinal)
      const chapter = typeof attempt.order_index === 'number' && attempt.order_index > 0 ? attempt.order_index : null
      const title = stage === 'final' ? tUi('Thi cuối khóa') : chapter ? tUi('Kiểm tra chương {{v0}}', { v0: chapter }) : tUi('Kiểm tra chương')
      const parsedDate = new Date(attempt.submitted_at)
      const validDate = Number.isFinite(parsedDate.getTime())
      return {
        attempt,
        courseTitle: course?.title || tUi('Khóa học'),
        mode,
        stage,
        ordinal,
        title,
        shortLabel: stage === 'final' ? tUi('Cuối khóa · L{{v0}}', { v0: ordinal }) : chapter
          ? tUi('Ch{{v0}} · L{{v1}}', { v0: chapter, v1: ordinal }) : tUi('Chương · L{{v0}}', { v0: ordinal }),
        internalScore: scoreInRange(attempt.score, 100),
        lr: scoreInRange(estimate?.total_scaled_score, 990),
        speaking: scoreInRange(estimate?.speaking_scaled_score, 200),
        writing: scoreInRange(estimate?.writing_scaled_score, 200),
        date: validDate ? new Intl.DateTimeFormat(uiLocale(), { dateStyle: 'short', timeStyle: 'short' }).format(parsedDate) : '—',
        shortDate: validDate ? new Intl.DateTimeFormat(uiLocale(), { day: '2-digit', month: '2-digit' }).format(parsedDate) : '',
      }
    })
}

export function courseGrowthPoints(rows: CourseGrowthAttempt[], view: CourseGrowthView, skill: CourseGrowthSkill): GrowthChartDataPoint[] {
  return rows.flatMap(row => {
    if (view !== 'internal' && row.stage !== view) return []
    const value = view === 'internal' ? row.internalScore : row[skill]
    if (value === null) return []
    const details = [
      { label: tUi('Khóa học'), value: row.courseTitle },
      { label: tUi('Điểm bài làm'), value: row.internalScore === null ? '—' : `${row.internalScore}/100` },
      { label: tUi('TOEIC L&R ước tính'), value: row.lr === null ? '—' : `${row.lr}/990` },
    ]
    if (row.mode === '4SKILLS') details.push(
      { label: 'Speaking', value: row.speaking === null ? '—' : `${row.speaking}/200` },
      { label: 'Writing', value: row.writing === null ? '—' : `${row.writing}/200` },
    )
    return [{
      id: JSON.stringify([row.attempt.course_id, row.attempt.test_type, row.attempt.attempt_id]),
      timestamp: row.attempt.submitted_at,
      label: row.shortDate ? `${row.shortDate} · ${row.shortLabel}` : row.shortLabel,
      value,
      date: row.date,
      tag: row.stage === 'final' ? tUi('Cuối khóa') : tUi('Kiểm tra chương'),
      tooltipTitle: `${row.title} · ${tUi('Lần {{v0}}', { v0: row.ordinal })}`,
      tooltipSubtitle: row.courseTitle,
      details,
    }]
  })
}
