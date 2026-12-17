// Trang chủ phân tích học tập LingoSphere thiết kế theo phong cách dashboard Cuba Next.js hiện đại.
'use client'

import { useMemo, useState } from 'react'
import { useNavigate } from '@/lib/navigation'
import { DashboardSkeleton } from '@/components/skeletons/page.skeleton'
import { useProgressData } from '@/features/progress/hooks/use.progress.data'
import type { SkillsSummary, TimePeriod } from '@/features/progress/services/progress.service'
import { usePracticeDashboardQuery, useAdaptiveRecommendationsQuery } from '@/features/progress/hooks/use.progress.query'
import { useVocabularyDashboard } from '@/features/vocabulary/hooks/use.vocabulary.dashboard'
import { GogoWelcomeHero } from '@/features/dashboard/components/gogo/gogo.welcome.hero'
import { GogoStatsGrid } from '@/features/dashboard/components/gogo/gogo.stats.grid'
import { GogoGrowthChartCard } from '@/features/dashboard/components/gogo/gogo.growth.chart.card'
import { getCourseSkillsMode, type ChapterCourseMetadata } from '@/features/progress/utils/course.chapter.analytics'
import { GogoGrowthVelocityCard } from '@/features/dashboard/components/gogo/gogo.growth.velocity.card'
import { GogoDailyPracticeCard } from '@/features/dashboard/components/gogo/gogo.daily.practice.card'
import { GogoConfigurationCard, type GoalSkillMode, type SkillGoalSummary } from '@/features/dashboard/components/gogo/gogo.configuration.card'
import { GogoContinueCoursesCard } from '@/features/dashboard/components/gogo/gogo.continue.courses.card'
import { GogoCurrenciesCard } from '@/features/dashboard/components/gogo/gogo.currencies.card'
import { GogoVocabularyDonutCard } from '@/features/dashboard/components/gogo/gogo.vocabulary.donut.card'
import { GogoLearningProcessesCard } from '@/features/dashboard/components/gogo/gogo.learning.processes.card'
import { GogoSkillsRadarCard } from '@/features/dashboard/components/gogo/gogo.skills.radar.card'
import { GogoWeaknessStatusCard, type HomeWeaknessItem } from '@/features/dashboard/components/gogo/gogo.weakness.status.card'
import { GogoRecentAssessmentsCard } from '@/features/dashboard/components/gogo/gogo.recent.assessments.card'

export default function HomeAppPage() {
  const navigate = useNavigate()
  const [selectedPeriod, setSelectedPeriod] = useState<TimePeriod>('7d')

  const {
    isLoading,
    activeUser,
    enrolledCourseCards,
    metrics,
    recentActivities,
    vocabStats,
    listeningScore,
    readingScore,
    speakingScore,
    writingScore,
    toeicAttempts,
    testAttempts,
    testAttemptsLoading,
    testAttemptsError,
    coursesMap,
  } = useProgressData(navigate)

  const userId = activeUser?.user_id
  const { data: practiceDashboardRes } = usePracticeDashboardQuery(userId, selectedPeriod, Boolean(userId))
  const { data: adaptiveRecommendations } = useAdaptiveRecommendationsQuery(userId, 4, Boolean(userId))
  const { data: vocabDashboardData } = useVocabularyDashboard(selectedPeriod)

  const practiceDashboard = practiceDashboardRes || null
  const dashboardSkills = practiceDashboard?.analytics?.skills || practiceDashboard?.skills
  const skillsSummary: SkillsSummary | null = dashboardSkills
    ? {
        period: selectedPeriod,
        skills: dashboardSkills,
      }
    : null
  const allWeaknesses: HomeWeaknessItem[] = [
    ...(practiceDashboard?.analytics?.weaknesses || []),
    ...(practiceDashboard?.top_weaknesses || []),
  ]

  const baselineScore =
    Number(
      activeUser?.placement_test_score ||
        activeUser?.placement_2skills_test_score ||
        activeUser?.placement_4skills_test_score,
    ) || 0

  const growthCourses = useMemo(() => {
    const courses = new Map<string, ChapterCourseMetadata>(enrolledCourseCards.map(course => [course.course_id, course]))
    coursesMap?.forEach((course, id) => courses.set(id, course))
    return courses
  }, [enrolledCourseCards, coursesMap])

  const goalTracks = useMemo<{
    twoSkills: SkillGoalSummary
    fourSkills: SkillGoalSummary
    defaultMode: GoalSkillMode
  }>(() => {
    const isFourSkillExamAttempt = (att: (typeof toeicAttempts)[number]): boolean => {
      const skillsEnabled = String(att.skills_enabled || '').toUpperCase()
      const placementType = String(att.placement_type || '').toUpperCase()
      if (skillsEnabled === 'ALL' || skillsEnabled === '4SKILLS' || skillsEnabled === 'SW') return true
      if (placementType === '4SKILLS') return true
      if (
        typeof att.speaking_scaled_score === 'number' ||
        typeof att.writing_scaled_score === 'number' ||
        typeof att.sw_total_scaled_score === 'number' ||
        typeof att.speaking_raw_score === 'number' ||
        typeof att.writing_raw_score === 'number'
      ) {
        return true
      }
      const meta = `${att.exam_code || ''} ${att.exam_title || ''}`.toLowerCase()
      return /4\s*k[ỹy]\s*năng|4skills|lr\s*\+\s*sw|full\s*skills/.test(meta)
    }

    const resolveLr = (att?: (typeof toeicAttempts)[number]): number => {
      if (!att) return 0
      const l = Math.max(0, Number(att.listening_scaled_score ?? 0))
      const r = Math.max(0, Number(att.reading_scaled_score ?? 0))
      return l + r > 0 ? Math.min(990, l + r) : Math.min(990, Math.max(0, Number(att.total_scaled_score ?? 0)))
    }

    const resolveSw = (att?: (typeof toeicAttempts)[number]): number => {
      if (!att) return 0
      if (typeof att.sw_total_scaled_score === 'number' && att.sw_total_scaled_score > 0) {
        return Math.min(400, att.sw_total_scaled_score)
      }
      const s = Math.max(0, Number(att.speaking_scaled_score ?? 0))
      const w = Math.max(0, Number(att.writing_scaled_score ?? 0))
      return Math.min(400, s + w)
    }

    const attempts2 = toeicAttempts.filter((a) => !isFourSkillExamAttempt(a))
    const attempts4 = toeicAttempts.filter((a) => isFourSkillExamAttempt(a))

    const isPlacement = (att: (typeof toeicAttempts)[number]) =>
      Boolean(
        att.is_system_placement ||
          String(att.attempt_type || '').toUpperCase() === 'PLACEMENT' ||
          String(att.exam_type || '').toUpperCase() === 'PLACEMENT' ||
          String(att.exam_type || '').toUpperCase() === 'DIAGNOSTIC_TEST',
      )

    const latestAttempt2 = attempts2[0]
    const latestAttempt4 = attempts4[0]
    const latestPlacement2 = attempts2.find(isPlacement)
    const latestPlacement4 = attempts4.find(isPlacement)

    const storedIs4Skills =
      String(activeUser?.placement_skills_type || '').toUpperCase() === '4SKILLS'

    // 2 kỹ năng (L&R)
    const p2LrFromProfileParts =
      Math.max(0, Number(activeUser?.placement_2skills_listening_score ?? 0)) +
      Math.max(0, Number(activeUser?.placement_2skills_reading_score ?? 0))
    const p2LrFromProfile =
      p2LrFromProfileParts > 0
        ? Math.min(990, p2LrFromProfileParts)
        : Math.min(
            990,
            Math.max(
              0,
              Number(
                activeUser?.placement_2skills_test_score ??
                  (!storedIs4Skills && attempts4.length === 0 ? activeUser?.placement_test_score : 0) ??
                  0,
              ),
            ),
          )
    const baseline2Lr = p2LrFromProfile > 0 ? p2LrFromProfile : resolveLr(latestPlacement2)
    const current2Lr = resolveLr(latestAttempt2) || baseline2Lr
    const target2Lr = Math.min(
      990,
      Math.max(
        0,
        Number(
          activeUser?.target_toeic_2skills_score ??
            (!storedIs4Skills ? activeUser?.target_toeic_score ?? activeUser?.target_score : 0) ??
            0,
        ),
      ),
    )

    // 4 kỹ năng (L&R + S&W)
    const p4LrFromProfileParts =
      Math.max(0, Number(activeUser?.placement_4skills_listening_score ?? 0)) +
      Math.max(0, Number(activeUser?.placement_4skills_reading_score ?? 0))
    const p4LrFromProfile =
      p4LrFromProfileParts > 0
        ? Math.min(990, p4LrFromProfileParts)
        : Math.min(
            990,
            Math.max(
              0,
              Number(
                activeUser?.placement_4skills_test_score ??
                  (storedIs4Skills ? activeUser?.placement_test_score : 0) ??
                  0,
              ),
            ),
          )
    const p4SwFromProfile = Math.min(
      400,
      Math.max(
        0,
        Number(
          activeUser?.placement_4skills_speaking_score ??
            activeUser?.placement_speaking_score ??
            0,
        ),
      ) +
        Math.max(
          0,
          Number(
            activeUser?.placement_4skills_writing_score ??
              activeUser?.placement_writing_score ??
              0,
          ),
        ),
    )
    const baseline4Lr = p4LrFromProfile > 0 ? p4LrFromProfile : resolveLr(latestPlacement4)
    const baseline4Sw = p4SwFromProfile > 0 ? p4SwFromProfile : resolveSw(latestPlacement4)
    const current4Lr = resolveLr(latestAttempt4) || baseline4Lr
    const current4Sw = resolveSw(latestAttempt4) || baseline4Sw
    const target4Lr = Math.min(
      990,
      Math.max(
        0,
        Number(
          activeUser?.target_toeic_4skills_score ??
            (storedIs4Skills ? activeUser?.target_toeic_score ?? activeUser?.target_score : 0) ??
            0,
        ),
      ),
    )
    const target4Sw = Math.min(
      400,
      Math.max(0, Number(activeUser?.target_toeic_4skills_sw_score ?? 0)),
    )

    // Phân tách tiến độ khóa học theo hệ 2 kỹ năng và 4 kỹ năng
    const courses4 = enrolledCourseCards.filter((c) => {
      const meta = growthCourses.get(c.course_id)
      const detected = getCourseSkillsMode(meta)
      if (detected) return detected === '4SKILLS'
      return /4\s*k[ỹy]\s*năng|4skills|speaking|writing/i.test(`${c.title || ''} ${c.category || ''}`)
    })
    const courses4Ids = new Set(courses4.map((c) => c.course_id))
    const courses2 = enrolledCourseCards.filter((c) => !courses4Ids.has(c.course_id))

    const calcCourseStats = (list: typeof enrolledCourseCards) => {
      const total = list.length
      const completed = list.filter(
        (c) => c.status === 'COMPLETED' || c.progress_percentage >= 100,
      ).length
      const avgProgress = total
        ? Math.round(list.reduce((sum, c) => sum + (c.progress_percentage || 0), 0) / total)
        : 0
      return { total, completed, avgProgress }
    }

    const c2Stats = calcCourseStats(courses2)
    const c4Stats = calcCourseStats(courses4)

    const twoSkills: SkillGoalSummary = {
      targetLrScore: target2Lr,
      currentLrScore: current2Lr,
      baselineLrScore: baseline2Lr,
      courseProgressPercent: c2Stats.avgProgress,
      completedCourses: c2Stats.completed,
      totalCourses: c2Stats.total,
      toeicAttemptsCount: attempts2.length,
    }

    const fourSkills: SkillGoalSummary = {
      targetLrScore: target4Lr,
      targetSwScore: target4Sw,
      currentLrScore: current4Lr,
      currentSwScore: current4Sw,
      baselineLrScore: baseline4Lr,
      baselineSwScore: baseline4Sw,
      courseProgressPercent: c4Stats.avgProgress,
      completedCourses: c4Stats.completed,
      totalCourses: c4Stats.total,
      toeicAttemptsCount: attempts4.length,
    }

    const has4ScoreOrAttempt =
      attempts4.length > 0 || current4Lr > 0 || current4Sw > 0
    const has2ScoreOrAttempt = attempts2.length > 0 || current2Lr > 0
    const defaultMode: GoalSkillMode =
      storedIs4Skills || (has4ScoreOrAttempt && !has2ScoreOrAttempt)
        ? '4SKILLS'
        : '2SKILLS'

    return { twoSkills, fourSkills, defaultMode }
  }, [activeUser, toeicAttempts, enrolledCourseCards, growthCourses])

  if (isLoading) {
    return <DashboardSkeleton />
  }

  const timeGrowth = practiceDashboard?.growth_analytics?.time_growth
  const dailyBreakdown = timeGrowth?.daily_breakdown_30d || timeGrowth?.daily_breakdown_7d || []

  type RadarSkillKey =
    | 'listening'
    | 'reading'
    | 'speaking'
    | 'writing'
    | 'grammar'
    | 'pronunciation'

  const hasRadarSkillPracticeData = (skillKey: RadarSkillKey): boolean => {
    const stat = skillsSummary?.skills?.[skillKey]
    if (skillKey === 'speaking' || skillKey === 'writing') {
      return Boolean(stat?.has_data || (stat?.graded_attempts ?? 0) > 0)
    }
    return Boolean(
      stat?.has_data ||
        (stat?.total_questions ?? 0) > 0 ||
        (skillKey === 'listening' && (stat?.dictation_words ?? 0) > 0),
    )
  }

  const hasAnyPeriodPracticeData = (
    ['listening', 'reading', 'speaking', 'writing', 'grammar', 'pronunciation'] as const
  ).some((skillKey) => hasRadarSkillPracticeData(skillKey))

  const hasAnyPlacementFallback =
    !hasAnyPeriodPracticeData &&
    (listeningScore > 0 || readingScore > 0 || speakingScore > 0 || writingScore > 0)

  const hasAnyPracticeOrPlacementData = hasAnyPeriodPracticeData || hasAnyPlacementFallback

  const resolveRadarSkillScore = (
    skillKey: RadarSkillKey,
    placementFallback = 0,
    placementMax = 100,
  ) => {
    const stat = skillsSummary?.skills?.[skillKey]
    if (hasRadarSkillPracticeData(skillKey) && stat) {
      return Math.max(0, Math.min(100, Math.round(stat.accuracy ?? 0)))
    }
    if (!hasAnyPeriodPracticeData && placementFallback > 0 && placementMax > 0) {
      return Math.max(0, Math.min(100, Math.round((placementFallback / placementMax) * 100)))
    }
    return 0
  }

  const radarListeningScore = resolveRadarSkillScore('listening', listeningScore, 495)
  const radarReadingScore = resolveRadarSkillScore('reading', readingScore, 495)
  const radarSpeakingScore = resolveRadarSkillScore('speaking', speakingScore, 200)
  const radarWritingScore = resolveRadarSkillScore('writing', writingScore, 200)
  const radarGrammarScore = resolveRadarSkillScore('grammar')
  const radarPronunciationScore = resolveRadarSkillScore('pronunciation')

  return (
    <main
      aria-labelledby="learner-analytics-dashboard"
      className="w-full px-4 py-5 sm:px-6 sm:py-7 lg:px-8 space-y-6"
    >
      <GogoWelcomeHero
        user={activeUser}
        targetScore={metrics.targetScore}
        currentStreak={metrics.streak}
        baselineScore={baselineScore}
        dueVocabCount={vocabDashboardData?.summary?.due_today_count ?? vocabStats.review_due ?? 0}
        weakVocabCount={vocabDashboardData?.summary?.active_weak_count ?? 0}
        recommendedActions={adaptiveRecommendations?.recommended_actions || []}
        selectedPeriod={selectedPeriod}
        onPeriodChange={(p) => setSelectedPeriod(p as TimePeriod)}
        onPractice={() => navigate('/toeic')}
        onVocab={() => navigate('/vocabulary')}
        onNavigate={(p) => navigate(p)}
      />

      <GogoStatsGrid
        metrics={metrics}
        vocabStats={vocabStats}
        skillsSummary={skillsSummary}
        listeningScore={listeningScore}
        readingScore={readingScore}
        speakingScore={speakingScore}
        writingScore={writingScore}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="min-w-0 lg:col-span-8 flex flex-col">
          <GogoGrowthChartCard
            attempts={testAttempts}
            courses={growthCourses}
            isLoading={testAttemptsLoading}
            isError={testAttemptsError}
          />
        </div>

        <div className="min-w-0 self-start space-y-5 lg:col-span-4">
          <GogoConfigurationCard
            twoSkills={goalTracks.twoSkills}
            fourSkills={goalTracks.fourSkills}
            defaultMode={goalTracks.defaultMode}
            onPractice={() => navigate('/toeic')}
            onCourses={() => navigate('/courses')}
          />
          <GogoContinueCoursesCard courses={enrolledCourseCards} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8 flex flex-col">
          <GogoDailyPracticeCard
            dailyBreakdown={dailyBreakdown}
            toeicAttempts={toeicAttempts}
            courseTestAttempts={testAttempts}
            onViewAll={() => navigate('/progress?tab=SKILLS')}
          />
        </div>

        <div className="lg:col-span-4 flex flex-col">
          <GogoGrowthVelocityCard
            timeGrowth={timeGrowth}
            onViewDetails={() => navigate('/practice')}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        <GogoCurrenciesCard
          listeningScore={listeningScore}
          readingScore={readingScore}
          speakingScore={speakingScore}
          writingScore={writingScore}
          skillsSummary={skillsSummary}
          skillsDelta={timeGrowth?.skills_delta}
        />

        <GogoRecentAssessmentsCard activities={recentActivities} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        <GogoVocabularyDonutCard
          vocabStats={vocabStats}
          dashboardData={vocabDashboardData}
          onNavigate={(p) => navigate(p)}
        />

        <GogoLearningProcessesCard
          metrics={metrics}
          vocabStats={vocabStats}
          courses={enrolledCourseCards}
          toeicAttemptsCount={toeicAttempts.length}
          courseTestsCount={testAttempts.length}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        <GogoSkillsRadarCard
          listeningScore={radarListeningScore}
          readingScore={radarReadingScore}
          speakingScore={radarSpeakingScore}
          writingScore={radarWritingScore}
          grammarScore={radarGrammarScore}
          pronunciationScore={radarPronunciationScore}
          hasData={hasAnyPracticeOrPlacementData}
        />

        <GogoWeaknessStatusCard
          weaknesses={allWeaknesses}
          contextPerformance={practiceDashboard?.growth_analytics?.context_performance || []}
          onViewAll={() => navigate('/progress?tab=SKILLS')}
          onPractice={(path) => navigate(path || '/practice')}
        />
      </div>
    </main>
  )
}
