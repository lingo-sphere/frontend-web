// Component hiển thị chỉ số chính xác và xu hướng phát triển của các kỹ năng trọng tâm hỗ trợ đa ngôn ngữ.
'use client'

import { ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react'
import { useLanguage } from '@/hooks/use.language'
import type { SkillsSummary, TimeGrowth } from '@/features/progress/services/progress.service'

interface GogoCurrenciesCardProps {
  listeningScore?: number
  readingScore?: number
  speakingScore?: number
  writingScore?: number
  skillsSummary?: SkillsSummary | null
  skillsDelta?: TimeGrowth['skills_delta']
}

export function GogoCurrenciesCard({
  skillsSummary,
  skillsDelta,
}: GogoCurrenciesCardProps) {
  const { isVietnamese } = useLanguage()
  const isVi = isVietnamese

  const listeningStat = skillsSummary?.skills?.listening
  const readingStat = skillsSummary?.skills?.reading
  const grammarStat = skillsSummary?.skills?.grammar
  const speakingStat = skillsSummary?.skills?.speaking
  const writingStat = skillsSummary?.skills?.writing
  const pronunciationStat = skillsSummary?.skills?.pronunciation

  const items = [
    {
      id: 'listening',
      name: isVi ? 'Nghe hiểu (Listening)' : 'Listening Comprehension',
      sub: 'TOEIC Part 1 - Part 4',
      val: Math.round(listeningStat?.accuracy ?? 0),
      unit: '%' as const,
      hasData: Boolean(
        listeningStat?.has_data ||
          (listeningStat?.total_questions ?? 0) > 0 ||
          (listeningStat?.dictation_words ?? 0) > 0,
      ),
      delta: skillsDelta?.listening,
      trend: listeningStat?.trend,
    },
    {
      id: 'reading',
      name: isVi ? 'Đọc hiểu (Reading)' : 'Reading Comprehension',
      sub: 'TOEIC Part 5 - Part 7',
      val: Math.round(readingStat?.accuracy ?? 0),
      unit: '%' as const,
      hasData: Boolean(
        readingStat?.has_data || (readingStat?.total_questions ?? 0) > 0,
      ),
      delta: skillsDelta?.reading,
      trend: readingStat?.trend,
    },
    {
      id: 'grammar',
      name: isVi ? 'Ngữ pháp & Cấu trúc' : 'Grammar & Syntax',
      sub: isVi ? 'Ngữ pháp thực hành & Nhận diện lỗi' : 'Applied Grammar & Error Identification',
      val: Math.round(grammarStat?.accuracy ?? 0),
      unit: '%' as const,
      hasData: Boolean(
        grammarStat?.has_data || (grammarStat?.total_questions ?? 0) > 0,
      ),
      delta: skillsDelta?.grammar,
      trend: grammarStat?.trend,
    },
    {
      id: 'speaking',
      name: isVi ? 'Luyện nói & Phát âm AI' : 'Speaking & AI Pronunciation',
      sub: 'Fluency, Pronunciation & Intonation',
      val: Math.round(speakingStat?.accuracy ?? 0),
      unit: '/ 100' as const,
      hasData: Boolean(
        speakingStat &&
          ((speakingStat.graded_attempts ?? 0) > 0 || Boolean(speakingStat.has_data)),
      ),
      delta: skillsDelta?.speaking,
      trend: speakingStat?.trend,
    },
    {
      id: 'writing',
      name: isVi ? 'Luyện viết câu & Đoạn văn' : 'Writing & Paragraph Formation',
      sub: 'Grammar Accuracy & Coherence',
      val: Math.round(writingStat?.accuracy ?? 0),
      unit: '/ 100' as const,
      hasData: Boolean(
        writingStat &&
          ((writingStat.graded_attempts ?? 0) > 0 || Boolean(writingStat.has_data)),
      ),
      delta: skillsDelta?.writing,
      trend: writingStat?.trend,
    },
    {
      id: 'pronunciation',
      name: isVi ? 'Phát âm & Ngữ âm (IPA)' : 'Pronunciation (IPA)',
      sub: isVi ? 'Âm vị, trọng âm & độ chuẩn phát âm' : 'Phonemes, Stress & Articulation',
      val: Math.round(pronunciationStat?.accuracy ?? 0),
      unit: '%' as const,
      hasData: Boolean(
        pronunciationStat?.has_data || (pronunciationStat?.total_questions ?? 0) > 0,
      ),
      delta: skillsDelta?.pronunciation,
      trend: pronunciationStat?.trend,
    },
  ]

  return (
    <div className="space-y-3 h-full flex flex-col">
      <h2 className="text-sm font-bold text-text-secondary uppercase tracking-wider">
        {isVi ? 'Năng lực 6 Kỹ năng Trọng tâm' : '6 Core Skills Competency'}
      </h2>
      <div className="rounded-3xl bg-surface border border-border p-5 sm:p-6 shadow-xs flex-1 flex flex-col justify-between space-y-3">
        {items.map((item, index) => {
          const deltaVal = item.delta
          const hasData = item.hasData
          const hasDelta = hasData && deltaVal !== undefined && deltaVal !== 0
          const isImproving = hasDelta ? deltaVal > 0 : item.trend === 'IMPROVING'

          return (
            <div
              key={item.id}
              className={`flex items-center justify-between gap-4 py-2.5 ${
                index !== items.length - 1 ? 'border-b border-border/50' : ''
              }`}
            >
              <div className="space-y-0.5 min-w-[140px] flex-1">
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-text-primary">
                    {item.name}
                  </h3>
                  {hasDelta ? (
                    <span
                      className={`flex items-center text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                        isImproving
                          ? 'text-indigo-600 dark:text-indigo-400 bg-indigo-500/10'
                          : 'text-rose-600 dark:text-rose-400 bg-rose-500/10'
                      }`}
                    >
                      {isImproving ? (
                        <ArrowUpRight className="w-3 h-3 stroke-[2.5]" />
                      ) : (
                        <ArrowDownRight className="w-3 h-3 stroke-[2.5]" />
                      )}
                      {deltaVal > 0 ? `+${deltaVal}` : `${deltaVal}`}
                      {item.unit === '%' ? '%' : ''}
                    </span>
                  ) : hasData && item.trend && item.trend !== 'INSUFFICIENT_DATA' ? (
                    item.trend === 'IMPROVING' ? (
                      <span className="flex items-center text-[10px] font-bold px-1.5 py-0.5 rounded-full text-indigo-600 dark:text-indigo-400 bg-indigo-500/10">
                        <ArrowUpRight className="w-3 h-3 stroke-[2.5] mr-0.5" />
                        <span>{isVi ? 'Tiến bộ' : 'Improving'}</span>
                      </span>
                    ) : item.trend === 'DECLINING' ? (
                      <span className="flex items-center text-[10px] font-bold px-1.5 py-0.5 rounded-full text-rose-600 dark:text-rose-400 bg-rose-500/10">
                        <ArrowDownRight className="w-3 h-3 stroke-[2.5] mr-0.5" />
                        <span>{isVi ? 'Giảm' : 'Declining'}</span>
                      </span>
                    ) : (
                      <span className="flex items-center text-[10px] font-medium text-text-tertiary">
                        <Minus className="w-3 h-3 mr-0.5" />
                        <span>{isVi ? 'Ổn định' : 'Steady'}</span>
                      </span>
                    )
                  ) : null}
                </div>
                <p className="text-[11px] text-text-tertiary">
                  {item.sub}
                </p>
              </div>

              <div className="w-36 sm:w-44 flex flex-col items-end gap-1.5 shrink-0">
                <div className="flex items-baseline gap-1">
                  <span className="text-base font-extrabold text-text-primary tabular-nums">
                    {hasData ? (item.unit === '%' ? `${item.val}%` : `${item.val}`) : '--'}
                  </span>
                  {hasData && item.unit === '/ 100' && (
                    <span className="text-[10px] text-text-tertiary">/ 100</span>
                  )}
                </div>
                <div className="w-full h-2 rounded-full bg-surface-subtle border border-border/80 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      !hasData
                        ? 'bg-transparent'
                        : item.val >= 75
                        ? 'bg-indigo-500'
                        : item.val >= 50
                        ? 'bg-blue-500'
                        : item.val > 0
                        ? 'bg-amber-400 dark:bg-amber-500'
                        : 'bg-transparent'
                    }`}
                    style={{ width: `${hasData ? Math.min(100, item.val) : 0}%` }}
                  />
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
