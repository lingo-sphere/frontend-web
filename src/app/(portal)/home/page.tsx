// Trang chủ phân tích học tập LingoSphere thiết kế theo phong cách dashboard Cuba Next.js hiện đại.
'use client'

import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { useNavigate } from '@/lib/navigation'
import { useProgressData } from '@/features/progress/hooks/use.progress.data'
import { useProgressGrowthAnalytics } from '@/features/progress/hooks/use.progress.growth.analytics'
import type { TimePeriod } from '@/features/progress/services/progress.service'
import {
  useSkillsSummaryQuery,
  useWeaknessesQuery,
  usePracticeDashboardQuery,
} from '@/features/progress/hooks/use.progress.query'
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
  const [selectedPeriod, setSelectedPeriod] = useState<TimePeriod>('today')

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
  const { data: skillsSummaryRes } = useSkillsSummaryQuery(userId, selectedPeriod, Boolean(userId))
  const { data: allWeaknessesRes } = useWeaknessesQuery(userId, 10, Boolean(userId))
  const { data: practiceDashboardRes } = usePracticeDashboardQuery(userId, selectedPeriod, Boolean(userId))
  const { data: vocabDashboardData } = useVocabularyDashboard(selectedPeriod)

  const skillsSummary = skillsSummaryRes || null
  const practiceDashboard = practiceDashboardRes || null
  const allWeaknesses: HomeWeaknessItem[] = [
    ...(practiceDashboard?.top_weaknesses || []),
    ...(practiceDashboard?.analytics?.weaknesses || []),
    ...(allWeaknessesRes || []),
  ]

  const baselineScore = Number(activeUser?.placement_test_score) || (listeningScore + readingScore)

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
    return (
      <main className="w-full min-h-[60vh] flex flex-col items-center justify-center gap-3 text-text-secondary">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
        <p className="text-xs font-semibold">Đang chuẩn bị bảng phân tích học tập LingoSphere...</p>
      </main>
    )
  }

  const timeGrowth = practiceDashboard?.growth_analytics?.time_growth
  const activityOverview = practiceDashboard?.growth_analytics?.activity_overview
  const dailyBreakdown = timeGrowth?.daily_breakdown_30d || timeGrowth?.daily_breakdown_7d || []

  // Chuẩn hóa điểm 6 kỹ năng về thang 0-100%: ưu tiên dữ liệu luyện tập thực tế (skillsSummary),
  // chỉ fallback sang điểm Placement/TOEIC đã quy đổi % khi kỹ năng đó chưa có lượt luyện tập.
  const resolveRadarSkillScore = (
    skillKey: 'listening' | 'reading' | 'speaking' | 'writing' | 'grammar' | 'pronunciation',
    placementFallback = 0,
    placementMax = 100,
  ) => {
    const stat = skillsSummary?.skills?.[skillKey]
    if (stat && (stat.has_data || (stat.total_attempts ?? 0) > 0 || (stat.accuracy ?? 0) > 0)) {
      return Math.max(0, Math.min(100, Math.round(stat.accuracy ?? 0)))
    }
    if (placementFallback > 0 && placementMax > 0) {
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
        xp={metrics.xp}
        selectedPeriod={selectedPeriod}
        onPeriodChange={(p) => setSelectedPeriod(p as TimePeriod)}
        onPractice={() => navigate('/toeic')}
        onVocab={() => navigate('/vocabulary')}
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
              avgScore: growthAnalytics.toeicTimelinePoints.length > 0 ? growthAnalytics.peakToeicScore : null,
              passed: growthAnalytics.toeicTimelinePoints.length > 0 ? (growthAnalytics.latestToeicScore ?? 0) >= 450 : null,
            }}
            toeicSeries={growthAnalytics.toeicChartSeries}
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
