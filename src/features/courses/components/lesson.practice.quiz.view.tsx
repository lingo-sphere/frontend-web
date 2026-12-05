// Giao diện làm bài trắc nghiệm ôn tập củng cố kiến thức theo từng bài giảng trong khóa học.
'use client'

import { useState } from 'react'
import Image from 'next/image'
import {
  Award,
  BookOpenCheck,
  CheckCircle2,
  HelpCircle,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react'
import { CustomAudioPlayer } from '@/components/custom.audio.player'
import type { LessonQuestion } from '@/features/courses/types/course'
import { resolveMediaUrl } from '@/utils/media.utils'

interface LessonPracticeQuizViewProps {
  questions?: LessonQuestion[]
  lessonTitle?: string
}

export function LessonPracticeQuizView({
  questions = [],
  lessonTitle,
}: LessonPracticeQuizViewProps) {
  const [selectedAnswers, setSelectedAnswers] = useState<
    Record<number, string>
  >({})
  const [isSubmitted, setIsSubmitted] = useState(false)

  if (!questions || questions.length === 0) {
    return (
      <div className="my-4 space-y-4 rounded-[26px] border border-border/85 bg-card p-8 text-center shadow-2xs sm:p-12 animate-in fade-in duration-200">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 ring-8 ring-amber-50/60 dark:bg-amber-950/50 dark:text-amber-400 dark:ring-amber-950/30">
          <HelpCircle className="h-7 w-7" />
        </div>
        <div className="mx-auto max-w-md space-y-1.5">
          <h3 className="text-base font-black text-text-primary sm:text-lg">
            Chưa có câu hỏi ôn tập
          </h3>
          <p className="text-xs leading-relaxed text-text-secondary sm:text-sm">
            Bài học này hiện chưa có bộ câu hỏi trắc nghiệm ôn tập. Bạn có thể
            xem video và tham khảo tài liệu đính kèm ở các tab bên cạnh.
          </p>
        </div>
      </div>
    )
  }

  const handleSelectOption = (qIdx: number, optLetter: string) => {
    if (isSubmitted) return
    setSelectedAnswers((prev) => ({ ...prev, [qIdx]: optLetter }))
  }

  const correctCount = questions.reduce((count, q, idx) => {
    const chosen = selectedAnswers[idx]
    const correct = (q.correct_answer || '').trim().toUpperCase()
    return chosen && chosen.toUpperCase() === correct ? count + 1 : count
  }, 0)

  const answeredCount = Object.keys(selectedAnswers).length
  const totalCount = questions.length
  const answeredPercent = Math.round((answeredCount / totalCount) * 100)
  const scorePercent = Math.round((correctCount / totalCount) * 100)

  const handleReset = () => {
    setSelectedAnswers({})
    setIsSubmitted(false)
  }

  return (
    <div className="w-full space-y-5 animate-in fade-in duration-200">
      <section className="overflow-hidden rounded-[24px] border border-border/85 bg-card shadow-2xs">
        <div className="h-1 w-full bg-gradient-to-r from-[#232DC4] via-[#4f46e5] to-[#0ea5e9]" />

        <div className="flex flex-col justify-between gap-4 bg-gradient-to-r from-indigo-50/75 via-card to-sky-50/50 p-5 sm:flex-row sm:items-center sm:p-6 dark:from-indigo-950/35 dark:via-card dark:to-sky-950/25">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200/80 bg-indigo-50 px-2.5 py-0.5 text-[10.5px] font-extrabold uppercase tracking-wider text-indigo-700 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-300">
              <Sparkles size={11} />
              <span>Ôn tập & Củng cố</span>
            </div>
            <h2 className="text-base font-black tracking-tight text-text-primary sm:text-lg">
              {lessonTitle
                ? `Bài ôn tập: ${lessonTitle}`
                : 'Trắc nghiệm ôn tập bài học'}
            </h2>
            <p className="text-xs text-text-secondary">
              Gồm {totalCount} câu hỏi giúp ghi nhớ từ vựng và cấu trúc ngữ pháp
              trọng tâm trong bài giảng.
            </p>
          </div>

          {isSubmitted ? (
            <div className="flex shrink-0 items-center gap-3 rounded-2xl border border-emerald-200/90 bg-emerald-50/80 px-4 py-2.5 shadow-2xs dark:border-emerald-800/60 dark:bg-emerald-950/50">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm">
                <Award size={19} />
              </div>
              <div>
                <div className="text-[10.5px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                  Kết quả đạt được
                </div>
                <div className="text-base font-black text-emerald-800 tabular-nums dark:text-emerald-200">
                  {correctCount} / {totalCount} câu ({scorePercent}%)
                </div>
              </div>
            </div>
          ) : (
            <div className="min-w-[170px] space-y-1.5 rounded-2xl border border-border/80 bg-card/90 px-4 py-2.5 shadow-2xs">
              <div className="flex items-center justify-between gap-2 text-xs font-bold">
                <span className="text-text-secondary">Tiến độ trả lời</span>
                <span className="font-black text-indigo-700 tabular-nums dark:text-indigo-300">
                  {answeredCount}/{totalCount}
                </span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-indigo-100 dark:bg-indigo-950/70">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#232DC4] to-[#4f46e5] transition-all duration-300"
                  style={{ width: `${answeredPercent}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </section>

      <div className="space-y-4">
        {questions.map((q, idx) => {
          const chosen = selectedAnswers[idx]
          const correct = (q.correct_answer || '').trim().toUpperCase()
          const isQuestionCorrect =
            isSubmitted && Boolean(chosen) && chosen.toUpperCase() === correct
          const isQuestionWrong =
            isSubmitted && Boolean(chosen) && chosen.toUpperCase() !== correct
          const isMissed = isSubmitted && !chosen

          const accentBar = isSubmitted
            ? isQuestionCorrect
              ? 'bg-emerald-500'
              : isMissed
                ? 'bg-amber-400'
                : 'bg-rose-500'
            : chosen
              ? 'bg-indigo-600'
              : 'bg-border'

          const headerBg = isSubmitted
            ? isQuestionCorrect
              ? 'border-emerald-200/70 bg-gradient-to-r from-emerald-50/75 via-card to-card dark:border-emerald-800/40 dark:from-emerald-950/35'
              : isMissed
                ? 'border-amber-200/70 bg-gradient-to-r from-amber-50/75 via-card to-card dark:border-amber-800/40 dark:from-amber-950/35'
                : 'border-rose-200/70 bg-gradient-to-r from-rose-50/75 via-card to-card dark:border-rose-800/40 dark:from-rose-950/35'
            : 'border-border/75 bg-surface-subtle/35'

          return (
            <article
              key={q.id || `quiz-q-${idx}`}
              className="relative overflow-hidden rounded-[24px] border border-border/85 bg-card shadow-2xs transition-shadow hover:shadow-sm"
            >
              <span
                aria-hidden="true"
                className={`absolute bottom-0 left-0 top-0 w-1 transition-colors ${accentBar}`}
              />

              <div
                className={`flex flex-wrap items-center justify-between gap-2 border-b px-5 py-3 pl-6 ${headerBg}`}
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className={`inline-flex h-7 items-center rounded-lg px-2.5 text-xs font-black tabular-nums ${
                      isSubmitted
                        ? isQuestionCorrect
                          ? 'bg-emerald-600 text-white'
                          : isMissed
                            ? 'bg-amber-500 text-white'
                            : 'bg-rose-600 text-white'
                        : chosen
                          ? 'bg-gradient-to-r from-[#232DC4] to-[#4f46e5] text-white'
                          : 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                    }`}
                  >
                    Câu {idx + 1}
                  </span>

                  {isSubmitted && isQuestionCorrect && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300">
                      <CheckCircle2 size={12} />
                      <span>Chính xác</span>
                    </span>
                  )}

                  {isSubmitted && isQuestionWrong && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-0.5 text-[11px] font-extrabold text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/60 dark:text-rose-300">
                      <XCircle size={12} />
                      <span>Chưa chính xác</span>
                    </span>
                  )}

                  {isSubmitted && isMissed && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-700 dark:border-amber-800/60 dark:bg-amber-950/60 dark:text-amber-300">
                      <HelpCircle size={12} />
                      <span>Chưa chọn đáp án</span>
                    </span>
                  )}
                </div>

                {!isSubmitted && chosen && (
                  <span className="rounded-full border border-indigo-200/80 bg-indigo-50 px-2.5 py-0.5 text-[10.5px] font-extrabold text-indigo-700 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-300">
                    Đã chọn {chosen}
                  </span>
                )}
              </div>

              <div className="space-y-4 p-5 pl-6">
                <p className="whitespace-pre-wrap text-sm font-bold leading-relaxed text-text-primary sm:text-[15px]">
                  {q.question_text}
                </p>

                {(q.audio_url || q.media_url) && (
                  <div className="max-w-xl">
                    <CustomAudioPlayer
                      src={resolveMediaUrl(q.audio_url || q.media_url)}
                      title={`Audio câu ${idx + 1}`}
                    />
                  </div>
                )}

                {q.image_url && (
                  <div className="max-w-md overflow-hidden rounded-2xl border border-border/85">
                    <Image
                      src={resolveMediaUrl(q.image_url)}
                      alt={`Minh họa câu ${idx + 1}`}
                      width={640}
                      height={400}
                      unoptimized
                      className="h-auto w-full object-cover"
                    />
                  </div>
                )}

                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {(q.options || []).map((optText, optIdx) => {
                    const letter = String.fromCharCode(65 + optIdx)
                    const isChosen = chosen === letter
                    const isThisCorrect = letter === correct

                    let cardStyle =
                      'border-border/85 bg-surface-subtle/35 text-text-primary hover:border-indigo-300 hover:bg-indigo-50/45 dark:hover:border-indigo-700/60 dark:hover:bg-indigo-950/30'

                    if (isSubmitted) {
                      if (isThisCorrect) {
                        cardStyle =
                          'border-emerald-400 bg-emerald-50/80 text-emerald-950 font-semibold shadow-2xs dark:border-emerald-700/70 dark:bg-emerald-950/45 dark:text-emerald-100'
                      } else if (isChosen && !isThisCorrect) {
                        cardStyle =
                          'border-rose-400 bg-rose-50/80 text-rose-900 line-through dark:border-rose-700/70 dark:bg-rose-950/45 dark:text-rose-200'
                      } else {
                        cardStyle =
                          'border-border/60 bg-surface-subtle/25 text-text-tertiary'
                      }
                    } else if (isChosen) {
                      cardStyle =
                        'border-indigo-500 bg-gradient-to-r from-indigo-50/90 to-card text-indigo-900 font-bold shadow-2xs ring-2 ring-indigo-500/15 dark:border-indigo-600 dark:from-indigo-950/50 dark:text-indigo-200'
                    }

                    return (
                      <button
                        key={`${q.id || idx}-opt-${letter}`}
                        type="button"
                        disabled={isSubmitted}
                        onClick={() => handleSelectOption(idx, letter)}
                        className={`flex items-center gap-3 rounded-xl border px-3.5 py-3 text-left text-xs transition-all sm:text-[13.5px] ${
                          isSubmitted ? 'cursor-default' : 'cursor-pointer'
                        } ${cardStyle}`}
                      >
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-black transition-colors ${
                            isSubmitted && isThisCorrect
                              ? 'bg-emerald-600 text-white'
                              : isSubmitted && isChosen && !isThisCorrect
                                ? 'bg-rose-600 text-white'
                                : isChosen
                                  ? 'bg-gradient-to-r from-[#232DC4] to-[#4f46e5] text-white'
                                  : 'border border-border bg-card text-text-secondary'
                          }`}
                        >
                          {letter}
                        </span>
                        <span className="flex-1 leading-snug">{optText}</span>
                        {isSubmitted && isThisCorrect && (
                          <CheckCircle2
                            size={16}
                            className="shrink-0 text-emerald-600 dark:text-emerald-400"
                          />
                        )}
                        {isSubmitted && isChosen && !isThisCorrect && (
                          <XCircle
                            size={16}
                            className="shrink-0 text-rose-600 dark:text-rose-400"
                          />
                        )}
                      </button>
                    )
                  })}
                </div>

                {isSubmitted && q.explanation && (
                  <div className="space-y-1 rounded-2xl border border-sky-200/80 bg-sky-50/60 p-4 text-xs dark:border-sky-800/50 dark:bg-sky-950/30">
                    <div className="flex items-center gap-1.5 font-extrabold text-sky-700 dark:text-sky-300">
                      <BookOpenCheck size={15} />
                      <span>Lời giải chi tiết</span>
                    </div>
                    <p className="whitespace-pre-wrap pl-5.5 leading-relaxed text-text-primary">
                      {q.explanation}
                    </p>
                  </div>
                )}
              </div>
            </article>
          )
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border/85 bg-card p-4 shadow-2xs sm:px-5">
        {isSubmitted ? (
          <>
            <p className="text-xs font-semibold text-text-secondary">
              Bạn đã hoàn thành{' '}
              <strong className="font-extrabold text-emerald-700 dark:text-emerald-300">
                {correctCount}/{totalCount} câu đúng
              </strong>
              .
            </p>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-border/90 bg-surface-subtle/60 px-5 text-xs font-extrabold text-text-primary transition hover:border-indigo-300 hover:bg-indigo-50/60 hover:text-indigo-700 dark:hover:bg-indigo-950/50 dark:hover:text-indigo-300 cursor-pointer"
            >
              <RotateCcw size={14} />
              <span>Làm lại bài ôn tập</span>
            </button>
          </>
        ) : (
          <>
            <p className="text-xs font-medium text-text-secondary">
              Chọn đáp án cho các câu hỏi rồi bấm kiểm tra để xem lời giải chi
              tiết.
            </p>
            <button
              type="button"
              onClick={() => setIsSubmitted(true)}
              disabled={answeredCount === 0}
              className="ml-auto inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-[#232DC4] to-[#4f46e5] px-6 text-xs font-extrabold text-white shadow-md shadow-indigo-600/20 transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              <CheckCircle2 size={15} />
              <span>Kiểm tra đáp án</span>
            </button>
          </>
        )}
      </div>
    </div>
  )
}
