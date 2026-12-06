// Khối phân tích chuyên sâu sau dịch gồm giải thích ngữ cảnh, từ vựng trọng tâm và ghi chú ngữ pháp.
'use client'

import { BookOpen, Lightbulb, ShieldCheck, Volume2 } from 'lucide-react'
import type { TranslationResponse } from '@/features/ai-learning/services/ai.service'
import { useLanguage } from '@/hooks/use.language'

export interface TranslateInsightsPanelProps {
  result: TranslationResponse
  onSpeakWord: (word: string) => void
}

export function TranslateInsightsPanel({
  result,
  onSpeakWord,
}: TranslateInsightsPanelProps) {
  const { isVietnamese: isVi } = useLanguage()
  const hasContext = Boolean(result.context_explanation)
  const vocabulary = result.key_vocabulary || []
  const grammarNotes = result.grammar_notes || []

  if (!hasContext && vocabulary.length === 0 && grammarNotes.length === 0) {
    return null
  }

  return (
    <section
      aria-label={
        isVi
          ? 'Phân tích ngữ cảnh, từ vựng và ngữ pháp'
          : 'Context, vocabulary and grammar analysis'
      }
      className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-300"
    >
      {hasContext && (
        <div className="relative overflow-hidden rounded-[22px] border border-indigo-200/80 bg-gradient-to-r from-indigo-50/70 via-card to-sky-50/45 p-5 pl-6 shadow-xs dark:border-indigo-800/50 dark:from-indigo-950/35 dark:via-card dark:to-sky-950/25 space-y-2">
          <div className="absolute bottom-0 left-0 top-0 w-1 bg-gradient-to-b from-[#232DC4] to-[#4f46e5]" />
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600/12 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-300">
              <Lightbulb size={15} />
            </span>
            <span>
              {isVi ? 'Ngữ cảnh & Dụng ý câu dịch' : 'Context & Nuance'}
            </span>
          </div>
          <p className="text-sm font-medium leading-relaxed text-text-primary">
            {result.context_explanation}
          </p>
        </div>
      )}

      {(vocabulary.length > 0 || grammarNotes.length > 0) && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {vocabulary.length > 0 && (
            <div className="rounded-[22px] border border-border/85 bg-card p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-border/70 pb-3">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-indigo-200/70 bg-indigo-50 text-indigo-600 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-400">
                    <BookOpen size={14} />
                  </span>
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-text-primary">
                    {isVi ? 'Từ vựng trọng tâm trong câu' : 'Key Vocabulary'}
                  </h3>
                </div>
                <span className="rounded-full border border-indigo-200/80 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-extrabold text-indigo-700 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-300 tabular-nums">
                  {vocabulary.length} {isVi ? 'từ' : 'words'}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {vocabulary.map((item, idx) => (
                  <div
                    key={`${item.word}-${idx}`}
                    className="flex items-start justify-between gap-2.5 rounded-2xl border border-border/80 bg-surface-subtle/50 p-3.5 transition hover:border-indigo-300/90 hover:bg-card"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[13.5px] font-extrabold text-text-primary">
                          {item.word}
                        </span>
                        {item.part_of_speech && (
                          <span className="rounded-md border border-indigo-200/70 bg-indigo-50 px-1.5 py-0.5 font-mono text-[10px] font-bold text-indigo-700 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-300">
                            {item.part_of_speech}
                          </span>
                        )}
                      </div>
                      <p className="text-xs leading-snug text-text-secondary">
                        {item.meaning}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSpeakWord(item.word)}
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-border/75 bg-card text-text-tertiary transition hover:border-indigo-300 hover:text-indigo-600 cursor-pointer"
                      title={isVi ? 'Phát âm từ vựng' : 'Pronounce word'}
                    >
                      <Volume2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {grammarNotes.length > 0 && (
            <div className="rounded-[22px] border border-border/85 bg-card p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between border-b border-border/70 pb-3">
                <div className="flex items-center gap-2">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-sky-200/70 bg-sky-50 text-sky-600 dark:border-sky-800/60 dark:bg-sky-950/60 dark:text-sky-400">
                    <ShieldCheck size={14} />
                  </span>
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-text-primary">
                    {isVi ? 'Phân tích cấu trúc ngữ pháp' : 'Grammar Breakdown'}
                  </h3>
                </div>
                <span className="rounded-full border border-sky-200/80 bg-sky-50 px-2.5 py-0.5 text-[11px] font-extrabold text-sky-700 dark:border-sky-800/60 dark:bg-sky-950/60 dark:text-sky-300">
                  {isVi ? 'Ngữ pháp trọng điểm' : 'Key Grammar'}
                </span>
              </div>

              <div className="space-y-2.5">
                {grammarNotes.map((note, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-3 rounded-2xl border border-border/80 bg-surface-subtle/50 p-3.5 text-xs leading-relaxed text-text-primary"
                  >
                    <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-sky-600/12 text-[10.5px] font-black text-sky-700 dark:bg-sky-500/20 dark:text-sky-300 tabular-nums">
                      {idx + 1}
                    </span>
                    <span className="font-medium leading-relaxed">{note}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
