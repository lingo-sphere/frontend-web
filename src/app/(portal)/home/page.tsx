// Trang chủ phân tích học tập LingoSphere thiết kế theo phong cách dashboard Cuba Next.js hiện đại.
'use client'

import { useState } from 'react'
import { useNavigate } from '@/lib/navigation'
import { DashboardSkeleton } from '@/components/skeletons/page.skeleton'
import { useProgressData } from '@/features/progress/hooks/use.progress.data'
import { useProgressGrowthAnalytics } from '@/features/progress/hooks/use.progress.growth.analytics'
import type { SkillsSummary, TimePeriod } from '@/features/progress/services/progress.service'
import { usePracticeDashboardQuery, useAdaptiveRecommendationsQuery } from '@/features/progress/hooks/use.progress.query'
import { useVocabularyDashboard } from '@/features/vocabulary/hooks/use.vocabulary.dashboard'
import { GogoWelcomeHero } from '@/features/dashboard/components/gogo/gogo.welcome.hero'
import { GogoStatsGrid } from '@/features/dashboard/components/gogo/gogo.stats.grid'
import { GogoGrowthChartCard } from '@/features/dashboard/components/gogo/gogo.growth.chart.card'
import { GogoGrowthVelocityCard } from '@/features/dashboard/components/gogo/gogo.growth.velocity.card'
import { GogoDailyPracticeCard } from '@/features/dashboard/components/gogo/gogo.daily.practice.card'
import { GogoConfigurationCard } from '@/features/dashboard/components/gogo/gogo.configuration.card'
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
    coursesMap,
    placementSkillsType,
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

  const growthAnalytics = useProgressGrowthAnalytics({
    enrolledCourseCards,
    testAttempts,
    toeicAttempts,
    coursesMap,
    baselineScore,
    listeningScore,
    readingScore,
    speakingScore,
    writingScore,
    placementSkillsType,
  })

  if (isLoading) {
    return <DashboardSkeleton />
  }

  const timeGrowth = practiceDashboard?.growth_analytics?.time_growth
  const activityOverview = practiceDashboard?.growth_analytics?.activity_overview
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
        <div className="lg:col-span-8 flex flex-col">
          <GogoGrowthChartCard
            data2K={growthAnalytics.chapter2SkillsPoints}
            stats2K={{
              latestScore: growthAnalytics.chapter2SkillsPoints.length > 0 ? growthAnalytics.latestChapter2SkillsScore : null,
              avgScore: growthAnalytics.chapter2SkillsPoints.length > 0 ? growthAnalytics.avgChapter2SkillsScore : null,
              passed: growthAnalytics.chapter2SkillsPoints.length > 0 ? growthAnalytics.passRateChapter2Skills >= 70 : null,
            }}
            data4K={growthAnalytics.chapter4SkillsPoints}
            stats4K={{
              latestScore: growthAnalytics.chapter4SkillsPoints.length > 0 ? growthAnalytics.latestChapter4SkillsScore : null,
              avgScore: growthAnalytics.chapter4SkillsPoints.length > 0 ? growthAnalytics.avgChapter4SkillsScore : null,
              passed: growthAnalytics.chapter4SkillsPoints.length > 0 ? growthAnalytics.passRateChapter4Skills >= 70 : null,
            }}
            toeicData={growthAnalytics.toeicTimelinePoints}
            toeicStats={{
              latestScore: growthAnalytics.toeicTimelinePoints.length > 0 ? growthAnalytics.latestToeicScore : null,
              avgScore: growthAnalytics.toeicTimelinePoints.length > 0 ? growthAnalytics.avgToeicScore : null,
              passed: growthAnalytics.toeicTimelinePoints.length > 0 ? (growthAnalytics.latestToeicScore ?? 0) >= 450 : null,
            }}
            toeicSeries={growthAnalytics.toeicChartSeries}
            targetScore={metrics.targetScore}
          />
        </div>

        <div className="lg:col-span-4 flex flex-col">
          <GogoConfigurationCard
            targetScore={metrics.targetScore}
            currentScore={metrics.currentScore}
            baselineScore={baselineScore}
            courseProgressPercent={metrics.avgProgress}
            completedCourses={metrics.completedCourses}
            totalCourses={metrics.totalCourses}
            toeicAttemptsCount={toeicAttempts.length}
            onPractice={() => navigate('/toeic')}
            onCourses={() => navigate('/courses')}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-8 flex flex-col">
          <GogoDailyPracticeCard
            dailyBreakdown={dailyBreakdown}
            onViewAll={() => navigate('/progress?tab=SKILLS')}
          />
        </div>

        <div className="lg:col-span-4 flex flex-col">
          <GogoGrowthVelocityCard
            timeGrowth={timeGrowth}
            activityOverview={activityOverview}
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
