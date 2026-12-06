// Component phân tích trí nhớ và phân bổ các cấp độ từ vựng theo thuật toán ngắt quãng SRS hỗ trợ đa ngôn ngữ.
'use client'

import { ArrowRight, BookOpen, RotateCcw } from 'lucide-react'
import { useLanguage } from '@/hooks/use.language'
import type { VocabStatsSummary } from '@/features/progress/hooks/use.progress.data'
import type { VocabularyDashboardOverview } from '@/features/vocabulary/types/vocabulary.dashboard'

interface GogoVocabularyDonutCardProps {
  vocabStats?: VocabStatsSummary | null
  dashboardData?: VocabularyDashboardOverview | null
  onNavigate?: (path: string) => void
}

export function GogoVocabularyDonutCard({
  vocabStats,
  dashboardData,
  onNavigate,
}: GogoVocabularyDonutCardProps) {
  const { isVietnamese } = useLanguage()
  const isVi = isVietnamese

  const summary = dashboardData?.summary
  const memory = dashboardData?.memory_strength

  const totalWords = summary?.total_words ?? vocabStats?.total_cards ?? vocabStats?.learned_words ?? 0
  const masteredWords = summary?.mastered_count ?? vocabStats?.mastered_words ?? 0
  const learningWords = summary?.learning_count ?? Math.max(0, totalWords - masteredWords)
  const dueToday = summary?.due_today_count ?? vocabStats?.review_due ?? 0

  const deepMemCount = memory ? memory.deep_memory.count : masteredWords
  const stableCount = memory ? memory.stable.count : 0
  const learningCount = memory ? memory.learning.count : learningWords
  const fragileCount = memory ? memory.fragile.count : 0

  const deepPct = memory
    ? Math.round(memory.deep_memory.percentage)
    : totalWords > 0
      ? Math.round((deepMemCount / totalWords) * 100)
      : 0
  const stablePct = memory
    ? Math.round(memory.stable.percentage)
    : totalWords > 0
      ? Math.round((stableCount / totalWords) * 100)
      : 0
  const learningPct = memory
    ? Math.round(memory.learning.percentage)
    : totalWords > 0
      ? Math.round((learningCount / totalWords) * 100)
      : 0
  const fragilePct = memory
    ? Math.round(memory.fragile.percentage)
    : totalWords > 0
      ? Math.round((fragileCount / totalWords) * 100)
      : 0

  const radius = 68
  const circumference = 2 * Math.PI * radius

  return (
    <div className="space-y-3 h-full flex flex-col">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-text-secondary uppercase tracking-wider">
          {isVi ? 'Trí nhớ & Phân bổ Từ vựng SRS' : 'SRS Memory & Vocabulary Distribution'}
        </h2>
        {onNavigate && (
          <button
            type="button"
            onClick={() => onNavigate('/vocabulary')}
            className="text-xs font-semibold text-text-tertiary hover:text-primary transition-colors flex items-center gap-1 cursor-pointer"
          >
            <span>{isVi ? 'Sổ từ vựng' : 'Vocabulary Book'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      <div className="rounded-3xl bg-surface border border-border p-5 sm:p-6 shadow-xs flex-1 flex flex-col justify-between gap-4">
        <div className="my-auto flex flex-col sm:flex-row items-center justify-center gap-6 py-2">
          <div className="relative w-36 h-36 flex items-center justify-center shrink-0">
            <svg viewBox="0 0 156 156" className="w-full h-full -rotate-90">
              <circle
                cx="78"
                cy="78"
                r={radius}
                fill="none"
                stroke="currentColor"
                strokeWidth="7"
                className="text-border/40"
              />
              {totalWords > 0 && deepPct > 0 && (
                <circle
                  cx="78"
                  cy="78"
                  r={radius}
                  fill="none"
                  stroke="#10b981"
                  strokeWidth="7"
                  strokeDasharray={`${(deepPct / 100) * circumference} ${circumference}`}
                  strokeLinecap="round"
                  className="transition-all duration-500"
                />
              )}
              {totalWords > 0 && stablePct > 0 && (
                <circle
                  cx="78"
                  cy="78"
                  r={radius - 9}
                  fill="none"
                  stroke="#0ea5e9"
                  strokeWidth="6"
                  strokeDasharray={`${(stablePct / 100) * (2 * Math.PI * (radius - 9))} ${2 * Math.PI * (radius - 9)}`}
                  strokeLinecap="round"
                  className="transition-all duration-500"
                />
              )}
              {totalWords > 0 && learningPct > 0 && (
                <circle
                  cx="78"
                  cy="78"
                  r={radius - 17}
                  fill="none"
                  stroke="#f59e0b"
                  strokeWidth="5.5"
                  strokeDasharray={`${(learningPct / 100) * (2 * Math.PI * (radius - 17))} ${2 * Math.PI * (radius - 17)}`}
                  strokeLinecap="round"
                  className="transition-all duration-500"
                />
              )}
              {totalWords > 0 && fragilePct > 0 && (
                <circle
                  cx="78"
                  cy="78"
                  r={radius - 24.5}
                  fill="none"
                  stroke="#f43f5e"
                  strokeWidth="5"
                  strokeDasharray={`${(fragilePct / 100) * (2 * Math.PI * (radius - 24.5))} ${2 * Math.PI * (radius - 24.5)}`}
                  strokeLinecap="round"
                  className="transition-all duration-500"
                />
              )}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-xl sm:text-2xl font-black text-text-primary tracking-tight">
                {totalWords}
              </span>
              <span className="text-[10px] text-text-tertiary font-semibold uppercase tracking-wider">
                {isVi ? 'Tổng từ' : 'Total'}
              </span>
            </div>
          </div>

          <div className="flex-1 w-full space-y-2">
            {[
              {
                label: memory
                  ? (isVi ? 'Trí nhớ sâu (≥30d)' : 'Deep Memory (≥30d)')
                  : (isVi ? 'Đã thành thạo (≥21d)' : 'Mastered (≥21d)'),
                count: deepMemCount,
                pct: deepPct,
                dotColor: 'bg-emerald-500',
                barColor: 'bg-emerald-500',
              },
              {
                label: isVi ? 'Vững vàng (7-30d)' : 'Stable (7-30d)',
                count: stableCount,
                pct: stablePct,
                dotColor: 'bg-sky-500',
                barColor: 'bg-sky-500',
              },
              {
                label: isVi ? 'Đang ghi nhớ (1-7d)' : 'Learning (1-7d)',
                count: learningCount,
                pct: learningPct,
                dotColor: 'bg-amber-500',
                barColor: 'bg-amber-500',
              },
              {
                label: isVi ? 'Mới học / Cần ôn (<1d)' : 'Fragile / Review (<1d)',
                count: fragileCount,
                pct: fragilePct,
                dotColor: 'bg-rose-500',
                barColor: 'bg-rose-500',
              },
            ].map((item) => (
              <div key={item.label} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${item.dotColor}`} />
                    <span className="font-semibold text-text-primary">{item.label}</span>
                  </div>
                  <span className="font-bold text-text-secondary tabular-nums">
                    {item.count} {isVi ? 'từ' : 'words'} ({item.pct}%)
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-surface-subtle overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${item.barColor}`}
                    style={{ width: `${item.pct > 0 ? Math.max(4, item.pct) : 0}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-end pt-3 border-t border-border/60">
          <div className="flex items-center gap-2 w-full sm:w-auto">
            {dueToday > 0 ? (
              <button
                type="button"
                onClick={() => onNavigate?.('/vocabulary/learn/due-srs')}
                className="w-full sm:w-auto px-3.5 py-1.5 rounded-xl bg-primary text-white text-xs font-bold hover:bg-primary-hover transition-colors flex items-center justify-center gap-1.5 cursor-pointer shadow-2xs"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{isVi ? 'Ôn tập ngay' : 'Review Now'} ({dueToday})</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate?.('/vocabulary')}
                className="w-full sm:w-auto px-3.5 py-1.5 rounded-xl border border-primary/40 text-primary text-xs font-bold hover:bg-primary/10 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>{isVi ? 'Học từ mới' : 'Learn New Words'}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
