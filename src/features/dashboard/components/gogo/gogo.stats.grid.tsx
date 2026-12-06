// Component lưới 6 thẻ trực quan hóa năng lực kỹ năng học viên dạng biểu đồ vòng đo tiến độ tròn mini theo phong cách Cuba Admin hỗ trợ đa ngôn ngữ.
'use client'

import { BookOpen, Headphones, FileText, Layers, Mic, PenTool } from 'lucide-react'
import { useLanguage } from '@/hooks/use.language'
import type { ProgressMetrics, VocabStatsSummary } from '@/features/progress/hooks/use.progress.data'
import type { SkillsSummary } from '@/features/progress/services/progress.service'

interface GogoStatsGridProps {
  metrics: ProgressMetrics
  vocabStats?: VocabStatsSummary | null
  skillsSummary?: SkillsSummary | null
  listeningScore?: number
  readingScore?: number
  speakingScore?: number
  writingScore?: number
}

function MiniCircularGauge({
  value,
  max = 100,
  color,
  textColor,
  size = 56,
  strokeWidth = 5.5,
  displayValue,
}: {
  value: number
  max?: number
  color: string
  textColor: string
  size?: number
  strokeWidth?: number
  displayValue?: string
}) {
  const radius = (size - strokeWidth) / 2
  const circumference = 2 * Math.PI * radius
  const pct = Math.min(100, Math.max(0, max > 0 ? (value / max) * 100 : 0))
  const strokeDashoffset = circumference - (pct / 100) * circumference

  return (
    <div className="relative flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-border/40"
        />
        {pct > 0 && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            style={{ strokeDashoffset }}
            strokeLinecap="round"
            className="transition-all duration-700 ease-out"
          />
        )}
      </svg>
      <span className={`absolute text-[11px] font-black tracking-tight ${textColor}`}>
        {displayValue !== undefined ? displayValue : `${Math.round(value)}%`}
      </span>
    </div>
  )
}

export function GogoStatsGrid({
  vocabStats,
  skillsSummary,
}: GogoStatsGridProps) {
  const { isVietnamese } = useLanguage()
  const isVi = isVietnamese

  const readingStat = skillsSummary?.skills?.reading
  const listeningStat = skillsSummary?.skills?.listening
  const grammarStat = skillsSummary?.skills?.grammar
  const speakingStat = skillsSummary?.skills?.speaking
  const writingStat = skillsSummary?.skills?.writing

  const hasReadingData = Boolean(
    readingStat && (readingStat.has_data || (readingStat.total_questions ?? 0) > 0),
  )
  const hasListeningData = Boolean(
    listeningStat &&
      (listeningStat.has_data ||
        (listeningStat.total_questions ?? 0) > 0 ||
        (listeningStat.dictation_words ?? 0) > 0),
  )
  const hasGrammarData = Boolean(
    grammarStat && (grammarStat.has_data || (grammarStat.total_questions ?? 0) > 0),
  )
  const hasSpeakingData = Boolean(
    speakingStat && ((speakingStat.graded_attempts ?? 0) > 0 || speakingStat.has_data),
  )
  const hasWritingData = Boolean(
    writingStat && ((writingStat.graded_attempts ?? 0) > 0 || writingStat.has_data),
  )

  const readingAcc = hasReadingData ? Math.round(readingStat?.accuracy ?? 0) : 0
  const listeningAcc = hasListeningData ? Math.round(listeningStat?.accuracy ?? 0) : 0
  const grammarAcc = hasGrammarData ? Math.round(grammarStat?.accuracy ?? 0) : 0
  const speakingPts = hasSpeakingData ? Math.round(speakingStat?.accuracy ?? 0) : 0
  const writingPts = hasWritingData ? Math.round(writingStat?.accuracy ?? 0) : 0

  const learnedVocab = vocabStats?.learned_words ?? 0
  const masteredVocab = vocabStats?.mastered_words ?? 0
  const totalCards = vocabStats?.total_cards ?? learnedVocab
  const vocabPct = totalCards > 0 ? Math.round((masteredVocab / totalCards) * 100) : 0

  const statItems: Array<{
    id: string
    label: string
    value: number
    displayValue: string
    icon: typeof BookOpen
    color: string
    textColor: string
    iconBg: string
    badge: { label: string; bg: string } | null
    sub: string
    cardHover: string
  }> = [
    {
      id: 'reading',
      label: isVi ? 'Đọc hiểu' : 'Reading',
      value: hasReadingData ? readingAcc : 0,
      displayValue: hasReadingData ? `${readingAcc}%` : '--',
      icon: BookOpen,
      color: '#4F46E5',
      textColor: 'text-indigo-600 dark:text-indigo-400',
      iconBg: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400',
      badge: null,
      sub: isVi ? `${readingStat?.total_questions ?? 0} câu đã làm` : `${readingStat?.total_questions ?? 0} questions completed`,
      cardHover: 'hover:border-indigo-400/60 dark:hover:border-indigo-600/60',
    },
    {
      id: 'listening',
      label: isVi ? 'Nghe hiểu' : 'Listening',
      value: hasListeningData ? listeningAcc : 0,
      displayValue: hasListeningData ? `${listeningAcc}%` : '--',
      icon: Headphones,
      color: '#0284c7',
      textColor: 'text-sky-600 dark:text-sky-400',
      iconBg: 'bg-sky-500/10 text-sky-600 dark:text-sky-400',
      badge: null,
      sub: (listeningStat?.dictation_words ?? 0) > 0
        ? (isVi
            ? `${(listeningStat?.total_questions ?? 0) + (listeningStat?.dictation_words ?? 0)} câu & ô đã làm`
            : `${(listeningStat?.total_questions ?? 0) + (listeningStat?.dictation_words ?? 0)} questions & blanks completed`)
        : (isVi
            ? `${listeningStat?.total_questions ?? 0} câu đã làm`
            : `${listeningStat?.total_questions ?? 0} questions completed`),
      cardHover: 'hover:border-sky-400/60 dark:hover:border-sky-600/60',
    },
    {
      id: 'grammar',
      label: isVi ? 'Ngữ pháp' : 'Grammar',
      value: hasGrammarData ? grammarAcc : 0,
      displayValue: hasGrammarData ? `${grammarAcc}%` : '--',
      icon: FileText,
      color: '#84cc16',
      textColor: 'text-indigo-600 dark:text-indigo-400',
      iconBg: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400',
      badge: null,
      sub: isVi ? `${grammarStat?.total_questions ?? 0} câu đã làm` : `${grammarStat?.total_questions ?? 0} questions completed`,
      cardHover: 'hover:border-indigo-400/60 dark:hover:border-indigo-600/60',
    },
    {
      id: 'vocab',
      label: isVi ? 'Từ vựng SRS' : 'SRS Vocabulary',
      value: vocabPct,
      displayValue: `${learnedVocab}`,
      icon: Layers,
      color: '#6366f1',
      textColor: 'text-indigo-600 dark:text-indigo-400',
      iconBg: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400',
      badge: learnedVocab > 0
        ? {
            label: isVi ? `${masteredVocab} thuộc` : `${masteredVocab} mastered`,
            bg: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border-indigo-500/30',
          }
        : null,
      sub: learnedVocab > 0
        ? (masteredVocab > 0
            ? (isVi ? `${masteredVocab}/${learnedVocab} từ đã thuộc` : `${masteredVocab}/${learnedVocab} mastered`)
            : (isVi ? `${learnedVocab} từ đang học SRS` : `${learnedVocab} in SRS cycle`))
        : (isVi ? '0 từ đã học' : '0 words studied'),
      cardHover: 'hover:border-indigo-400/60 dark:hover:border-indigo-600/60',
    },
    {
      id: 'speaking',
      label: isVi ? 'Luyện nói' : 'Speaking',
      value: hasSpeakingData ? speakingPts : 0,
      displayValue: hasSpeakingData ? `${speakingPts}` : '--',
      icon: Mic,
      color: '#f59e0b',
      textColor: 'text-amber-600 dark:text-amber-400',
      iconBg: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
      badge: null,
      sub: isVi ? `${speakingStat?.total_attempts ?? 0} bài ghi âm` : `${speakingStat?.total_attempts ?? 0} recordings`,
      cardHover: 'hover:border-amber-400/60 dark:hover:border-amber-600/60',
    },
    {
      id: 'writing',
      label: isVi ? 'Luyện viết' : 'Writing',
      value: hasWritingData ? writingPts : 0,
      displayValue: hasWritingData ? `${writingPts}` : '--',
      icon: PenTool,
      color: '#2563EB',
      textColor: 'text-blue-600 dark:text-blue-400',
      iconBg: 'bg-blue-500/10 text-blue-600 dark:text-blue-400',
      badge: null,
      sub: isVi ? `${writingStat?.total_attempts ?? 0} bài luận` : `${writingStat?.total_attempts ?? 0} essays written`,
      cardHover: 'hover:border-blue-400/60 dark:hover:border-blue-600/60',
    },
  ]

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-text-secondary uppercase tracking-wider">
          {isVi ? 'Chỉ Số Năng Lực Trọng Tâm' : 'Core Competency Indicators'}
        </h2>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3 sm:gap-4">
        {statItems.map((item) => {
          const Icon = item.icon
          return (
            <div
              key={item.id}
              className="rounded-2xl border border-border p-3.5 sm:p-4 flex flex-col items-center justify-between text-center min-h-[160px] bg-surface"
            >
              <div className="w-full flex items-center justify-between pb-1">
                <span className={`p-1.5 rounded-xl flex items-center justify-center ${item.iconBg}`}>
                  <Icon className="w-4 h-4 stroke-[2]" />
                </span>
                {item.badge && (
                  <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full border ${item.badge.bg}`}>
                    {item.badge.label}
                  </span>
                )}
              </div>

              <div className="my-1">
                <MiniCircularGauge
                  value={item.value}
                  color={item.color}
                  textColor={item.textColor}
                  displayValue={item.displayValue}
                />
              </div>

              <div className="w-full space-y-0.5">
                <span className="text-xs font-bold text-text-primary block truncate">
                  {item.label}
                </span>
                <span className="text-[10px] text-text-tertiary block truncate">
                  {item.sub}
                </span>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
