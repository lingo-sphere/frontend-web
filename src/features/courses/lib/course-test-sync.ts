export type CourseTestType = 'challenge' | 'exercise' | 'post-mini' | 'final-test'

export interface CourseAssessmentConfig {
  duration_minutes?: number
  weights?: Record<string, number>
  minimum_scores?: Record<string, number>
}

export function resolveCourseTestPassingScore(params: {
  testType: CourseTestType | string
  challengePassingScore?: number
  postMiniPassingScore?: number
  finalTestPassingScore?: number
  serverPassingScore?: number | null
}): number {
  if (typeof params.serverPassingScore === 'number' && Number.isFinite(params.serverPassingScore)) {
    return params.serverPassingScore
  }
  if (params.testType === 'final-test') {
    return typeof params.finalTestPassingScore === 'number' && Number.isFinite(params.finalTestPassingScore)
      ? params.finalTestPassingScore
      : 70
  }
  if (params.testType === 'challenge') {
    return typeof params.challengePassingScore === 'number' && Number.isFinite(params.challengePassingScore)
      ? params.challengePassingScore
      : 80
  }
  if (params.testType === 'post-mini') {
    return typeof params.postMiniPassingScore === 'number' && Number.isFinite(params.postMiniPassingScore)
      ? params.postMiniPassingScore
      : 60
  }
  return 80
}

export function resolveCourseTestDurationMinutes(params: {
  testType: CourseTestType | string
  assessmentConfig?: CourseAssessmentConfig | null
  finalTestDurationMinutes?: number
  challengeDurationMinutes?: number
  fallbackDurationMinutes?: number
  serverDurationMinutes?: number | null
}): number {
  if (typeof params.serverDurationMinutes === 'number' && params.serverDurationMinutes > 0) {
    return params.serverDurationMinutes
  }
  if (
    params.assessmentConfig &&
    typeof params.assessmentConfig.duration_minutes === 'number' &&
    params.assessmentConfig.duration_minutes > 0
  ) {
    return params.assessmentConfig.duration_minutes
  }
  if (params.testType === 'final-test') {
    if (typeof params.finalTestDurationMinutes === 'number' && params.finalTestDurationMinutes > 0) {
      return params.finalTestDurationMinutes
    }
    if (typeof params.fallbackDurationMinutes === 'number' && params.fallbackDurationMinutes > 0) {
      return params.fallbackDurationMinutes
    }
    return 60
  }
  if (typeof params.challengeDurationMinutes === 'number' && params.challengeDurationMinutes > 0) {
    return params.challengeDurationMinutes
  }
  if (typeof params.fallbackDurationMinutes === 'number' && params.fallbackDurationMinutes > 0) {
    return params.fallbackDurationMinutes
  }
  return 15
}

export function resolveModuleHighestScore(
  testType: CourseTestType | string,
  moduleProgress?: {
    challenge_score?: number
    post_mini_score?: number
  } | null
): number {
  if (!moduleProgress) return 0
  if (testType === 'post-mini') {
    return Number(moduleProgress.post_mini_score || 0)
  }
  return Number(moduleProgress.challenge_score || 0)
}

export function filterModuleAttemptsByType<T extends { test_type?: string }>(
  attempts: T[] | undefined | null,
  testType: CourseTestType | string
): T[] {
  if (!Array.isArray(attempts)) return []
  return attempts.filter((item) => !item?.test_type || item.test_type === testType)
}
