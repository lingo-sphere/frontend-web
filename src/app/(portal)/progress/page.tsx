// Trang tổng quan tiến độ học tập, lộ trình và phân tích năng lực học viên.
'use client'

import { useState, type ComponentType } from 'react'
import { BookOpen, BarChart3, ClipboardCheck, TrendingUp } from 'lucide-react'
import { useLanguage } from '@/hooks/use.language'
import { useNavigate, useSearchParams } from '@/lib/navigation'
import { useProgressData } from '@/features/progress/hooks/use.progress.data'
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
  const { isVietnamese: isVi } = useLanguage()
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

  const formatDate = (isoString?: string) => {
    if (!isoString) return isVi ? 'Chưa có' : 'N/A'
    try {
      const d = new Date(isoString)
      return new Intl.DateTimeFormat(isVi ? 'vi-VN' : 'en-US', {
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
    icon: ComponentType<{ size?: number; strokeWidth?: number; className?: string }>
    count?: number
  }> = [
    {
      id: 'OVERVIEW',
      label: isVi ? 'Khóa học' : 'Courses',
      icon: BookOpen,
      count: enrolledCourseCards.length,
    },
    {
      id: 'SKILLS',
      label: isVi ? 'Kỹ năng & Từ vựng' : 'Skills & Vocab',
      icon: BarChart3,
    },
    {
      id: 'RECENT_TESTS',
      label: isVi ? 'Bài kiểm tra' : 'Recent Tests',
      icon: ClipboardCheck,
    },
    {
      id: 'GROWTH_ANALYTICS',
      label: isVi ? 'Biểu đồ phát triển' : 'Growth Charts',
      icon: TrendingUp,
    },
  ]

  return (
    <main className="w-full space-y-5 px-4 py-5 sm:px-6 sm:py-7 lg:px-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <h1 className="text-3xl font-extrabold tracking-tight text-text-primary sm:text-4xl">
          {isVi ? 'Tiến độ học tập' : 'Learning Progress'}
        </h1>

        <div
          role="tablist"
          aria-label={isVi ? 'Danh mục tiến độ học tập' : 'Learning progress sections'}
          className="inline-flex items-center gap-1 overflow-x-auto rounded-2xl border border-border/80 bg-surface-subtle/75 p-1 scrollbar-none max-w-full"
        >
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id
            const Icon = tab.icon
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`relative whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-bold transition-colors duration-150 cursor-pointer active:scale-[0.96] ${
                  isActive
                    ? 'text-white'
                    : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                {isActive && (
                  <TabIndicator
                    layoutId="progress-main-tab"
                    className="bg-primary shadow-xs"
                  />
                )}
                <span className="relative z-10 inline-flex items-center gap-1.5">
                  <Icon size={14} strokeWidth={2} />
                  <span>{tab.label}</span>
                  {typeof tab.count === 'number' && (
                    <span
                      className={`rounded-full px-1.5 py-0.5 text-[10px] font-extrabold leading-none tabular-nums ${
                        isActive
                          ? 'bg-white/20 text-white'
                          : 'bg-border/60 text-text-secondary'
                      }`}
                    >
                      {tab.count}
                    </span>
                  )}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      <ProgressMetricsHeader metrics={metrics} />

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
