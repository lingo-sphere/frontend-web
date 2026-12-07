// Component hiển thị tiến trình hoàn thành khóa học, từ vựng và bài thi TOEIC kèm vòng tròn tiến độ hỗ trợ đa ngôn ngữ.
'use client'

import { useLanguage } from '@/hooks/use.language'
import type { ProgressMetrics, VocabStatsSummary, UnifiedCourseCardItem } from '@/features/progress/hooks/use.progress.data'

interface GogoProcessesCardProps {
  metrics: ProgressMetrics
  vocabStats?: VocabStatsSummary | null
  courses?: UnifiedCourseCardItem[]
  toeicAttemptsCount?: number
  courseTestsCount?: number
  courseAttemptsCount?: number
}

interface ProcessItem {
  id: string
  title: string
  subText: string
  countText: string
  percentage: number
}

function CircularProgress({ percentage }: { percentage: number }) {
  const radius = 18
  const stroke = 3
  const normalizedRadius = radius - stroke * 0.5
  const circumference = normalizedRadius * 2 * Math.PI
  const strokeDashoffset = circumference - (Math.min(100, Math.max(0, percentage)) / 100) * circumference

  return (
    <div className="relative w-12 h-12 flex items-center justify-center shrink-0">
      <svg height={radius * 2} width={radius * 2} className="-rotate-90">
        <circle
          stroke="currentColor"
          fill="transparent"
          strokeWidth={stroke}
          r={normalizedRadius}
          cx={radius}
          cy={radius}
          className="text-border/60"
        />
        {percentage > 0 && (
          <circle
            stroke="#4F46E5"
            fill="transparent"
            strokeWidth={stroke}
            strokeDasharray={`${circumference} ${circumference}`}
            style={{ strokeDashoffset }}
            strokeLinecap="round"
            r={normalizedRadius}
            cx={radius}
            cy={radius}
            className="transition-all duration-500"
          />
        )}
      </svg>
      <span className="absolute text-[10px] font-bold text-text-primary">
        {percentage}%
      </span>
    </div>
  )
}

export function GogoLearningProcessesCard({
  metrics,
  vocabStats,
  toeicAttemptsCount = 0,
  courseTestsCount,
  courseAttemptsCount,
}: GogoProcessesCardProps) {
  const { isVietnamese } = useLanguage()
  const isVi = isVietnamese

  const masteredVocab = vocabStats?.mastered_words ?? 0
  const totalVocab = vocabStats?.total_cards ?? vocabStats?.learned_words ?? 0
  const vocabPct = totalVocab > 0 ? Math.round((masteredVocab / totalVocab) * 100) : 0

  const totalCourses = metrics.totalCourses ?? 0
  const completedCourses = metrics.completedCourses ?? 0
  const coursePct = Math.min(100, Math.max(0, Math.round(metrics.avgProgress ?? 0)))

  const toeicDone = toeicAttemptsCount
  const passRate = metrics.passRate !== undefined ? Math.round(metrics.passRate) : 0
  const courseTests =
    courseTestsCount ??
    courseAttemptsCount ??
    Math.max(0, (metrics.totalAttemptsCount ?? 0) - toeicAttemptsCount)

  const items: ProcessItem[] = [
    {
      id: 'courses',
      title: isVi ? 'Khóa học chính khóa' : 'Main Curriculum Courses',
      subText: isVi ? 'Tiến độ hoàn thành bài học' : 'Lesson completion progress',
      countText: `${completedCourses} / ${totalCourses} ${isVi ? 'khóa' : 'courses'}`,
      percentage: coursePct,
    },
    {
      id: 'vocab',
      title: isVi ? 'Từ vựng ghi nhớ SRS' : 'SRS Memorized Vocabulary',
      subText: isVi ? 'Từ đã đạt cấp độ thành thạo' : 'Words reaching mastery level',
      countText: `${masteredVocab} / ${totalVocab} ${isVi ? 'từ' : 'words'}`,
      percentage: Math.min(100, vocabPct),
    },
    {
      id: 'toeic',
      title: isVi ? 'Đề thi TOEIC đã làm' : 'Attempted TOEIC Tests',
      subText: isVi ? 'Bài thi thử Full Test & Mini Test' : 'Full Test & Mini Test practice attempts',
      countText: `${toeicDone} ${isVi ? 'đề hoàn thành' : 'tests completed'}`,
      percentage: Math.min(100, toeicDone > 0 ? Math.min(100, toeicDone * 10) : 0),
    },
    {
      id: 'tests',
      title: isVi ? 'Tỷ lệ đạt bài kiểm tra' : 'Test Passing Rate',
      subText: `${courseTests} ${isVi ? 'lượt thi chương & tốt nghiệp' : 'chapter & final test attempts'}`,
      countText: `${passRate}% ${isVi ? 'tỷ lệ đỗ' : 'pass rate'}`,
      percentage: Math.min(100, passRate),
    },
  ]

  return (
    <div className="space-y-3 h-full flex flex-col">
      <h2 className="text-sm font-bold text-text-secondary uppercase tracking-wider">
        {isVi ? 'Tiến độ Rèn luyện & Khóa học' : 'Practice & Course Progress'}
      </h2>
      <div className="rounded-3xl bg-surface border border-border p-5 sm:p-6 shadow-xs flex-1 flex flex-col justify-between space-y-3">
        {items.map((item, index) => (
          <div
            key={item.id}
            className={`flex items-center justify-between gap-4 py-2.5 ${
              index !== items.length - 1 ? 'border-b border-border/50' : ''
            }`}
          >
            <div className="space-y-0.5 min-w-[140px]">
              <h3 className="text-sm font-bold text-text-primary">
                {item.title}
              </h3>
              <p className="text-[11px] text-text-tertiary">
                {item.subText}
              </p>
              <span className="text-xs font-semibold text-text-secondary block pt-0.5">
                {item.countText}
              </span>
            </div>

            <CircularProgress percentage={item.percentage} />
          </div>
        ))}
      </div>
    </div>
  )
}
