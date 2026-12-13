// Component biểu đồ cột phân tích nhịp độ luyện tập 7 ngày gần nhất của học viên hỗ trợ đa ngôn ngữ.
'use client'

import { useState } from 'react'
import { ArrowRight, Clock, Award } from 'lucide-react'
import { useLanguage } from '@/hooks/use.language'
import { studyDayMetrics, studyRhythmTotals, studyRhythmTime } from '../../lib/study-rhythm'
import type { TimeGrowth } from '@/features/progress/services/progress.service'

interface GogoGrowthVelocityCardProps {
  timeGrowth?: TimeGrowth | null
  onViewDetails?: () => void
}

export function GogoGrowthVelocityCard({
  timeGrowth,
  onViewDetails,
}: GogoGrowthVelocityCardProps) {
  const { isVietnamese } = useLanguage()
  const isVi = isVietnamese
  const [hoveredDayIdx, setHoveredDayIdx] = useState<number | null>(null)
  const [selectedDayIdx, setSelectedDayIdx] = useState<number | null>(null)

  const dailyBreakdown = timeGrowth?.daily_breakdown_7d || []
  const visibleDays = dailyBreakdown.slice(-7)
  const maxDayValue = Math.max(5, ...visibleDays.map(day => studyDayMetrics(day).activities ?? 0))
  const selectedDay = selectedDayIdx !== null ? visibleDays[selectedDayIdx] ?? null : null
  const totals = selectedDay ? studyDayMetrics(selectedDay) : studyRhythmTotals(visibleDays)
  const displayTimeFormatted = studyRhythmTime(totals.seconds)
  const displayActivities = totals.activities ?? '—'

  return (
    <div className="space-y-3 h-full flex flex-col">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-text-secondary uppercase tracking-wider truncate">
          {isVi ? 'Nhịp học 7 ngày' : '7-Day Study Rhythm'}
        </h2>
        {onViewDetails && (
          <button
            type="button"
            onClick={onViewDetails}
            className="text-xs font-semibold text-text-tertiary hover:text-primary transition-colors flex items-center gap-1 cursor-pointer shrink-0 whitespace-nowrap"
          >
            <span>{isVi ? 'Chi tiết' : 'Details'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      <div className="rounded-3xl bg-surface border border-border p-5 sm:p-6 shadow-xs flex-1 flex flex-col justify-between gap-4">
        <div className="my-auto space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-text-tertiary">
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-medium whitespace-nowrap">
                {selectedDay
                  ? `${selectedDay.day_name || selectedDay.date} (${selectedDay.date.slice(5)})`
                  : isVi
                  ? 'Lượt luyện mỗi ngày'
                  : 'Practice activities per day'}
              </span>
              {selectedDay && (
                <button
                  type="button"
                  onClick={() => setSelectedDayIdx(null)}
                  className="text-[10px] font-semibold text-primary hover:underline cursor-pointer whitespace-nowrap"
                >
                  {isVi ? 'Bỏ chọn' : 'Reset'}
                </button>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="flex items-center gap-1 whitespace-nowrap">
                <span className="w-2 h-2 rounded-full bg-indigo-500" />
                {isVi ? 'Câu đúng ≥70%' : 'Correct ≥70%'}
              </span>
              <span className="flex items-center gap-1 whitespace-nowrap">
                <span className="w-2 h-2 rounded-full bg-sky-500" />
                {isVi ? 'Dưới 70%' : '<70%'}
              </span>
              <span className="flex items-center gap-1 whitespace-nowrap">
                <span className="w-2 h-2 rounded-full bg-slate-400" />
                {isVi ? 'Chưa có % đúng' : 'No accuracy data'}
              </span>
            </div>
          </div>

          <div className="h-40 flex items-end justify-between gap-2 pt-5 border-b border-border/80 pb-2">
            {visibleDays.map((d, idx) => {
              const { questions, activities, seconds, accuracy } = studyDayMetrics(d)
              const hasData = activities !== null && activities > 0
              const heightPct = hasData ? Math.max(18, Math.round((activities / maxDayValue) * 100)) : 0
              const isHighAcc = accuracy !== null && accuracy >= 70
              const activityLabel = `${activities ?? '—'} ${isVi ? 'lượt luyện' : 'practice activities'}`
              const questionLabel = questions > 0 ? `${questions} ${isVi ? 'câu' : 'questions'}` : ''
              const accuracyLabel = accuracy !== null ? `${accuracy}% ${isVi ? 'câu đúng' : 'correct'}` : ''
              const dayTime = seconds === null ? d.time_spent_formatted || '—' : studyRhythmTime(seconds)
              const isHovered = hoveredDayIdx === idx
              const isSelected = selectedDayIdx === idx

              return (
                <button
                  key={d.date}
                  type="button"
                  onClick={() => setSelectedDayIdx(isSelected ? null : idx)}
                  aria-label={[d.day_name || d.date, activityLabel, questionLabel, accuracyLabel, dayTime].filter(Boolean).join(' • ')}
                  aria-pressed={isSelected}
                  className="flex-1 min-w-0 flex flex-col items-center justify-end h-full relative cursor-pointer group rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  onMouseEnter={() => setHoveredDayIdx(idx)}
                  onMouseLeave={() => setHoveredDayIdx(null)}
                  onFocus={() => setHoveredDayIdx(idx)}
                  onBlur={() => setHoveredDayIdx(null)}
                >
                  {(hoveredDayIdx !== null ? isHovered : isSelected) && (
                    <div aria-hidden="true" style={{ bottom: hasData ? `calc(${heightPct}% + 1.75rem)` : '1.75rem' }} className={`absolute z-20 px-2.5 py-1.5 rounded-xl bg-slate-900 text-white text-[11px] font-semibold whitespace-nowrap shadow-md pointer-events-none text-center ${idx < 2 ? 'left-0' : idx >= visibleDays.length - 2 ? 'right-0' : 'left-1/2 -translate-x-1/2'}`}>
                      <div>
                        {d.day_name || d.date}: {activityLabel}
                      </div>
                      <div className="text-[10px] text-indigo-300">
                        {[questionLabel, accuracyLabel].filter(Boolean).join(' • ')}
                      </div>
                      <div className="text-[10px] text-slate-200">
                        {dayTime}
                      </div>
                    </div>
                  )}

                  {hasData ? (
                    <div
                      className={`w-full max-w-[30px] rounded-t-lg transition-all duration-300 ${
                        accuracy === null ? 'bg-slate-400' : isHighAcc
                          ? 'bg-gradient-to-t from-indigo-600 to-indigo-400 shadow-2xs'
                          : 'bg-gradient-to-t from-sky-600 to-sky-400 shadow-2xs'
                      } ${isHovered ? 'brightness-110 scale-x-105' : ''} ${
                        isSelected ? 'ring-2 ring-primary ring-offset-2 ring-offset-surface' : ''
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                  ) : (
                    <div
                      className={`w-full max-w-[30px] h-1.5 rounded-full bg-surface-subtle border ${
                        isSelected ? 'border-primary bg-primary/20' : 'border-border/60'
                      }`}
                    />
                  )}

                  <span
                    className={`mt-2 text-[11px] font-bold transition-colors ${
                      isSelected || isHovered ? 'text-primary' : 'text-text-tertiary'
                    }`}
                  >
                    {d.day_name || d.date.slice(5)}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <div className="min-w-0 p-2 sm:p-2.5 rounded-2xl border border-border/60 bg-surface-subtle/40 flex flex-col items-start gap-1">
            <span className="text-[11px] text-text-tertiary font-semibold flex items-center gap-1.5 whitespace-nowrap">
              <Clock className="w-3.5 h-3.5 text-text-tertiary shrink-0" />
              {isVi ? 'Thời gian' : 'Study Time'}
            </span>
            <span className="shrink-0 whitespace-nowrap text-sm font-extrabold text-text-primary tabular-nums">
              {displayTimeFormatted}
            </span>
          </div>

          <div className="min-w-0 p-2 sm:p-2.5 rounded-2xl border border-border/60 bg-surface-subtle/40 flex flex-col items-start gap-1">
            <span className="text-[11px] text-text-tertiary font-semibold flex items-center gap-1.5 whitespace-nowrap">
              <Award className="w-3.5 h-3.5 text-text-tertiary shrink-0" />
              {isVi ? 'Lượt luyện' : 'Activities'}
            </span>
            <span className="shrink-0 whitespace-nowrap text-sm font-extrabold text-text-primary tabular-nums">
              {displayActivities}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
