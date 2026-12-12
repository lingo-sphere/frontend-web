// Tạo chuỗi điểm kiểm tra chương từ lượt thi đã chấm, giữ đúng nhóm khóa và chuẩn đạt từng bài.
import type { GrowthChartDataPoint } from '@/components/growth.area.chart'
import type { CourseTestAttemptItem } from '@/features/progress/types/course.test.attempt'

export interface ChapterCourseMetadata {
  title: string
  category?: string
  skills?: string[]
}

export interface ChapterChartSummary {
  latestScore: number | null
  avgScore: number | null
  passed: boolean | null
  benchmark: number | null
  passRate: number
  totalTests: number
}

export function getCourseSkillsMode(course?: ChapterCourseMetadata): '2SKILLS' | '4SKILLS' | null {
  if (course?.category === 'TOEIC_2_SKILLS') return '2SKILLS'
  if (course?.category === 'TOEIC_4_SKILLS') return '4SKILLS'
  const skills = course?.skills
  if (!skills?.includes('LISTENING') || !skills.includes('READING')) return null
  if (skills.includes('SPEAKING') && skills.includes('WRITING')) return '4SKILLS'
  if (!skills.includes('SPEAKING') && !skills.includes('WRITING')) return '2SKILLS'
  return null
}

function chapterKey(attempt: CourseTestAttemptItem): string {
  return JSON.stringify([attempt.course_id, attempt.module_id || attempt.order_index || null, attempt.test_type])
}

export function buildChapterAnalytics(
  attempts: CourseTestAttemptItem[],
  courses: ReadonlyMap<string, ChapterCourseMetadata>,
  { mode, courseId = 'all', isVi = true }: { mode?: '2SKILLS' | '4SKILLS'; courseId?: string; isVi?: boolean } = {},
): { points: GrowthChartDataPoint[]; summary: ChapterChartSummary } {
  const seen = new Set<string>()
  const filtered = attempts.filter(item => {
    const skillsMode = getCourseSkillsMode(courses.get(item.course_id))
    if (!['challenge', 'post-mini'].includes(item.test_type) || !skillsMode || (mode && skillsMode !== mode)) return false
    if (courseId !== 'all' && item.course_id !== courseId) return false
    if (typeof item.score !== 'number' || !Number.isFinite(item.score) || item.score < 0 || item.score > 100 ||
        typeof item.is_passed !== 'boolean' || !item.attempt_id || !Number.isFinite(Date.parse(item.submitted_at))) return false
    const key = JSON.stringify([chapterKey(item), item.attempt_id])
    if (seen.has(key)) return false
    seen.add(key)
    return true
  }).sort((a, b) => Date.parse(a.submitted_at) - Date.parse(b.submitted_at) || a.attempt_id.localeCompare(b.attempt_id))
  const totals = new Map<string, number>()
  const ordinal = new Map<string, number>()
  filtered.forEach(item => totals.set(chapterKey(item), (totals.get(chapterKey(item)) ?? 0) + 1))
  const validThreshold = (value?: number): value is number => typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 100
  const points = filtered.map(item => {
    const key = chapterKey(item)
    const current = (ordinal.get(key) ?? 0) + 1
    ordinal.set(key, current)
    const course = courses.get(item.course_id)!
    const skillsLabel = getCourseSkillsMode(course) === '4SKILLS' ? '4KN' : '2KN'
    const stage = item.test_type === 'challenge' ? (isVi ? 'Đầu chương' : 'Pre-chapter') : (isVi ? 'Cuối chương' : 'Post-chapter')
    const chapter = item.order_index && item.order_index > 0 ? `${isVi ? 'Chương' : 'Chapter'} ${item.order_index}` : (isVi ? 'Kiểm tra chương' : 'Chapter test')
    const repeat = (totals.get(key) ?? 0) > 1 ? ` · ${isVi ? 'Lần' : 'Attempt'} ${current}/${totals.get(key)}` : ''
    const date = new Date(item.submitted_at)
    const fullDate = new Intl.DateTimeFormat(isVi ? 'vi-VN' : 'en-GB', { dateStyle: 'short', timeStyle: 'short' }).format(date)
    return {
      id: JSON.stringify([key, item.attempt_id]),
      timestamp: item.submitted_at,
      label: `${date.getDate()}/${date.getMonth() + 1} · ${chapter} · ${stage}${repeat}`,
      value: item.score,
      date: fullDate,
      tag: `${skillsLabel} · ${stage}${repeat}`,
      tooltipTitle: `${course.title} · ${chapter}`,
      tooltipSubtitle: `${stage}${repeat}`,
      details: [
        { label: isVi ? 'Điểm nội bộ' : 'Internal score', value: `${item.score}/100` },
        { label: isVi ? 'Ngưỡng điểm tổng' : 'Overall score threshold', value: validThreshold(item.passing_score) ? `${item.passing_score}/100` : (isVi ? 'Không có dữ liệu lịch sử' : 'Historical threshold unavailable') },
        { label: isVi ? 'Kết quả' : 'Result', value: item.is_passed ? (isVi ? 'Đạt' : 'Passed') : (isVi ? 'Chưa đạt' : 'Not passed') },
        { label: isVi ? 'Ngày nộp' : 'Submitted', value: fullDate },
      ],
    }
  })
  const latest = filtered[filtered.length - 1]
  const thresholds = new Set(filtered.map(item => item.passing_score))
  const firstThreshold = filtered[0]?.passing_score
  return {
    points,
    summary: {
      latestScore: latest?.score ?? null,
      avgScore: filtered.length ? Math.round(filtered.reduce((sum, item) => sum + item.score, 0) / filtered.length * 10) / 10 : null,
      passed: latest?.is_passed ?? null,
      benchmark: thresholds.size === 1 && validThreshold(firstThreshold) ? firstThreshold : null,
      passRate: filtered.length ? Math.round(filtered.filter(item => item.is_passed).length / filtered.length * 100) : 0,
      totalTests: filtered.length,
    },
  }
}
