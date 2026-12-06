// Component thẻ mục tiêu cá nhân hóa dạng đồng hồ đo tiến độ theo phong cách thiết kế Cuba Monthly Target Widget hỗ trợ đa ngôn ngữ.
'use client'

import { Rocket, GraduationCap, Target } from 'lucide-react'
import { useLanguage } from '@/hooks/use.language'

interface GogoConfigurationCardProps {
  targetScore?: number
  currentScore?: number
  baselineScore?: number
  courseProgressPercent?: number
  completedCourses?: number
  totalCourses?: number
  toeicAttemptsCount?: number
  onPractice?: () => void
  onCourses?: () => void
}

function SemiCircleTargetGauge({
  percent,
  label,
  size = 200,
  strokeWidth = 12,
}: {
  percent: number
  label: string
  size?: number
  strokeWidth?: number
}) {
  const width = size
  const height = size / 2 + strokeWidth + 8
  const cx = size / 2
  const cy = size / 2 + 2
  const radius = (size - strokeWidth) / 2 - 4

  const clamped = Math.min(100, Math.max(0, percent))
  const circumference = Math.PI * radius
  const strokeDashoffset = circumference - (clamped / 100) * circumference

  const polarToCartesian = (angleDeg: number) => {
    const angleRad = (angleDeg * Math.PI) / 180
    return {
      x: cx + radius * Math.cos(angleRad),
      y: cy - radius * Math.sin(angleRad),
    }
  }

  const startPt = polarToCartesian(180)
  const endPt = polarToCartesian(0)
  const bgPath = `M ${startPt.x} ${startPt.y} A ${radius} ${radius} 0 0 1 ${endPt.x} ${endPt.y}`

  const angle = 180 - (clamped / 100) * 180
  const needleEnd = polarToCartesian(angle)

  return (
    <div className="relative flex flex-col items-center justify-center">
      <svg width={width} height={height} className="overflow-visible">
        <defs>
          <linearGradient id="cubaTargetGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#4F46E5" />
            <stop offset="50%" stopColor="#06b6d4" />
            <stop offset="100%" stopColor="#6366f1" />
          </linearGradient>
        </defs>

        <path
          d={bgPath}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          className="text-border/40"
        />

        {clamped > 0 && (
          <path
            d={bgPath}
            fill="none"
            stroke="url(#cubaTargetGrad)"
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            style={{ strokeDashoffset }}
            strokeLinecap="round"
            className="transition-all duration-700 ease-out"
          />
        )}

        <circle cx={cx} cy={cy} r={7} fill="#4F46E5" />
        <circle cx={cx} cy={cy} r={3} fill="#ffffff" />
        <line
          x1={cx}
          y1={cy}
          x2={needleEnd.x}
          y2={needleEnd.y}
          stroke="#4F46E5"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>

      <div className="text-center -mt-2">
        <span className="text-2xl sm:text-3xl font-black text-text-primary tracking-tight">
          {clamped}%
        </span>
        <span className="text-[11px] font-bold text-text-tertiary block">
          {label}
        </span>
      </div>
    </div>
  )
}

export function GogoConfigurationCard({
  targetScore = 0,
  currentScore = 0,
  baselineScore = 0,
  courseProgressPercent = 0,
  completedCourses = 0,
  totalCourses = 0,
  toeicAttemptsCount = 0,
  onPractice,
  onCourses,
}: GogoConfigurationCardProps) {
  const { isVietnamese } = useLanguage()
  const isVi = isVietnamese

  const hasExamScore = currentScore > 0 || baselineScore > 0
  const toeicPercent = targetScore > 0 ? Math.min(100, Math.round((currentScore / targetScore) * 100)) : 0
  const useToeicGauge = currentScore > 0 && (targetScore > 0 || totalCourses === 0)
  const displayPercent = useToeicGauge
    ? toeicPercent
    : totalCourses > 0
      ? courseProgressPercent
      : 0
  const gaugeLabel = useToeicGauge
    ? (isVi ? 'Tiến độ chạm đích TOEIC' : 'TOEIC Goal Progress')
    : totalCourses > 0
      ? (isVi ? 'Tiến độ khóa học' : 'Course Progress')
      : hasExamScore
        ? (isVi ? 'Tiến độ chạm đích TOEIC' : 'TOEIC Goal Progress')
        : (isVi ? 'Chưa có bài kiểm tra' : 'No Exam Data Yet')

  return (
    <div className="rounded-3xl bg-surface border border-border p-5 sm:p-6 shadow-xs flex flex-col justify-between h-full space-y-4">
      <div className="flex items-center gap-2 pb-2 border-b border-border/60">
        <span className="p-1.5 rounded-xl bg-primary/10 text-primary">
          <Target className="w-4 h-4" />
        </span>
        <div>
          <h3 className="text-sm font-extrabold text-text-primary uppercase tracking-wider">
            {isVi ? 'Mục Tiêu Khóa Học & Đề Thi' : 'Course & Exam Target'}
          </h3>
          <p className="text-[11px] text-text-tertiary">
            {isVi ? 'Đồng bộ tiến độ khóa học và điểm thi TOEIC' : 'Synced with course progress & TOEIC exams'}
          </p>
        </div>
      </div>

      <div className="flex flex-col items-center justify-center py-2">
        <SemiCircleTargetGauge percent={displayPercent} label={gaugeLabel} />
      </div>

      {hasExamScore ? (
        <div className="grid grid-cols-3 gap-2 p-3 rounded-2xl bg-surface-subtle/60 border border-border/80 text-center">
          <div className="space-y-0.5">
            <span className="text-[10px] font-semibold text-text-tertiary uppercase">
              {isVi ? 'Khởi điểm' : 'Baseline'}
            </span>
            <span className="text-sm font-black text-text-secondary block">
              {baselineScore > 0 ? `${baselineScore}${isVi ? 'đ' : ' pts'}` : '--'}
            </span>
          </div>

          <div className="space-y-0.5 border-x border-border/60">
            <span className="text-[10px] font-semibold text-text-tertiary uppercase">
              {isVi ? 'Hiện tại' : 'Current'}
            </span>
            <span className="text-sm font-black text-primary block">
              {currentScore > 0 ? `${currentScore}${isVi ? 'đ' : ' pts'}` : '--'}
            </span>
          </div>

          <div className="space-y-0.5">
            <span className="text-[10px] font-semibold text-text-tertiary uppercase">
              {isVi ? 'Mục tiêu' : 'Target'}
            </span>
            <span className="text-sm font-black text-indigo-600 dark:text-indigo-400 block">
              {targetScore > 0 ? `${targetScore}${isVi ? 'đ' : ' pts'}` : '--'}
            </span>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-2 p-3 rounded-2xl bg-surface-subtle/60 border border-border/80 text-center">
          <div className="space-y-0.5">
            <span className="text-[10px] font-semibold text-text-tertiary uppercase">
              {isVi ? 'Khóa học' : 'Courses'}
            </span>
            <span className="text-sm font-black text-text-primary block">
              {completedCourses}/{totalCourses}
            </span>
          </div>

          <div className="space-y-0.5 border-x border-border/60">
            <span className="text-[10px] font-semibold text-text-tertiary uppercase">
              {isVi ? 'Đề TOEIC' : 'Exams'}
            </span>
            <span className="text-sm font-black text-primary block">
              {toeicAttemptsCount} {isVi ? 'bài' : 'done'}
            </span>
          </div>

          <div className="space-y-0.5">
            <span className="text-[10px] font-semibold text-text-tertiary uppercase">
              {isVi ? 'Mục tiêu' : 'Target'}
            </span>
            <span className="text-sm font-black text-indigo-600 dark:text-indigo-400 block">
              {targetScore > 0 ? `${targetScore}${isVi ? 'đ' : ' pts'}` : '--'}
            </span>
          </div>
        </div>
      )}

      <div className="flex items-center gap-2 pt-1">
        {onPractice && (
          <button
            type="button"
            onClick={onPractice}
            className="flex-1 px-3 py-2 rounded-2xl bg-primary text-white hover:bg-primary-hover text-xs font-bold shadow-xs transition-all duration-200 cursor-pointer flex items-center justify-center gap-1.5 hover:scale-[1.02]"
          >
            <Rocket className="w-3.5 h-3.5" />
            <span>{isVi ? 'Thi thử TOEIC' : 'TOEIC Exam'}</span>
          </button>
        )}

        {onCourses && (
          <button
            type="button"
            onClick={onCourses}
            className="flex-1 px-3 py-2 rounded-2xl bg-surface hover:bg-surface-subtle text-text-secondary hover:text-text-primary border border-border text-xs font-bold transition-all duration-200 cursor-pointer flex items-center justify-center gap-1.5"
          >
            <GraduationCap className="w-3.5 h-3.5" />
            <span>{isVi ? 'Khóa học' : 'Courses'}</span>
          </button>
        )}
      </div>
    </div>
  )
}
