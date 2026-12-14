// Nút "Giải thích AI" cho từng câu hỏi bài kiểm tra khóa học: chỉ gọi AI khi học viên bấm, backend tự dùng lại lời giải đã lưu.
'use client'

import { useState } from 'react'
import { AlertTriangle, Lightbulb, Loader2, RotateCcw, Sparkles, Target, XCircle, CheckCircle2 } from 'lucide-react'
import { useLanguage } from '@/hooks/use.language'
import { courseService } from '@/features/courses/services/course.service'

type ExplainResult = Awaited<ReturnType<typeof courseService.explainTestMistakes>>
type ExplanationDetail = ExplainResult['explanations'][number]

interface CourseQuestionAiExplainProps {
  courseId: string
  testTitle?: string
  testType?: string
  questionNumber: number
  questionText: string
  selectedAnswer: string
  correctAnswer: string
  isCorrect: boolean
}

export function CourseQuestionAiExplain({
  courseId,
  testTitle,
  testType,
  questionNumber,
  questionText,
  selectedAnswer,
  correctAnswer,
  isCorrect,
}: CourseQuestionAiExplainProps) {
  const { isVietnamese: isVi } = useLanguage()
  const [status, setStatus] = useState<'idle' | 'loading' | 'done' | 'error'>('idle')
  const [detail, setDetail] = useState<ExplanationDetail | null>(null)
  const [isOpen, setIsOpen] = useState(false)

  const requestExplanation = async () => {
    setStatus('loading')
    setIsOpen(true)
    try {
      const res = (await courseService.explainTestMistakes(courseId, {
        test_title: testTitle,
        test_type: testType,
        wrong_questions: [
          {
            question_number: questionNumber,
            question_text: questionText,
            user_selected_answer: selectedAnswer,
            correct_answer: correctAnswer,
          },
        ],
      })) as ExplainResult | { data?: ExplainResult }
      const data = 'data' in res && res.data ? res.data : (res as ExplainResult)
      const found = data?.explanations?.find((e) => e.question_number === questionNumber) ?? data?.explanations?.[0]
      if (!found || (!found.why_correct && !found.why_wrong)) throw new Error('empty')
      setDetail(found)
      setStatus('done')
    } catch {
      setStatus('error')
    }
  }

  const handleClick = () => {
    if (status === 'loading') return
    if (status === 'done') {
      setIsOpen((prev) => !prev)
      return
    }
    void requestExplanation()
  }

  const buttonLabel =
    status === 'loading'
      ? isVi ? 'AI đang phân tích...' : 'AI is analyzing...'
      : status === 'done'
        ? isOpen
          ? isVi ? 'Ẩn giải thích AI' : 'Hide AI explanation'
          : isVi ? 'Xem giải thích AI' : 'Show AI explanation'
        : isVi ? 'Giải thích AI' : 'AI Explanation'

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={handleClick}
        disabled={status === 'loading'}
        className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50/70 px-3.5 py-2 text-xs font-extrabold text-indigo-700 transition-colors hover:bg-indigo-100 disabled:cursor-wait disabled:opacity-80 dark:border-indigo-800/60 dark:bg-indigo-950/40 dark:text-indigo-300 dark:hover:bg-indigo-900/50 cursor-pointer"
      >
        {status === 'loading' ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
        <span>{buttonLabel}</span>
      </button>

      {isOpen && status === 'error' && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-200/80 bg-rose-50/70 px-3.5 py-2.5 text-xs text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-300">
          <span className="flex items-center gap-1.5 font-semibold">
            <AlertTriangle size={14} />
            {isVi ? 'Chưa lấy được giải thích từ AI. Vui lòng thử lại.' : 'Could not get an AI explanation. Please try again.'}
          </span>
          <button
            type="button"
            onClick={() => void requestExplanation()}
            className="inline-flex items-center gap-1 font-extrabold hover:underline cursor-pointer"
          >
            <RotateCcw size={12} />
            {isVi ? 'Thử lại' : 'Retry'}
          </button>
        </div>
      )}

      {isOpen && status === 'loading' && (
        <div className="space-y-2 rounded-2xl border border-indigo-200/70 bg-indigo-50/40 p-4 animate-pulse dark:border-indigo-900/50 dark:bg-indigo-950/20">
          <div className="h-3 w-1/3 rounded bg-indigo-200/70 dark:bg-indigo-800/50" />
          <div className="h-3 w-full rounded bg-indigo-200/60 dark:bg-indigo-800/40" />
          <div className="h-3 w-5/6 rounded bg-indigo-200/60 dark:bg-indigo-800/40" />
        </div>
      )}

      {isOpen && status === 'done' && detail && (
        <div className="space-y-2.5 rounded-2xl border border-indigo-200/80 bg-indigo-50/45 p-4 text-xs dark:border-indigo-800/50 dark:bg-indigo-950/25">
          <div className="flex items-center gap-1.5 font-extrabold text-indigo-700 dark:text-indigo-300">
            <Sparkles size={15} />
            <span>{isVi ? 'Gia sư AI giải thích' : 'AI Tutor Explanation'}</span>
          </div>

          {!isCorrect && detail.why_wrong && (
            <div className="flex gap-2">
              <XCircle size={14} className="mt-0.5 shrink-0 text-rose-500" />
              <p className="leading-relaxed text-text-primary">
                <span className="font-bold">{isVi ? 'Vì sao chưa đúng: ' : 'Why it is wrong: '}</span>
                {detail.why_wrong}
              </p>
            </div>
          )}

          {detail.why_correct && (
            <div className="flex gap-2">
              <CheckCircle2 size={14} className="mt-0.5 shrink-0 text-emerald-500" />
              <p className="leading-relaxed text-text-primary">
                <span className="font-bold">{isVi ? 'Vì sao đáp án đúng: ' : 'Why the answer is correct: '}</span>
                {detail.why_correct}
              </p>
            </div>
          )}

          {detail.trap_identified && (
            <div className="flex gap-2">
              <AlertTriangle size={14} className="mt-0.5 shrink-0 text-amber-500" />
              <p className="leading-relaxed text-text-secondary">
                <span className="font-bold text-text-primary">{isVi ? 'Bẫy cần tránh: ' : 'Trap to avoid: '}</span>
                {detail.trap_identified}
              </p>
            </div>
          )}

          {(detail.study_focus || detail.recommended_topic) && (
            <div className="flex flex-wrap gap-2 border-t border-indigo-200/60 pt-2.5 dark:border-indigo-800/40">
              {detail.recommended_topic && (
                <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-card px-2.5 py-0.5 text-[11px] font-bold text-indigo-700 dark:border-indigo-800/60 dark:text-indigo-300">
                  <Target size={11} />
                  {detail.recommended_topic}
                </span>
              )}
              {detail.study_focus && (
                <span className="inline-flex items-center gap-1 text-[11.5px] text-text-secondary">
                  <Lightbulb size={12} className="shrink-0 text-amber-500" />
                  {detail.study_focus}
                </span>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
