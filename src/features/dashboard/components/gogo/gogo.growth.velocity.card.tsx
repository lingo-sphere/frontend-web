// Component biểu đồ cột phân tích nhịp độ luyện tập 7 ngày gần nhất của học viên hỗ trợ đa ngôn ngữ.
'use client'

import { useState } from 'react'
import { ArrowRight, Clock, Award } from 'lucide-react'
import { useLanguage } from '@/hooks/use.language'
import type { TimeGrowth, ActivityOverview } from '@/features/progress/services/progress.service'

interface GogoGrowthVelocityCardProps {
  timeGrowth?: TimeGrowth | null
  activityOverview?: ActivityOverview | null
  onViewDetails?: () => void
}

function formatStudySeconds(totalSeconds: number): string {
  const safe = Math.max(0, Math.round(totalSeconds))
  const hours = Math.floor(safe / 3600)
  const mins = Math.floor((safe % 3600) / 60)
  const secs = safe % 60
  if (hours > 0) return `${hours}h ${mins}m`
  return `${mins}m ${secs}s`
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
  const getDayMetric = (d: (typeof dailyBreakdown)[number]) => {
    const questions = d.questions_attempted || d.attempts || 0
    const exercises = d.exercises_count || 0
    const timeSeconds = d.time_spent_seconds || 0
    // Hỗ trợ cả bài trắc nghiệm (theo số câu) lẫn Writing/Speaking (theo số bài hoàn thành hoặc thời gian học)
    const barValue = questions > 0 ? questions : exercises > 0 ? exercises : timeSeconds > 0 ? 1 : 0
    return { questions, exercises, timeSeconds, barValue }
  }

  const maxDayValue = Math.max(5, ...visibleDays.map((d) => getDayMetric(d).barValue))

  const total7dTimeSeconds = visibleDays.reduce((sum, d) => sum + (d.time_spent_seconds || 0), 0)
  const total7dExercises = visibleDays.reduce((sum, d) => sum + (d.exercises_count || 0), 0)

  const selectedDay = selectedDayIdx !== null ? visibleDays[selectedDayIdx] ?? null : null
  const displayTimeFormatted = selectedDay
    ? selectedDay.time_spent_formatted || formatStudySeconds(selectedDay.time_spent_seconds || 0)
    : formatStudySeconds(total7dTimeSeconds)
  const displayExercises = selectedDay
    ? selectedDay.exercises_count ?? 0
    : total7dExercises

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
          <div className="flex items-center justify-between gap-2 text-[11px] text-text-tertiary">
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-medium whitespace-nowrap">
                {selectedDay
                  ? `${selectedDay.day_name || selectedDay.date} (${selectedDay.date.slice(5)})`
                  : isVi
                  ? 'Tần suất theo ngày'
                  : 'Daily frequency'}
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
            <div className="flex items-center gap-3 shrink-0">
              <span className="flex items-center gap-1 whitespace-nowrap">
                <span className="w-2 h-2 rounded-full bg-indigo-500" />
                {isVi ? 'Chính xác ≥70%' : 'Acc ≥70%'}
              </span>
              <span className="flex items-center gap-1 whitespace-nowrap">
                <span className="w-2 h-2 rounded-full bg-sky-500" />
                {isVi ? 'Dưới 70%' : '<70%'}
              </span>
            </div>
          </div>

          <div className="h-40 flex items-end justify-between gap-2 pt-5 border-b border-border/80 pb-2">
            {visibleDays.map((d, idx) => {
              const { questions, exercises, barValue } = getDayMetric(d)
              const acc = d.accuracy || 0
              const hasData = barValue > 0
              const heightPct = hasData ? Math.max(18, Math.round((barValue / maxDayValue) * 100)) : 0
              const isHighAcc = acc >= 70 && hasData
              const isHovered = hoveredDayIdx === idx
              const isSelected = selectedDayIdx === idx

              return (
                <button
                  key={d.date}
                  type="button"
                  onClick={() => setSelectedDayIdx(isSelected ? null : idx)}
                  className="flex-1 flex flex-col items-center justify-end h-full relative cursor-pointer group focus:outline-none"
                  onMouseEnter={() => setHoveredDayIdx(idx)}
                  onMouseLeave={() => setHoveredDayIdx(null)}
                >
                  {isHovered && (
                    <div className="absolute -top-11 z-20 px-2.5 py-1.5 rounded-xl bg-slate-900 text-white text-[11px] font-semibold whitespace-nowrap shadow-md pointer-events-none text-center">
                      <div>
                        {d.day_name || d.date}: {questions > 0 ? `${questions} ${isVi ? 'câu' : 'Qs'}` : `${exercises} ${isVi ? 'bài' : 'ex'}`}
                      </div>
                      <div className="text-[10px] text-indigo-300">
                        {acc > 0 ? `${acc}% ${isVi ? 'chính xác' : 'acc'} • ` : ''}
                        {d.time_spent_formatted || '0m'}
                      </div>
                    </div>
                  )}

                  {hasData ? (
                    <div
                      className={`w-full max-w-[30px] rounded-t-lg transition-all duration-300 ${
                        isHighAcc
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
          <div className="p-2.5 rounded-2xl border border-border/60 bg-surface-subtle/40 flex items-center justify-between gap-2">
            <span className="text-[11px] text-text-tertiary font-semibold flex items-center gap-1.5 whitespace-nowrap">
              <Clock className="w-3.5 h-3.5 text-text-tertiary shrink-0" />
              {isVi ? 'Thời gian' : 'Study Time'}
            </span>
            <span className="text-sm font-extrabold text-text-primary tabular-nums">
              {displayTimeFormatted}
            </span>
          </div>

          <div className="p-2.5 rounded-2xl border border-border/60 bg-surface-subtle/40 flex items-center justify-between gap-2">
            <span className="text-[11px] text-text-tertiary font-semibold flex items-center gap-1.5 whitespace-nowrap">
              <Award className="w-3.5 h-3.5 text-text-tertiary shrink-0" />
              {isVi ? 'Hoàn thành' : 'Completed'}
            </span>
            <span className="text-sm font-extrabold text-text-primary tabular-nums">
              {displayExercises} {isVi ? 'bài' : 'lessons'}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
