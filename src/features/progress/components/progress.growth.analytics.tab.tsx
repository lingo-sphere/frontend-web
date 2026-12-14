// Component hiển thị 4 biểu đồ phát triển học tập: điểm kiểm tra chương 2KN, chương 4KN, biến thiên TOEIC 2KN và TOEIC 4KN.
'use client'

import {
  Trophy,
  ArrowRight,
  Compass,
  Target,
  TrendingUp,
  BookOpen,
} from 'lucide-react'
import { Button } from '@/components/button'
import { Badge } from '@/components/badge'
import { GrowthAreaChart } from '@/components/growth.area.chart'
import { ProgressCourseFilterDropdown } from '@/features/progress/components/progress.course.filter.dropdown'
import { useLanguage } from '@/hooks/use.language'
import type { ProgressRecentActivity, UnifiedCourseCardItem } from '@/features/progress/hooks/use.progress.data'
import {
  useProgressGrowthAnalytics,
  type ChapterTestAttemptItem,
  type ToeicExamAttemptItem,
} from '@/features/progress/hooks/use.progress.growth.analytics'
import type { Course } from '@/types/api.types'
import { useState } from 'react'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

interface ProgressGrowthAnalyticsTabProps {
  recentActivities: ProgressRecentActivity[]
  enrolledCourseCards: UnifiedCourseCardItem[]
  testAttempts?: ChapterTestAttemptItem[]
  toeicAttempts?: ToeicExamAttemptItem[]
  coursesMap?: Map<string, Course>
  targetScore?: number
  baselineScore?: number
  listeningScore?: number
  readingScore?: number
  speakingScore?: number
  writingScore?: number
  initialSkillsType?: '2SKILLS' | '4SKILLS'
  onNavigate: (path: string) => void
}

function MiniSparkline({
  data,
  color,
  gradientId,
}: {
  data: number[]
  color: string
  gradientId: string
}) {
  const width = 110
  const height = 44
  const padding = 4

  const min = Math.min(...data)
  const max = Math.max(...data)
  const range = max - min || 1

  const points = data.map((val, idx) => {
    const x = padding + (idx / Math.max(1, data.length - 1)) * (width - 2 * padding)
    const y = height - padding - ((val - min) / range) * (height - 2 * padding)
    return { x, y }
  })

  let d = `M ${points[0].x} ${points[0].y}`
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)]
    const p1 = points[i]
    const p2 = points[i + 1]
    const p3 = points[Math.min(points.length - 1, i + 2)]
    const cp1x = p1.x + (p2.x - p0.x) / 6
    const cp1y = p1.y + (p2.y - p0.y) / 6
    const cp2x = p2.x - (p3.x - p1.x) / 6
    const cp2y = p2.y - (p3.y - p1.y) / 6
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`
  }

  const areaD = `${d} L ${points[points.length - 1].x} ${height} L ${points[0].x} ${height} Z`

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-20 sm:w-24 h-9 overflow-visible shrink-0">
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.3" />
          <stop offset="100%" stopColor={color} stopOpacity="0.0" />
        </linearGradient>
      </defs>
      <path d={areaD} fill={`url(#${gradientId})`} />
      <path d={d} fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function RadialDonutGauge({
  percentage,
  size = 96,
  strokeWidth = 10,
  label = tUi('Đạt chuẩn'),
}: {
  percentage: number
  size?: number
  strokeWidth?: number
  label?: string
}) {
  useUiLanguage()
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const strokeDashoffset = circumference - (Math.min(100, Math.max(0, percentage)) / 100) * circumference

  return (
    <div className="relative flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="transform -rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-border/40"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="url(#donutGradient)"
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          className="transition-all duration-700 ease-out"
        />
        <defs>
          <linearGradient id="donutGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#6366f1" />
            <stop offset="100%" stopColor="#06b6d4" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-lg font-black text-text-primary leading-none">{percentage}%</span>
        <span className="text-[10px] font-bold text-text-tertiary mt-0.5">{label}</span>
      </div>
    </div>
  )
}

export function ProgressGrowthAnalyticsTab({
  recentActivities,
  enrolledCourseCards,
  testAttempts = [],
  toeicAttempts = [],
  coursesMap,
  targetScore = 0,
  baselineScore = 0,
  listeningScore = 0,
  readingScore = 0,
  speakingScore = 0,
  writingScore = 0,
  initialSkillsType = '2SKILLS',
  onNavigate,
}: ProgressGrowthAnalyticsTabProps) {
  const { isVietnamese: isVi } = useLanguage()
  const pt = isVi ? 'đ' : ' pts'
  const [selectedSkillsType, setSelectedSkillsType] = useState<'2SKILLS' | '4SKILLS'>(
    initialSkillsType || (speakingScore > 0 || writingScore > 0 ? '4SKILLS' : '2SKILLS')
  )
  const {
    selectedChapter2SkillsCourseId,
    setSelectedChapter2SkillsCourseId,
    selectedChapter4SkillsCourseId,
    setSelectedChapter4SkillsCourseId,
    enrolled2SkillsCards,
    enrolled4SkillsCards,
    chapter2SkillsPoints,
    chapter2SkillsSummary,
    chapter4SkillsSummary,
    latestChapter2SkillsScore,
    avgChapter2SkillsScore,
    totalChapter2SkillsTests,
    chapter4SkillsPoints,
    latestChapter4SkillsScore,
    avgChapter4SkillsScore,
    totalChapter4SkillsTests,
    toeic2SkillsPoints,
    baselineScore2Skills,
    latestToeic2SkillsScore,
    peakToeic2SkillsScore,
    netGrowthToeic2Skills,
    totalToeic2SkillsTests,
    toeic4SkillsPoints,
    baselineScore4Skills,
    latestToeic4SkillsScore,
    peakToeic4SkillsScore,
    netGrowthToeic4Skills,
    totalToeic4SkillsTests,
    toeicTimelinePoints,
    peakToeicScore,
    latestToeicScore,
    netGrowthToeic,
    toeicProgression,
    totalCompletedLessons,
    avgCourseProgress,
  } = useProgressGrowthAnalytics({
    isVi,
    enrolledCourseCards,
    testAttempts,
    toeicAttempts,
    coursesMap,
    baselineScore,
    listeningScore,
    readingScore,
    speakingScore,
    writingScore,
    placementSkillsType: selectedSkillsType,
  })

  const totalTests = recentActivities.length
  const passedTests = recentActivities.filter((a) => a.isPassed).length
  const passRate = totalTests > 0 ? Math.round((passedTests / totalTests) * 100) : 0
  const recentTopActivities = recentActivities.slice(0, 3)

  const handleNavigateActivity = (act: ProgressRecentActivity) => {
    const query = new URLSearchParams()
    query.set('sourceType', act.type)
    if (act.examType) query.set('testType', act.examType)
    if (act.courseId) query.set('courseId', act.courseId)
    if (act.moduleId) query.set('moduleId', act.moduleId)
    if (act.title) query.set('title', act.title)
    if (act.scoreText) query.set('score', act.scoreText)
    if (act.scoreValue !== undefined) query.set('scoreVal', String(act.scoreValue))
    if (act.correctCount !== undefined) query.set('correct', String(act.correctCount))
    if (act.totalQuestions !== undefined) query.set('total', String(act.totalQuestions))
    if (act.isPassed !== undefined) query.set('isPassed', String(act.isPassed))
    if (act.submittedAt) query.set('submittedAt', act.submittedAt)
    if (act.durationSeconds !== undefined) query.set('duration', String(act.durationSeconds))

    onNavigate(`/exam-history/${act.id}?${query.toString()}`)
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <div className="rounded-2xl border border-border/80 bg-surface p-5 shadow-xs space-y-3 flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/60 pb-3">
            <div>
              <h3 className="text-base font-black text-text-primary tracking-tight flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 animate-pulse" />
                {isVi ? 'Điểm kiểm tra chương - Khóa 2 Kỹ Năng' : 'Chapter Test Scores — 2-Skill Courses'}
              </h3>
              <p className="text-xs text-text-tertiary">
                {isVi
                  ? 'Theo dõi điểm số thực tế (%) qua các bài kiểm tra chương khóa Listening & Reading'
                  : 'Track your actual scores (%) across Listening & Reading chapter tests'}
              </p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {enrolled2SkillsCards.length > 0 && (
                <ProgressCourseFilterDropdown
                  enrolledCourseCards={enrolled2SkillsCards}
                  selectedCourseId={selectedChapter2SkillsCourseId}
                  onSelectCourse={setSelectedChapter2SkillsCourseId}
                  allLabel={isVi ? 'Tất cả khóa 2KN' : 'All 2-Skill Courses'}
                />
              )}
              <Badge className="bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 font-bold border-none text-[11px] px-2.5 py-1">
                {totalChapter2SkillsTests} {isVi ? 'bài kiểm tra' : 'tests'}
              </Badge>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
            <div className="p-3 rounded-xl bg-surface-subtle/60 border border-border/60">
              <span className="text-[10px] font-bold text-text-tertiary block">
                {isVi ? 'Điểm gần nhất' : 'Latest Score'}
              </span>
              <div className="text-xl font-black text-indigo-600 dark:text-indigo-400">
                {totalChapter2SkillsTests > 0 ? `${latestChapter2SkillsScore}%` : '--'}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-surface-subtle/60 border border-border/60">
              <span className="text-[10px] font-bold text-text-tertiary block">
                {isVi ? 'TB các lượt thi' : 'Attempt Average'}
              </span>
              <div className="text-xl font-black text-text-primary">
                {totalChapter2SkillsTests > 0 ? `${avgChapter2SkillsScore}%` : '--'}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-surface-subtle/60 border border-border/60">
              <span className="text-[10px] font-bold text-text-tertiary block">
                {isVi ? 'Ngưỡng điểm tổng' : 'Score threshold'}
              </span>
              <div className="text-sm font-black text-text-secondary">{!totalChapter2SkillsTests ? '--' : chapter2SkillsSummary.benchmark !== null ? `${chapter2SkillsSummary.benchmark}%` : (isVi ? 'Theo từng bài' : 'Per test')}</div>
            </div>
            <div className="p-3 rounded-xl bg-surface-subtle/60 border border-border/60">
              <span className="text-[10px] font-bold text-text-tertiary block">
                {isVi ? 'Lượt gần nhất' : 'Latest result'}
              </span>
              <div className="text-sm font-black text-indigo-600 dark:text-indigo-400 mt-1 truncate">
                {chapter2SkillsSummary.passed === true
                  ? (isVi ? 'Đạt chuẩn' : 'Passed')
                  : totalChapter2SkillsTests > 0
                    ? (isVi ? 'Cần ôn thêm' : 'Needs Review')
                    : (isVi ? 'Chưa có bài' : 'No Tests')}
              </div>
            </div>
          </div>

          <div className="pt-2">
            <GrowthAreaChart
              data={chapter2SkillsPoints}
              height={200}
              minVal={0}
              maxVal={100}
              targetValue={chapter2SkillsSummary.benchmark ?? undefined}
              targetLabel={isVi ? 'Ngưỡng điểm tổng' : 'Score threshold'}
              colorTheme="emerald"
              valueSuffix="%"
              yAxisTicks={[0, 20, 40, 60, 80, 100]}
              emptyMessage={
                isVi
                  ? 'Chưa có bài kiểm tra chương nào của khóa 2 Kỹ Năng. Hãy làm bài để theo dõi tiến độ.'
                  : 'No chapter test scores for 2-Skill courses yet. Take a test to track your progress.'
              }
            />
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-border/60 pt-3 text-[11px] text-text-secondary">
            <div className="flex items-center gap-3 flex-wrap">
              <span className="flex items-center gap-1 font-semibold text-indigo-600 dark:text-indigo-400">
                <span className="w-2.5 h-2.5 rounded-full bg-indigo-500" />
                {isVi ? 'Điểm bài làm 2KN (%)' : '2-Skill Test Score (%)'}
              </span>
              <span className="flex items-center gap-1 font-semibold text-indigo-600 dark:text-indigo-400">
                <span className="w-2.5 h-0.5 border-t-2 border-dashed border-indigo-500" />
                {chapter2SkillsSummary.benchmark !== null ? `${chapter2SkillsSummary.benchmark}%` : (isVi ? 'Theo từng bài' : 'Per test')}
              </span>
            </div>
            <Button
              onClick={() => onNavigate('/courses')}
              variant="outline"
              size="sm"
              className="rounded-xl text-xs font-bold gap-1 cursor-pointer h-7 px-2.5"
            >
              <BookOpen size={12} />
              <span>{isVi ? 'Khóa học' : 'Courses'}</span>
            </Button>
          </div>
        </div>

        <div className="rounded-2xl border border-border/80 bg-surface p-5 shadow-xs space-y-3 flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/60 pb-3">
            <div>
              <h3 className="text-base font-black text-text-primary tracking-tight flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-500 animate-pulse" />
                {isVi ? 'Điểm kiểm tra chương - Khóa 4 Kỹ Năng' : 'Chapter Test Scores — 4-Skill Courses'}
              </h3>
              <p className="text-xs text-text-tertiary">
                {isVi
                  ? 'Theo dõi điểm số thực tế (%) qua các bài kiểm tra chương khóa Full 4 Kỹ Năng'
                  : 'Track your actual scores (%) across Full 4-Skill chapter tests'}
              </p>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              {enrolled4SkillsCards.length > 0 && (
                <ProgressCourseFilterDropdown
                  enrolledCourseCards={enrolled4SkillsCards}
                  selectedCourseId={selectedChapter4SkillsCourseId}
                  onSelectCourse={setSelectedChapter4SkillsCourseId}
                  allLabel={isVi ? 'Tất cả khóa 4KN' : 'All 4-Skill Courses'}
                />
              )}
              <Badge className="bg-blue-500/10 text-blue-700 dark:text-blue-300 font-bold border-none text-[11px] px-2.5 py-1">
                {totalChapter4SkillsTests} {isVi ? 'bài kiểm tra' : 'tests'}
              </Badge>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
            <div className="p-3 rounded-xl bg-surface-subtle/60 border border-border/60">
              <span className="text-[10px] font-bold text-text-tertiary block">
                {isVi ? 'Điểm gần nhất' : 'Latest Score'}
              </span>
              <div className="text-xl font-black text-blue-600 dark:text-blue-400">
                {totalChapter4SkillsTests > 0 ? `${latestChapter4SkillsScore}%` : '--'}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-surface-subtle/60 border border-border/60">
              <span className="text-[10px] font-bold text-text-tertiary block">
                {isVi ? 'TB các lượt thi' : 'Attempt Average'}
              </span>
              <div className="text-xl font-black text-text-primary">
                {totalChapter4SkillsTests > 0 ? `${avgChapter4SkillsScore}%` : '--'}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-surface-subtle/60 border border-border/60">
              <span className="text-[10px] font-bold text-text-tertiary block">
                {isVi ? 'Ngưỡng điểm tổng' : 'Score threshold'}
              </span>
              <div className="text-sm font-black text-text-secondary">{!totalChapter4SkillsTests ? '--' : chapter4SkillsSummary.benchmark !== null ? `${chapter4SkillsSummary.benchmark}%` : (isVi ? 'Theo từng bài' : 'Per test')}</div>
            </div>
            <div className="p-3 rounded-xl bg-surface-subtle/60 border border-border/60">
              <span className="text-[10px] font-bold text-text-tertiary block">
                {isVi ? 'Lượt gần nhất' : 'Latest result'}
              </span>
              <div className="text-sm font-black text-blue-600 dark:text-blue-400 mt-1 truncate">
                {chapter4SkillsSummary.passed === true
                  ? (isVi ? 'Đạt chuẩn' : 'Passed')
                  : totalChapter4SkillsTests > 0
                    ? (isVi ? 'Cần ôn thêm' : 'Needs Review')
                    : (isVi ? 'Chưa có bài' : 'No Tests')}
              </div>
            </div>
          </div>

          <div className="pt-2">
            <GrowthAreaChart
              data={chapter4SkillsPoints}
              height={200}
              minVal={0}
              maxVal={100}
              targetValue={chapter4SkillsSummary.benchmark ?? undefined}
              targetLabel={isVi ? 'Ngưỡng điểm tổng' : 'Score threshold'}
              colorTheme="teal"
              valueSuffix="%"
              yAxisTicks={[0, 20, 40, 60, 80, 100]}
              emptyMessage={
                isVi
                  ? 'Chưa có bài kiểm tra chương nào của khóa 4 Kỹ Năng. Hãy làm bài để theo dõi tiến độ.'
                  : 'No chapter test scores for 4-Skill courses yet. Take a test to track your progress.'
              }
            />
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-border/60 pt-3 text-[11px] text-text-secondary">
            <div className="flex items-center gap-3 flex-wrap">
              <span className="flex items-center gap-1 font-semibold text-blue-600 dark:text-blue-400">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
                {isVi ? 'Điểm bài làm 4KN (%)' : '4-Skill Test Score (%)'}
              </span>
              <span className="flex items-center gap-1 font-semibold text-blue-600 dark:text-blue-400">
                <span className="w-2.5 h-0.5 border-t-2 border-dashed border-blue-500" />
                {chapter4SkillsSummary.benchmark !== null ? `${chapter4SkillsSummary.benchmark}%` : (isVi ? 'Theo từng bài' : 'Per test')}
              </span>
            </div>
            <Button
              onClick={() => onNavigate('/courses')}
              variant="outline"
              size="sm"
              className="rounded-xl text-xs font-bold gap-1 cursor-pointer h-7 px-2.5"
            >
              <BookOpen size={12} />
              <span>{isVi ? 'Khóa học' : 'Courses'}</span>
            </Button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 space-y-5">
          <div className="rounded-2xl border border-border/80 bg-surface p-5 shadow-xs flex flex-col justify-between space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/60 pb-3">
              <div>
                <h3 className="text-base font-black text-text-primary tracking-tight flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-indigo-600 animate-pulse" />
                  {isVi ? 'Biến thiên năng lực điểm TOEIC - Hệ 2 Kỹ Năng' : 'TOEIC Score Trend — 2 Skills'}
                </h3>
                <p className="text-xs text-text-tertiary">
                  {isVi
                    ? 'Theo dõi điểm Listening & Reading qua bài thi đầu vào, luyện đề TOEIC và bài thi cuối khóa 2KN'
                    : 'Track Listening & Reading scores across placement, mock exams, and 2-Skill final tests'}
                </p>
              </div>
              <Badge className="bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 font-bold border-none text-[11px] px-2.5 py-1">
                {totalToeic2SkillsTests} {isVi ? 'mốc điểm TOEIC 2KN' : '2-Skill TOEIC records'}
              </Badge>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
              <div className="p-3 rounded-xl bg-surface-subtle/60 border border-border/60">
                <span className="text-[10px] font-bold text-text-tertiary block">
                  {isVi ? 'Điểm gần nhất' : 'Latest Score'}
                </span>
                <div className="text-xl font-black text-indigo-600 dark:text-indigo-400">
                  {latestToeic2SkillsScore > 0 ? `${latestToeic2SkillsScore}${pt}` : '--'}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-surface-subtle/60 border border-border/60">
                <span className="text-[10px] font-bold text-text-tertiary block">
                  {isVi ? 'Tăng trưởng' : 'Growth'}
                </span>
                <div className="text-xl font-black text-indigo-600 dark:text-indigo-400">
                  {netGrowthToeic2Skills >= 0 ? `+${netGrowthToeic2Skills}${pt}` : `${netGrowthToeic2Skills}${pt}`}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-surface-subtle/60 border border-border/60">
                <span className="text-[10px] font-bold text-text-tertiary block">
                  {isVi ? 'Kỷ lục 2KN' : '2-Skill Best'}
                </span>
                <div className="text-xl font-black text-text-primary">
                  {peakToeic2SkillsScore > 0 ? `${peakToeic2SkillsScore}${pt}` : '--'}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-surface-subtle/60 border border-border/60">
                <span className="text-[10px] font-bold text-text-tertiary block">
                  {isVi ? 'Baseline 2KN' : '2-Skill Baseline'}
                </span>
                <div className="text-xl font-black text-text-secondary">
                  {baselineScore2Skills > 0 ? `${baselineScore2Skills}${pt}` : '--'}
                </div>
              </div>
            </div>

            <div className="pt-2">
              <GrowthAreaChart
                data={toeic2SkillsPoints}
                height={200}
                minVal={0}
                maxVal={990}
                targetValue={targetScore > 0 ? targetScore : undefined}
                targetLabel={isVi ? 'Mục tiêu' : 'Target'}
                baselineValue={baselineScore2Skills > 0 ? baselineScore2Skills : undefined}
                baselineLabel="Baseline"
                colorTheme="indigo"
                valueSuffix={pt}
                yAxisTicks={[0, 250, 450, 650, 850, 990]}
                emptyMessage={
                  isVi
                    ? 'Chưa có dữ liệu bài thi TOEIC 2 Kỹ Năng. Hãy làm bài thi thử hoặc kiểm tra đầu vào.'
                    : 'No 2-Skill TOEIC exam data yet. Take a mock exam or placement test.'
                }
              />
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-border/60 pt-3 text-[11px] text-text-secondary">
              <div className="flex items-center gap-3 flex-wrap">
                <span className="flex items-center gap-1 font-semibold text-indigo-600 dark:text-indigo-400">
                  <span className="w-2.5 h-2.5 rounded-full bg-indigo-600" />
                  {isVi ? 'Điểm TOEIC 2KN (L & R)' : 'TOEIC 2-Skill Score (L & R)'}
                </span>
                <span className="flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400">
                  <span className="w-2.5 h-0.5 border-t-2 border-dashed border-amber-500" />
                  {targetScore > 0
                    ? (isVi ? `Mục tiêu (${targetScore}đ)` : `Target (${targetScore} pts)`)
                    : (isVi ? 'Mục tiêu' : 'Target')}
                </span>
                <span className="flex items-center gap-1 font-semibold text-slate-500">
                  <span className="w-2.5 h-0.5 border-t-2 border-dashed border-slate-400" />
                  {baselineScore2Skills > 0 ? `Baseline (${baselineScore2Skills}${pt})` : 'Baseline'}
                </span>
              </div>
              <Button
                onClick={() => onNavigate('/toeic')}
                variant="outline"
                size="sm"
                className="rounded-xl text-xs font-bold gap-1 cursor-pointer h-7 px-2.5"
              >
                <span>{isVi ? 'Luyện đề TOEIC' : 'Practice TOEIC'}</span>
                <ArrowRight size={11} />
              </Button>
            </div>
          </div>

          <div className="rounded-2xl border border-border/80 bg-surface p-5 shadow-xs flex flex-col justify-between space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/60 pb-3">
              <div>
                <h3 className="text-base font-black text-text-primary tracking-tight flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-purple-600 animate-pulse" />
                  {isVi ? 'Biến thiên năng lực điểm TOEIC - Hệ 4 Kỹ Năng' : 'TOEIC Score Trend — 4 Skills'}
                </h3>
                <p className="text-xs text-text-tertiary">
                  {isVi
                    ? 'Theo dõi điểm 4 Kỹ Năng qua bài thi đầu vào 4KN, luyện đề Speaking & Writing và bài thi cuối khóa 4KN'
                    : 'Track 4-Skill scores across placement, Speaking & Writing practice, and 4-Skill final tests'}
                </p>
              </div>
              <Badge className="bg-purple-500/10 text-purple-700 dark:text-purple-300 font-bold border-none text-[11px] px-2.5 py-1">
                {totalToeic4SkillsTests} {isVi ? 'mốc điểm TOEIC 4KN' : '4-Skill TOEIC records'}
              </Badge>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
              <div className="p-3 rounded-xl bg-surface-subtle/60 border border-border/60">
                <span className="text-[10px] font-bold text-text-tertiary block">
                  {isVi ? 'Điểm gần nhất' : 'Latest Score'}
                </span>
                <div className="text-xl font-black text-purple-600 dark:text-purple-400">
                  {latestToeic4SkillsScore > 0 ? `${latestToeic4SkillsScore}${pt}` : '--'}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-surface-subtle/60 border border-border/60">
                <span className="text-[10px] font-bold text-text-tertiary block">
                  {isVi ? 'Tăng trưởng' : 'Growth'}
                </span>
                <div className="text-xl font-black text-indigo-600 dark:text-indigo-400">
                  {netGrowthToeic4Skills >= 0 ? `+${netGrowthToeic4Skills}${pt}` : `${netGrowthToeic4Skills}${pt}`}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-surface-subtle/60 border border-border/60">
                <span className="text-[10px] font-bold text-text-tertiary block">
                  {isVi ? 'Kỷ lục 4KN' : '4-Skill Best'}
                </span>
                <div className="text-xl font-black text-text-primary">
                  {peakToeic4SkillsScore > 0 ? `${peakToeic4SkillsScore}${pt}` : '--'}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-surface-subtle/60 border border-border/60">
                <span className="text-[10px] font-bold text-text-tertiary block">
                  {isVi ? 'Baseline 4KN' : '4-Skill Baseline'}
                </span>
                <div className="text-xl font-black text-text-secondary">
                  {baselineScore4Skills > 0 ? `${baselineScore4Skills}${pt}` : '--'}
                </div>
              </div>
            </div>

            <div className="pt-2">
              <GrowthAreaChart
                data={toeic4SkillsPoints}
                height={200}
                minVal={0}
                maxVal={990}
                targetValue={targetScore > 0 ? targetScore : undefined}
                targetLabel={isVi ? 'Mục tiêu' : 'Target'}
                baselineValue={baselineScore4Skills > 0 ? baselineScore4Skills : undefined}
                baselineLabel="Baseline"
                colorTheme="purple"
                valueSuffix={pt}
                yAxisTicks={[0, 250, 450, 650, 850, 990]}
                emptyMessage={
                  isVi
                    ? 'Chưa có dữ liệu bài thi TOEIC 4 Kỹ Năng. Hãy làm bài thi hoặc kiểm tra đầu vào 4KN.'
                    : 'No 4-Skill TOEIC exam data yet. Take a 4-Skill mock or placement test.'
                }
              />
            </div>

            <div className="flex items-center justify-between gap-2 border-t border-border/60 pt-3 text-[11px] text-text-secondary">
              <div className="flex items-center gap-3 flex-wrap">
                <span className="flex items-center gap-1 font-semibold text-purple-600 dark:text-purple-400">
                  <span className="w-2.5 h-2.5 rounded-full bg-purple-600" />
                  {isVi ? 'Điểm TOEIC 4KN (L, R, S, W)' : 'TOEIC 4-Skill Score (L, R, S, W)'}
                </span>
                <span className="flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400">
                  <span className="w-2.5 h-0.5 border-t-2 border-dashed border-amber-500" />
                  {targetScore > 0
                    ? (isVi ? `Mục tiêu (${targetScore}đ)` : `Target (${targetScore} pts)`)
                    : (isVi ? 'Mục tiêu' : 'Target')}
                </span>
                <span className="flex items-center gap-1 font-semibold text-slate-500">
                  <span className="w-2.5 h-0.5 border-t-2 border-dashed border-slate-400" />
                  {baselineScore4Skills > 0 ? `Baseline (${baselineScore4Skills}${pt})` : 'Baseline'}
                </span>
              </div>
              <Button
                onClick={() => onNavigate('/toeic')}
                variant="outline"
                size="sm"
                className="rounded-xl text-xs font-bold gap-1 cursor-pointer h-7 px-2.5"
              >
                <span>{isVi ? 'Luyện đề TOEIC' : 'Practice TOEIC'}</span>
                <ArrowRight size={11} />
              </Button>
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-5 flex flex-col">
          <div className="rounded-2xl border border-border/80 bg-surface p-5 shadow-xs flex flex-col justify-between space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-border/60 pb-3 gap-2">
              <div>
                <h3 className="text-base font-black text-text-primary tracking-tight">
                  {isVi ? 'Cân bằng kỹ năng' : 'Skill Balance'}
                </h3>
                <p className="text-xs text-text-tertiary">
                  {isVi ? 'Phân bố điểm số & mục tiêu' : 'Score distribution & target'}
                </p>
              </div>
              <div className="flex items-center gap-1 p-0.5 bg-surface-subtle/80 rounded-xl border border-border/60 shrink-0">
                <button
                  type="button"
                  onClick={() => setSelectedSkillsType('2SKILLS')}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
                    selectedSkillsType === '2SKILLS'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-text-secondary hover:text-text-primary'
                  }`}
                >
                  {isVi ? '2 Kỹ Năng' : '2 Skills'}
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedSkillsType('4SKILLS')}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
                    selectedSkillsType === '4SKILLS'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-text-secondary hover:text-text-primary'
                  }`}
                >
                  {isVi ? '4 Kỹ Năng' : '4 Skills'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 p-2.5 rounded-xl bg-surface-subtle/60 border border-border/60 text-center">
              <div>
                <span className="text-[10px] font-bold text-text-tertiary block">Baseline</span>
                <span className="text-sm font-black text-text-primary">
                  {selectedSkillsType === '4SKILLS'
                    ? (baselineScore > 0 || speakingScore > 0 || writingScore > 0)
                      ? `${baselineScore + speakingScore + writingScore}${pt}`
                      : '--'
                    : baselineScore > 0
                      ? `${baselineScore}${pt}`
                      : '--'}
                </span>
              </div>
              <div className="border-x border-border/60">
                <span className="text-[10px] font-bold text-text-tertiary block">
                  {isVi ? 'Kỷ lục' : 'Best'}
                </span>
                <span className="text-sm font-black text-amber-600 dark:text-amber-400">
                  {peakToeicScore > 0 ? `${peakToeicScore}${pt}` : '--'}
                </span>
              </div>
              <div>
                <span className="text-[10px] font-bold text-text-tertiary block">
                  {isVi ? 'Mục tiêu' : 'Target'}
                </span>
                <span className="text-sm font-black text-primary">
                  {targetScore > 0 ? `${targetScore}${pt}` : (isVi ? 'Chưa đặt' : 'Not set')}
                </span>
              </div>
            </div>

            <div className="space-y-3 flex-1">
              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-bold text-text-primary">
                    {isVi ? '1. Listening (Nghe hiểu)' : '1. Listening'}
                  </span>
                  <span className="font-black text-indigo-600 dark:text-indigo-400">
                    {listeningScore || 0} / 495{pt}
                  </span>
                </div>
                <p className="text-[11px] text-text-tertiary mb-1.5">
                  {isVi
                    ? 'Kỹ năng nghe Audio, hội thoại, độc thoại'
                    : 'Audio comprehension, conversations & talks'}
                </p>
                <div className="w-full bg-surface-subtle h-2 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-sky-400 to-indigo-600 rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(100, Math.max(5, ((listeningScore || 0) / 495) * 100))}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-bold text-text-primary">
                    {isVi ? '2. Reading (Đọc hiểu)' : '2. Reading'}
                  </span>
                  <span className="font-black text-rose-600 dark:text-rose-400">
                    {readingScore || 0} / 495{pt}
                  </span>
                </div>
                <p className="text-[11px] text-text-tertiary mb-1.5">
                  {isVi
                    ? 'Ngữ pháp, từ vựng & đọc hiểu đoạn văn'
                    : 'Grammar, vocabulary & passage comprehension'}
                </p>
                <div className="w-full bg-surface-subtle h-2 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-pink-500 to-rose-600 rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(100, Math.max(5, ((readingScore || 0) / 495) * 100))}%` }}
                  />
                </div>
              </div>

              {selectedSkillsType === '4SKILLS' && (
                <>
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-bold text-text-primary">
                        {isVi ? '3. Speaking (Nói)' : '3. Speaking'}
                      </span>
                      <span className="font-black text-blue-600 dark:text-blue-400">
                        {speakingScore > 0 ? `${speakingScore} / 200${pt}` : (isVi ? 'Chưa đánh giá' : 'Not assessed')}
                      </span>
                    </div>
                    <p className="text-[11px] text-text-tertiary mb-1.5">
                      {isVi
                        ? 'Phát âm, trọng âm, ngữ điệu & miêu tả'
                        : 'Pronunciation, stress, intonation & description'}
                    </p>
                    <div className="w-full bg-surface-subtle h-2 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-indigo-400 to-blue-600 rounded-full transition-all duration-500"
                        style={{ width: `${Math.min(100, Math.max(5, ((speakingScore || 0) / 200) * 100))}%` }}
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-bold text-text-primary">
                        {isVi ? '4. Writing (Viết)' : '4. Writing'}
                      </span>
                      <span className="font-black text-amber-600 dark:text-amber-400">
                        {writingScore > 0 ? `${writingScore} / 200${pt}` : (isVi ? 'Chưa đánh giá' : 'Not assessed')}
                      </span>
                    </div>
                    <p className="text-[11px] text-text-tertiary mb-1.5">
                      {isVi
                        ? 'Viết câu miêu tả tranh, phản hồi email & luận'
                        : 'Picture sentences, email responses & essays'}
                    </p>
                    <div className="w-full bg-surface-subtle h-2 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-amber-400 to-orange-600 rounded-full transition-all duration-500"
                        style={{ width: `${Math.min(100, Math.max(5, ((writingScore || 0) / 200) * 100))}%` }}
                      />
                    </div>
                  </div>
                </>
              )}

              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="font-bold text-text-primary">
                    {selectedSkillsType === '4SKILLS'
                      ? (isVi ? '5. Khóa học bài giảng' : '5. Course Lessons')
                      : (isVi ? '3. Khóa học bài giảng' : '3. Course Lessons')}
                  </span>
                  <span className="font-black text-blue-600 dark:text-blue-400">{avgCourseProgress}%</span>
                </div>
                <p className="text-[11px] text-text-tertiary mb-1.5">
                  {isVi
                    ? `${totalCompletedLessons} bài học hoàn thành qua các chương`
                    : `${totalCompletedLessons} lessons completed across modules`}
                </p>
                <div className="w-full bg-surface-subtle h-2 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-blue-400 to-indigo-600 rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(100, Math.max(5, avgCourseProgress))}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-border/80 bg-surface p-5 shadow-xs flex flex-col justify-between space-y-3.5 flex-1">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <div>
                <h3 className="text-base font-black text-text-primary tracking-tight">
                  {isVi ? 'Tỷ lệ đạt chuẩn bài thi' : 'Exam Pass Rate'}
                </h3>
                <p className="text-xs text-text-tertiary">
                  {isVi ? 'Tổng hợp bài kiểm tra & bài thi gần nhất' : 'Summary of recent tests & exams'}
                </p>
              </div>
              <Badge variant="outline" className="text-[10px] font-bold shrink-0">
                {passedTests}/{totalTests} {isVi ? 'bài đạt' : 'passed'}
              </Badge>
            </div>

            <div className="flex items-center gap-4 p-3 rounded-xl bg-surface-subtle/60 border border-border/60">
              <RadialDonutGauge
                percentage={passRate}
                size={84}
                strokeWidth={9}
                label={isVi ? 'Đạt chuẩn' : 'Pass rate'}
              />
              <div className="space-y-1.5 flex-1 min-w-0">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-text-tertiary font-medium">
                    {isVi ? 'Tỷ lệ đạt' : 'Pass Rate'}
                  </span>
                  <span className="font-black text-indigo-600 dark:text-indigo-400">{passRate}%</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-text-tertiary font-medium">
                    {isVi ? 'Số bài đạt' : 'Passed'}
                  </span>
                  <span className="font-bold text-text-primary">
                    {passedTests} {isVi ? 'bài' : 'tests'}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-text-tertiary font-medium">
                    {isVi ? 'Cần cải thiện' : 'Needs Work'}
                  </span>
                  <span className="font-bold text-rose-600 dark:text-rose-400">
                    {Math.max(0, totalTests - passedTests)} {isVi ? 'bài' : 'tests'}
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-2 flex-1">
              <span className="text-[11px] font-bold text-text-tertiary uppercase tracking-wider block">
                {isVi ? 'Lượt làm gần nhất' : 'Latest Attempts'}
              </span>
              {recentTopActivities.length === 0 ? (
                <p className="text-xs text-text-tertiary italic p-3 text-center rounded-xl bg-surface-subtle/30">
                  {isVi ? 'Chưa có bài kiểm tra nào hoàn thành.' : 'No completed tests yet.'}
                </p>
              ) : (
                recentTopActivities.map((act) => (
                  <div
                    key={act.id}
                    onClick={() => handleNavigateActivity(act)}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-surface-subtle/50 hover:bg-surface-subtle border border-border/40 hover:border-border transition-all cursor-pointer text-xs group"
                  >
                    <div className="min-w-0 flex-1 pr-2">
                      <span className="font-bold text-text-primary truncate block group-hover:text-primary transition-colors text-[11px]">
                        {act.title}
                      </span>
                      <span className="text-[10px] text-text-tertiary truncate block">
                        {new Date(act.submittedAt).toLocaleDateString(isVi ? 'vi-VN' : 'en-US')} • {act.subtitle}
                      </span>
                    </div>
                    <span
                      className={`font-black text-[11px] px-2 py-0.5 rounded-md shrink-0 ${
                        act.isPassed
                          ? 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300'
                          : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                      }`}
                    >
                      {act.scoreText}
                    </span>
                  </div>
                ))
              )}
            </div>

            <div className="pt-2 border-t border-border/60 flex items-center justify-between text-[11px]">
              <span className="text-text-tertiary font-medium">
                {isVi ? 'Bấm vào bài để xem lại chi tiết' : 'Click an attempt to view details'}
              </span>
              <Button
                onClick={() => onNavigate('/exam-history')}
                variant="ghost"
                size="sm"
                className="rounded-xl text-xs font-bold gap-1 cursor-pointer h-7 px-2 text-primary hover:text-primary"
              >
                <span>{isVi ? 'Tất cả' : 'View All'}</span>
                <ArrowRight size={11} />
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl border border-border/80 bg-surface p-4 shadow-xs flex items-center justify-between gap-2">
          <div className="space-y-1">
            <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-black bg-purple-500/15 text-purple-700 dark:text-purple-300">
              {isVi ? 'Khởi điểm' : 'Starting Score'}
            </span>
            <div className="text-xl font-black text-text-primary">
              {baselineScore > 0 ? `${baselineScore}${pt}` : '--'}
            </div>
            <p className="text-[11px] text-text-tertiary">
              {selectedSkillsType === '4SKILLS' && (speakingScore > 0 || writingScore > 0)
                ? `L: ${listeningScore}${pt} • R: ${readingScore}${pt} • S: ${speakingScore}${pt} • W: ${writingScore}${pt}`
                : listeningScore > 0 || readingScore > 0
                  ? `L: ${listeningScore}${pt} • R: ${readingScore}${pt}`
                  : (isVi ? 'Baseline đầu vào' : 'Placement baseline')}
            </p>
          </div>
          <div className="w-10 h-10 rounded-2xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center font-bold shrink-0">
            <Compass size={20} />
          </div>
        </div>

        <div className="rounded-2xl border border-border/80 bg-surface p-4 shadow-xs flex items-center justify-between gap-2">
          <div className="space-y-1">
            <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-black bg-amber-500/15 text-amber-700 dark:text-amber-300">
              {isVi ? 'Kỷ lục TOEIC' : 'TOEIC Personal Best'}
            </span>
            <div className="text-xl font-black text-amber-600 dark:text-amber-400">
              {peakToeicScore > 0 ? `${peakToeicScore}${pt}` : '--'}
            </div>
            <p className="text-[11px] text-text-tertiary">
              {isVi ? 'Điểm TOEIC cao nhất' : 'Highest TOEIC score'}
            </p>
          </div>
          {toeicProgression.length >= 2 ? (
            <MiniSparkline
              data={toeicProgression}
              color="#f59e0b"
              gradientId="sparkline-peak"
            />
          ) : (
            <div className="w-10 h-10 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center font-bold shrink-0">
              <Trophy size={20} />
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-border/80 bg-surface p-4 shadow-xs flex items-center justify-between gap-2">
          <div className="space-y-1">
            <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-black bg-indigo-500/15 text-indigo-700 dark:text-indigo-300">
              {isVi ? 'Tăng trưởng TOEIC' : 'TOEIC Growth'}
            </span>
            <div
              className={`text-xl font-black ${
                netGrowthToeic >= 0 ? 'text-indigo-600 dark:text-indigo-400' : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              {toeicTimelinePoints.length > 0 ? (netGrowthToeic >= 0 ? `+${netGrowthToeic}${pt}` : `${netGrowthToeic}${pt}`) : '--'}
            </div>
            <p className="text-[11px] text-text-tertiary">
              {isVi ? 'So với xuất phát' : 'Since baseline'}
            </p>
          </div>
          {toeicProgression.length >= 2 ? (
            <MiniSparkline
              data={toeicProgression}
              color={netGrowthToeic >= 0 ? '#4F46E5' : '#f43f5e'}
              gradientId="sparkline-growth"
            />
          ) : (
            <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold shrink-0">
              <TrendingUp size={20} />
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-border/80 bg-surface p-4 shadow-xs flex items-center justify-between gap-2">
          <div className="space-y-1">
            <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-black bg-sky-500/15 text-sky-700 dark:text-sky-300">
              {isVi ? 'Mục tiêu TOEIC' : 'TOEIC Target'}
            </span>
            <div className="text-xl font-black text-sky-600 dark:text-sky-400">
              {targetScore > 0 ? `${targetScore}${pt}` : (isVi ? 'Chưa đặt' : 'Not set')}
            </div>
            <p className="text-[11px] text-text-tertiary">
              {targetScore > 0
                ? isVi
                  ? `Đạt ${Math.min(100, Math.max(0, Math.round(((peakToeicScore || latestToeicScore) / targetScore) * 100)))}% mục tiêu`
                  : `${Math.min(100, Math.max(0, Math.round(((peakToeicScore || latestToeicScore) / targetScore) * 100)))}% of target reached`
                : (isVi ? 'Chuẩn đầu ra' : 'Target milestone')}
            </p>
          </div>
          <div className="w-10 h-10 rounded-2xl bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center font-bold shrink-0">
            <Target size={20} />
          </div>
        </div>
      </div>
    </div>
  )
}
