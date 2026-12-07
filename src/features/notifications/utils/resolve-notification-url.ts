// Chuẩn hóa và suy luận đường dẫn trang đích cho từng loại thông báo trên frontend-web.
import type { Notification } from '@/features/notifications/types/notification'

function normalizeLegacyUrl(rawUrl: string, data: Record<string, unknown>): string {
  const trimmed = rawUrl.trim()
  if (!trimmed) return ''

  let path = trimmed
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const parsed = new URL(trimmed)
      path = `${parsed.pathname}${parsed.search}${parsed.hash}`
    } catch {
      return trimmed
    }
  }

  const examAttemptMatch = path.match(/^\/exams\/attempts\/([^/]+)(?:\/result)?\/?$/)
  if (examAttemptMatch) {
    return `/exam-history/${examAttemptMatch[1]}`
  }

  if (/^\/vocabulary\/reviews\/?$/.test(path)) {
    return '/vocabulary'
  }

  if (/^\/courses\/lessons\/[^/]+\/?$/.test(path)) {
    const courseId = typeof data.course_id === 'string' && data.course_id ? data.course_id : ''
    return courseId ? `/course/${courseId}` : '/courses'
  }

  return path.startsWith('/') ? path : `/${path}`
}

function detectPracticeSkill(notif: Notification, data: Record<string, unknown>): 'writing' | 'speaking' | null {
  const skillRaw = typeof data.skill === 'string' ? data.skill.toUpperCase() : ''
  if (skillRaw === 'WRITING' || skillRaw === 'SPEAKING') {
    return skillRaw.toLowerCase() as 'writing' | 'speaking'
  }

  const combined = `${notif.notification_type || ''} ${notif.title || ''} ${notif.title_vi || ''}`.toUpperCase()
  if (combined.includes('WRITING')) return 'writing'
  if (combined.includes('SPEAKING')) return 'speaking'
  return null
}

/**
 * Trả về route nội bộ tương ứng với thông báo (ưu tiên action_url đã chuẩn hóa,
 * fallback theo notification_type / category / source_service / source_id cho dữ liệu cũ).
 */
export function resolveNotificationUrl(notif: Notification): string | null {
  const data = (notif.data || {}) as Record<string, unknown>

  if (typeof notif.action_url === 'string' && notif.action_url.trim()) {
    const normalized = normalizeLegacyUrl(notif.action_url, data)
    if (normalized) return normalized
  }

  const type = (notif.notification_type || '').toUpperCase()
  const category = (notif.notification_category || '').toUpperCase()
  const sourceService = (notif.source_service || '').toUpperCase()
  const sourceId = notif.source_id ? String(notif.source_id) : ''

  // 1. Luyện tập Writing / Speaking
  if (
    category === 'PRACTICE' ||
    sourceService === 'PRACTICE' ||
    type.includes('PRACTICE') ||
    type.includes('WRITING') ||
    type.includes('SPEAKING')
  ) {
    const skill = detectPracticeSkill(notif, data)
    const submissionId =
      (typeof data.submission_id === 'string' && data.submission_id) ||
      (typeof data.attempt_id === 'string' && data.attempt_id) ||
      sourceId

    if (type.includes('FAILED')) {
      return skill ? `/${skill}/history` : '/practice'
    }
    if (skill && submissionId) {
      return `/${skill}/result/${submissionId}`
    }
    if (skill) {
      return `/${skill}`
    }
    return '/practice'
  }

  // 2. Bài thi TOEIC
  if (category === 'EXAM' || sourceService === 'EXAM' || type.includes('TOEIC') || type.includes('EXAM')) {
    const attemptId = (typeof data.attempt_id === 'string' && data.attempt_id) || sourceId
    return attemptId ? `/exam-history/${attemptId}` : '/exam-history'
  }

  // 3. Khóa học & tiến độ chương/bài học
  if (
    category === 'COURSE' ||
    sourceService === 'COURSE' ||
    sourceService === 'PROGRESS' ||
    type.includes('COURSE') ||
    type.includes('LESSON')
  ) {
    const courseId =
      (typeof data.course_id === 'string' && data.course_id) ||
      (type !== 'LESSON_COMPLETED' ? sourceId : '')
    return courseId ? `/course/${courseId}` : '/courses'
  }

  // 4. Từ vựng & SRS
  if (
    category === 'VOCABULARY' ||
    sourceService === 'VOCABULARY' ||
    type.includes('SRS') ||
    type.includes('VOCAB') ||
    type.includes('DECK') ||
    type.includes('CARDS')
  ) {
    return '/vocabulary'
  }

  // 5. Gamification & Streak
  if (type === 'STREAK_REMINDER') {
    return '/practice'
  }
  if (
    category === 'GAMIFICATION' ||
    type.includes('STREAK') ||
    type.includes('ACHIEVEMENT') ||
    type.includes('LEVEL_UP')
  ) {
    return '/progress'
  }

  // 6. Gói đăng ký & Thanh toán
  if (category === 'SUBSCRIPTION' || type.includes('PAYMENT') || type.includes('SUBSCRIPTION')) {
    return '/courses'
  }

  // 7. Tài khoản & Bảo mật
  if (type === 'WELCOME_EMAIL') {
    return '/placement-test'
  }
  if (category === 'AUTH' || type.includes('SECURITY') || type.includes('PASSWORD') || type.includes('LOGIN') || type.includes('TWO_FACTOR')) {
    return '/settings'
  }

  // 8. AI & Nhắc nhở chung
  if (category === 'AI' || type.startsWith('AI_')) {
    return '/ai-learning'
  }
  if (type.includes('STUDY_REMINDER') || type.includes('DAILY_GOAL')) {
    return '/courses'
  }

  return null
}
