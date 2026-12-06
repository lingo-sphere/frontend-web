// Trang tổng quan tiến độ học tập, lộ trình và phân tích năng lực học viên.
'use client'

import { useState } from 'react'
import { TrendingUp } from 'lucide-react'
import { SectionHeading } from '@/features/dashboard/components/section.heading'
import { useNavigate, useSearchParams } from '@/lib/navigation'
import { useProgressData } from '@/features/progress/hooks/use.progress.data'
import { useSkillsSummaryQuery } from '@/features/progress/hooks/use.progress.query'
import { ProgressMetricsHeader } from '@/features/progress/components/progress.metrics.header'
import { ProgressCoursesTab } from '@/features/progress/components/progress.courses.tab'
import { ProgressSkillsTab } from '@/features/progress/components/progress.skills.tab'
import { ProgressRecentTestsTab } from '@/features/progress/components/progress.recent.tests.tab'
import { ProgressGrowthAnalyticsTab } from '@/features/progress/components/progress.growth.analytics.tab'
import { KeepAliveTabPanels, TabIndicator } from '@/components/motion/tab.transition'
import { CardsGridSkeleton } from '@/components/skeletons/page.skeleton'

type ProgressTab = 'OVERVIEW' | 'SKILLS' | 'RECENT_TESTS' | 'GROWTH_ANALYTICS'

function resolveInitialProgressTab(tabParam: string | null): ProgressTab {
  if (tabParam === 'SKILLS' || tabParam === 'skills') return 'SKILLS'
  if (tabParam === 'RECENT_TESTS') return 'RECENT_TESTS'
  if (tabParam === 'GROWTH_ANALYTICS') return 'GROWTH_ANALYTICS'
  return 'OVERVIEW'
}

export default function ProgressAppPage() {
  const navigate = useNavigate()
  const searchParams = useSearchParams()
  const [activeTab, setActiveTab] = useState<ProgressTab>(() =>
    resolveInitialProgressTab(searchParams.get('tab'))
  )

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
    placementSkillsType,
    testAttempts,
    toeicAttempts,
    coursesMap,
  } = useProgressData(navigate)

  const currentUserId = activeUser?.user_id
  const { data: skillsSummaryRes } = useSkillsSummaryQuery(currentUserId, '7d', Boolean(currentUserId))
  const skillsSummary = skillsSummaryRes || null

  const formatDate = (isoString?: string) => {
    if (!isoString) return 'Chưa có'
    try {
      const d = new Date(isoString)
      return new Intl.DateTimeFormat('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      }).format(d)
    } catch {
      return isoString
    }
  }

  const tabs: Array<{
    id: ProgressTab
    label: string
    indicatorClass: string
    showTrendIcon?: boolean
  }> = [
    {
      id: 'OVERVIEW',
      label: `Khóa học (${enrolledCourseCards.length})`,
      indicatorClass: 'bg-primary shadow-xs',
    },
    {
      id: 'SKILLS',
      label: 'Kỹ năng & Từ vựng',
      indicatorClass: 'bg-indigo-600 shadow-xs',
    },
    {
      id: 'RECENT_TESTS',
      label: 'Bài kiểm tra gần đây',
      indicatorClass: 'bg-purple-600 shadow-xs',
    },
    {
      id: 'GROWTH_ANALYTICS',
      label: 'Biểu đồ phát triển',
      indicatorClass: 'bg-gradient-to-r from-indigo-600 to-primary shadow-xs',
      showTrendIcon: true,
    },
  ]

  return (
    <main className="w-full space-y-6 px-4 py-5 sm:px-6 sm:py-7 lg:px-8">
      <SectionHeading
        eyebrow="Phân tích & Tiến độ học tập"
        title="Bảng tiến độ & Năng lực học tập"
        description="Theo dõi toàn diện sự tiến bộ qua từng khóa học, đề thi TOEIC, lộ trình cá nhân hóa và năng lực đa kỹ năng."
      />

      <ProgressMetricsHeader metrics={metrics} />

      <div
        role="tablist"
        aria-label="Danh mục tiến độ học tập"
        className="flex items-center gap-2 overflow-x-auto border-b border-border pb-3 scrollbar-none"
      >
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={`relative whitespace-nowrap rounded-xl px-4 py-2 text-xs font-bold transition-colors duration-150 cursor-pointer ${
                isActive
                  ? 'text-white'
                  : 'bg-surface-subtle text-text-secondary hover:text-text-primary'
              }`}
            >
              {isActive && (
                <TabIndicator
                  layoutId="progress-main-tab"
                  className={tab.indicatorClass}
                />
              )}
              <span className="relative z-10 inline-flex items-center gap-1.5">
                {tab.showTrendIcon && <TrendingUp size={14} />}
                <span>{tab.label}</span>
              </span>
            </button>
          )
        })}
      </div>

      {isLoading ? (
        <CardsGridSkeleton count={6} />
      ) : (
        <KeepAliveTabPanels
          activeKey={activeTab}
          panels={[
            {
              key: 'OVERVIEW',
              render: () => (
                <ProgressCoursesTab
                  enrolledCourseCards={enrolledCourseCards}
                  onNavigate={navigate}
                  formatDate={formatDate}
                />
              ),
            },
            {
              key: 'SKILLS',
              render: () => (
                <ProgressSkillsTab
                  listeningScore={listeningScore}
                  readingScore={readingScore}
                  speakingScore={speakingScore}
                  writingScore={writingScore}
                  selectedSkillsType={placementSkillsType}
                  vocabStats={vocabStats}
                  skillsSummary={skillsSummary}
                  onNavigate={navigate}
                  userId={currentUserId || ''}
                />
              ),
            },
            {
              key: 'RECENT_TESTS',
              render: () => (
                <ProgressRecentTestsTab
                  recentActivities={recentActivities}
                  onNavigate={navigate}
                />
              ),
            },
            {
              key: 'GROWTH_ANALYTICS',
              render: () => (
                <ProgressGrowthAnalyticsTab
                  recentActivities={recentActivities}
                  enrolledCourseCards={enrolledCourseCards}
                  testAttempts={testAttempts}
                  toeicAttempts={toeicAttempts}
                  coursesMap={coursesMap}
                  targetScore={metrics.targetScore}
                  baselineScore={Number(activeUser?.placement_test_score) || 0}
                  listeningScore={listeningScore}
                  readingScore={readingScore}
                  speakingScore={speakingScore}
                  writingScore={writingScore}
                  initialSkillsType={placementSkillsType}
                  onNavigate={navigate}
                />
              ),
            },
          ]}
        />
      )}
    </main>
  )
}
