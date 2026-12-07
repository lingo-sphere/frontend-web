// Component hiển thị các thẻ KPI thống kê lịch sử làm bài kiểm tra.
'use client'

import { Trophy, CheckCircle2, Sparkles } from 'lucide-react'
import { useLanguage } from '@/hooks/use.language'

interface ExamHistoryKpiProps {
  stats: {
    total: number
    passed: number
    passRate: number
    avgScore: number
    totalCorrect: number
  }
}

export function ExamHistoryKpi({ stats }: ExamHistoryKpiProps) {
  const { isVietnamese: isVi } = useLanguage()

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
      <div className="p-4 rounded-2xl border border-border bg-surface shadow-xs flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-text-secondary">
            {isVi ? 'Tổng số lượt làm bài' : 'Total Attempts'}
          </span>
          <div className="p-1.5 rounded-xl bg-primary/10 text-primary">
            <Trophy size={16} />
          </div>
        </div>
        <div className="mt-3">
          <div className="text-2xl font-black text-text-primary">
            {stats.total}
          </div>
          <p className="text-[11px] font-semibold text-text-tertiary mt-0.5">
            {isVi ? 'lần hoàn thành bài test' : 'completed tests'}
          </p>
        </div>
      </div>

      <div className="p-4 rounded-2xl border border-indigo-500/30 bg-indigo-500/10 dark:bg-indigo-950/20 shadow-xs flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-indigo-800 dark:text-indigo-300">
            {isVi ? 'Tỷ lệ đạt chuẩn' : 'Pass Rate'}
          </span>
          <div className="p-1.5 rounded-xl bg-indigo-500/20 text-indigo-600 dark:text-indigo-400">
            <CheckCircle2 size={16} />
          </div>
        </div>
        <div className="mt-3">
          <div className="text-2xl font-black text-indigo-700 dark:text-indigo-300">
            {stats.passRate}%
          </div>
          <p className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 mt-0.5">
            {stats.passed} / {stats.total} {isVi ? 'bài đạt' : 'passed'}
          </p>
        </div>
      </div>

      <div className="p-4 rounded-2xl border border-border bg-surface shadow-xs flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-text-secondary">
            {isVi ? 'Tổng câu đúng' : 'Total Correct'}
          </span>
          <div className="p-1.5 rounded-xl bg-indigo-500/10 text-indigo-600">
            <Sparkles size={16} />
          </div>
        </div>
        <div className="mt-3">
          <div className="text-2xl font-black text-indigo-600 dark:text-indigo-400">
            {stats.totalCorrect}
          </div>
          <p className="text-[11px] font-semibold text-text-tertiary mt-0.5">
            {isVi ? 'câu trả lời chuẩn xác' : 'correct answers'}
          </p>
        </div>
      </div>

      <div className="p-4 rounded-2xl border border-amber-500/30 bg-amber-500/10 dark:bg-amber-950/20 shadow-xs flex flex-col justify-between">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-bold text-amber-800 dark:text-amber-300">
            {isVi ? 'Mức điểm trung bình' : 'Average Score'}
          </span>
          <div className="p-1.5 rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-400">
            <Trophy size={16} />
          </div>
        </div>
        <div className="mt-3">
          <div className="text-2xl font-black text-amber-700 dark:text-amber-300">
            {stats.avgScore}
          </div>
          <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-400 mt-0.5">
            {isVi ? 'điểm trung bình' : 'mean score'}
          </p>
        </div>
      </div>
    </div>
  )
}
