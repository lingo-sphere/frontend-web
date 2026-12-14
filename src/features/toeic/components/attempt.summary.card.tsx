// Khối thẻ tổng quan điểm số, độ chính xác, phân tích Nghe/Đọc ETS và nhận xét giáo viên.
'use client'

import {
  AlertCircle,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Headphones,
  MessageSquareQuote,
  Mic,
  PenTool,
  Trophy,
} from 'lucide-react'
import { useLanguage } from '@/hooks/use.language'

interface AttemptSummaryCardProps {
  scoreDisplay: string
  isPassed: boolean
  isPending?: boolean
  correctQ: number
  totalQ: number
  durationSeconds?: number
  submittedAt: string
  formatDuration: (seconds?: number) => string
  formatDateTime: (dateStr?: string) => string
  listeningScore?: number
  readingScore?: number
  speakingScore?: number
  writingScore?: number
  teacherFeedback?: string
  isScoreManuallyEdited?: boolean
}

export function AttemptSummaryCard({
  scoreDisplay,
  isPassed,
  isPending = false,
  correctQ,
  totalQ,
  durationSeconds,
  submittedAt,
  formatDuration,
  formatDateTime,
  listeningScore,
  readingScore,
  speakingScore,
  writingScore,
  teacherFeedback,
  isScoreManuallyEdited,
}: AttemptSummaryCardProps) {
  const { isVietnamese: isVi } = useLanguage()
  const accuracy = totalQ > 0 ? Math.round((correctQ / totalQ) * 100) : 0
  const listeningVal = listeningScore ?? 0
  const readingVal = readingScore ?? 0
  const listeningPct = Math.min(100, Math.round((listeningVal / 495) * 100))
  const readingPct = Math.min(100, Math.round((readingVal / 495) * 100))
  const speakingPct = speakingScore !== undefined ? Math.min(100, Math.round((speakingScore / 200) * 100)) : 0
  const writingPct = writingScore !== undefined ? Math.min(100, Math.round((writingScore / 200) * 100)) : 0
  const hasSwScores = speakingScore !== undefined || writingScore !== undefined
  const swTotal = (speakingScore ?? 0) + (writingScore ?? 0)
  const scoreParts = scoreDisplay.includes('•')
    ? scoreDisplay.split('•').map((part) => part.trim()).filter(Boolean)
    : null

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="group relative overflow-hidden rounded-2xl border border-indigo-200/80 bg-gradient-to-br from-indigo-50/80 via-card to-card p-5 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md dark:border-indigo-800/50 dark:from-indigo-950/35">
          <div className="pointer-events-none absolute -right-5 -top-5 h-20 w-20 rounded-full bg-indigo-400/15 blur-2xl" />
          <div className="relative flex items-start justify-between gap-3">
            <div className="min-w-0 space-y-2">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-text-tertiary">
                {isVi ? 'Điểm số đạt được' : 'Score Achieved'}
              </p>
              {scoreParts && scoreParts.length >= 2 ? (
                <div className="space-y-0.5 tabular-nums">
                  <div className="text-xl font-black tracking-tight text-indigo-700 dark:text-indigo-300 leading-tight">
                    {scoreParts[0]}
                  </div>
                  <div className="text-sm font-black tracking-tight text-amber-700 dark:text-amber-300 leading-tight">
                    {scoreParts[1]}
                  </div>
                </div>
              ) : (
                <div className="text-2xl font-black tracking-tight text-indigo-700 tabular-nums dark:text-indigo-300">
                  {scoreDisplay}
                </div>
              )}
              <div>
                {isPending ? (
                  <span className="text-xs font-bold text-amber-700">{isVi ? 'Đang chờ chấm' : 'Awaiting grading'}</span>
                ) : isPassed ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200/90 bg-emerald-50 px-2.5 py-0.5 text-[10.5px] font-extrabold text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300">
                    <CheckCircle2 size={11} />
                    <span>{isVi ? 'Đạt chuẩn' : 'Passed'}</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-200/90 bg-amber-50 px-2.5 py-0.5 text-[10.5px] font-extrabold text-amber-700 dark:border-amber-800/60 dark:bg-amber-950/60 dark:text-amber-300">
                    <AlertCircle size={11} />
                    <span>{isVi ? 'Cần cải thiện' : 'Needs Improvement'}</span>
                  </span>
                )}
              </div>
            </div>
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#232DC4] to-[#4f46e5] text-white shadow-sm shadow-indigo-600/20 transition-transform duration-200 group-hover:scale-105">
              <Trophy size={20} />
            </div>
          </div>
        </div>

        <div className="group relative overflow-hidden rounded-2xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50/75 via-card to-card p-5 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md dark:border-emerald-800/50 dark:from-emerald-950/35">
          <div className="pointer-events-none absolute -right-5 -top-5 h-20 w-20 rounded-full bg-emerald-400/15 blur-2xl" />
          <div className="relative flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1 space-y-2">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-text-tertiary">
                {isVi ? 'Số câu chính xác' : 'Correct Answers'}
              </p>
              <div className="text-2xl font-black tracking-tight text-emerald-700 tabular-nums dark:text-emerald-300">
                {correctQ} / {totalQ}{' '}
                <span className="text-sm font-bold text-text-tertiary">
                  {isVi ? 'câu' : 'qs'}
                </span>
              </div>
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px] font-bold text-text-secondary">
                  <span>{isVi ? 'Độ chính xác' : 'Accuracy'}</span>
                  <span className="text-emerald-700 tabular-nums dark:text-emerald-300">
                    {accuracy}%
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-emerald-100 dark:bg-emerald-950/70">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all duration-500"
                    style={{ width: `${accuracy}%` }}
                  />
                </div>
              </div>
            </div>
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm shadow-emerald-600/20 transition-transform duration-200 group-hover:scale-105">
              <CheckCircle2 size={20} />
            </div>
          </div>
        </div>

        <div className="group relative overflow-hidden rounded-2xl border border-sky-200/80 bg-gradient-to-br from-sky-50/75 via-card to-card p-5 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-sky-300 hover:shadow-md dark:border-sky-800/50 dark:from-sky-950/35">
          <div className="pointer-events-none absolute -right-5 -top-5 h-20 w-20 rounded-full bg-sky-400/15 blur-2xl" />
          <div className="relative flex items-start justify-between gap-3">
            <div className="min-w-0 space-y-2">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-text-tertiary">
                {isVi ? 'Thời gian làm bài' : 'Duration'}
              </p>
              <div className="text-2xl font-black tracking-tight text-sky-700 tabular-nums dark:text-sky-300">
                {formatDuration(durationSeconds)}
              </div>
              <p className="text-[11.5px] font-medium text-text-secondary">
                {isVi ? 'Thời lượng hoàn thành bài thi' : 'Total time spent on exam'}
              </p>
            </div>
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-sm shadow-sky-500/20 transition-transform duration-200 group-hover:scale-105">
              <Clock size={20} />
            </div>
          </div>
        </div>

        <div className="group relative overflow-hidden rounded-2xl border border-violet-200/80 bg-gradient-to-br from-violet-50/75 via-card to-card p-5 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-violet-300 hover:shadow-md dark:border-violet-800/50 dark:from-violet-950/35">
          <div className="pointer-events-none absolute -right-5 -top-5 h-20 w-20 rounded-full bg-violet-400/15 blur-2xl" />
          <div className="relative flex items-start justify-between gap-3">
            <div className="min-w-0 space-y-2">
              <p className="text-[11px] font-extrabold uppercase tracking-wider text-text-tertiary">
                {isVi ? 'Thời điểm nộp bài' : 'Submitted At'}
              </p>
              <div className="text-lg font-black tracking-tight text-violet-700 tabular-nums dark:text-violet-300 sm:text-xl">
                {formatDateTime(submittedAt)}
              </div>
              <p className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-text-secondary">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                <span>{isVi ? 'Đã đồng bộ lên hệ thống' : 'Synced to your profile'}</span>
              </p>
            </div>
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-500 to-purple-600 text-white shadow-sm shadow-violet-500/20 transition-transform duration-200 group-hover:scale-105">
              <Calendar size={20} />
            </div>
          </div>
        </div>
      </div>

      {(listeningScore !== undefined || readingScore !== undefined) && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-indigo-200/80 bg-gradient-to-br from-indigo-50/65 via-card to-card p-5 shadow-2xs transition hover:border-indigo-300 dark:border-indigo-800/50 dark:from-indigo-950/30">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-indigo-200/70 bg-indigo-50 text-indigo-600 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-400">
                  <Headphones size={18} />
                </div>
                <div>
                  <p className="text-sm font-extrabold text-text-primary">
                    {isVi ? 'Điểm phần Nghe (Listening)' : 'Listening Score'}
                  </p>
                  <p className="text-[11px] font-medium text-text-tertiary">
                    {isVi ? 'Thang điểm chuẩn TOEIC 495' : 'Standard TOEIC 495 scale'}
                  </p>
                </div>
              </div>
              <span className="rounded-full border border-indigo-200/90 bg-indigo-50 px-2.5 py-0.5 text-[10.5px] font-extrabold text-indigo-700 dark:border-indigo-800/60 dark:bg-indigo-950/70 dark:text-indigo-300">
                ETS Scaled
              </span>
            </div>

            <div className="mt-4 flex items-baseline justify-between gap-2">
              <div className="flex items-baseline gap-1.5 tabular-nums">
                <span className="text-3xl font-black tracking-tight text-indigo-700 dark:text-indigo-300">
                  {listeningVal}
                </span>
                <span className="text-xs font-bold text-text-tertiary">
                  / 495 {isVi ? 'điểm' : 'pts'}
                </span>
              </div>
              <span className="rounded-lg bg-indigo-50 px-2 py-0.5 text-xs font-extrabold text-indigo-700 tabular-nums dark:bg-indigo-950/70 dark:text-indigo-300">
                {listeningPct}%
              </span>
            </div>

            <div className="relative mt-3 h-2.5 w-full overflow-hidden rounded-full bg-indigo-100/90 dark:bg-indigo-950/70">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#232DC4] to-[#6366f1] transition-all duration-500"
                style={{ width: `${Math.max(listeningVal > 0 ? 3 : 0, listeningPct)}%` }}
              />
            </div>
          </div>

          <div className="rounded-2xl border border-sky-200/80 bg-gradient-to-br from-sky-50/65 via-card to-card p-5 shadow-2xs transition hover:border-sky-300 dark:border-sky-800/50 dark:from-sky-950/30">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-sky-200/70 bg-sky-50 text-sky-600 dark:border-sky-800/60 dark:bg-sky-950/60 dark:text-sky-400">
                  <BookOpen size={18} />
                </div>
                <div>
                  <p className="text-sm font-extrabold text-text-primary">
                    {isVi ? 'Điểm phần Đọc (Reading)' : 'Reading Score'}
                  </p>
                  <p className="text-[11px] font-medium text-text-tertiary">
                    {isVi ? 'Thang điểm chuẩn TOEIC 495' : 'Standard TOEIC 495 scale'}
                  </p>
                </div>
              </div>
              <span className="rounded-full border border-sky-200/90 bg-sky-50 px-2.5 py-0.5 text-[10.5px] font-extrabold text-sky-700 dark:border-sky-800/60 dark:bg-sky-950/70 dark:text-sky-300">
                ETS Scaled
              </span>
            </div>

            <div className="mt-4 flex items-baseline justify-between gap-2">
              <div className="flex items-baseline gap-1.5 tabular-nums">
                <span className="text-3xl font-black tracking-tight text-sky-700 dark:text-sky-300">
                  {readingVal}
                </span>
                <span className="text-xs font-bold text-text-tertiary">
                  / 495 {isVi ? 'điểm' : 'pts'}
                </span>
              </div>
              <span className="rounded-lg bg-sky-50 px-2 py-0.5 text-xs font-extrabold text-sky-700 tabular-nums dark:bg-sky-950/70 dark:text-sky-300">
                {readingPct}%
              </span>
            </div>

            <div className="relative mt-3 h-2.5 w-full overflow-hidden rounded-full bg-sky-100/90 dark:bg-sky-950/70">
              <div
                className="h-full rounded-full bg-gradient-to-r from-sky-500 to-blue-600 transition-all duration-500"
                style={{ width: `${Math.max(readingVal > 0 ? 3 : 0, readingPct)}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {hasSwScores && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-200/80 bg-amber-50/45 px-4 py-2.5 dark:border-amber-800/50 dark:bg-amber-950/25">
            <span className="text-xs font-extrabold uppercase tracking-wider text-amber-800 dark:text-amber-300">
              {isVi
                ? 'TOEIC Speaking & Writing (Thang chuẩn ETS 0 - 400)'
                : 'TOEIC Speaking & Writing (ETS Scale 0 - 400)'}
            </span>
            <span className="text-sm font-black text-amber-700 dark:text-amber-300 tabular-nums">
              S&amp;W {swTotal} / 400 {isVi ? 'điểm' : 'pts'}
            </span>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {speakingScore !== undefined && (
            <div className="rounded-2xl border border-amber-200/80 bg-gradient-to-br from-amber-50/65 via-card to-card p-5 shadow-2xs transition hover:border-amber-300 dark:border-amber-800/50 dark:from-amber-950/30">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-200/70 bg-amber-50 text-amber-600 dark:border-amber-800/60 dark:bg-amber-950/60 dark:text-amber-400">
                    <Mic size={18} />
                  </div>
                  <div>
                    <p className="text-sm font-extrabold text-text-primary">
                      {isVi ? 'Điểm phần Nói (Speaking)' : 'Speaking Score'}
                    </p>
                    <p className="text-[11px] font-medium text-text-tertiary">
                      {isVi ? 'Thang điểm chuẩn TOEIC Speaking 200' : 'Standard TOEIC Speaking 200 scale'}
                    </p>
                  </div>
                </div>
                <span className="rounded-full border border-amber-200/90 bg-amber-50 px-2.5 py-0.5 text-[10.5px] font-extrabold text-amber-700 dark:border-amber-800/60 dark:bg-amber-950/70 dark:text-amber-300">
                  AI + ETS Scaled
                </span>
              </div>

              <div className="mt-4 flex items-baseline justify-between gap-2">
                <div className="flex items-baseline gap-1.5 tabular-nums">
                  <span className="text-3xl font-black tracking-tight text-amber-700 dark:text-amber-300">
                    {speakingScore}
                  </span>
                  <span className="text-xs font-bold text-text-tertiary">
                    / 200 {isVi ? 'điểm' : 'pts'}
                  </span>
                </div>
                <span className="rounded-lg bg-amber-50 px-2 py-0.5 text-xs font-extrabold text-amber-700 tabular-nums dark:bg-amber-950/70 dark:text-amber-300">
                  {speakingPct}%
                </span>
              </div>

              <div className="relative mt-3 h-2.5 w-full overflow-hidden rounded-full bg-amber-100/90 dark:bg-amber-950/70">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-500 to-orange-500 transition-all duration-500"
                  style={{ width: `${Math.max(speakingScore > 0 ? 3 : 0, speakingPct)}%` }}
                />
              </div>
            </div>
          )}

          {writingScore !== undefined && (
            <div className="rounded-2xl border border-purple-200/80 bg-gradient-to-br from-purple-50/65 via-card to-card p-5 shadow-2xs transition hover:border-purple-300 dark:border-purple-800/50 dark:from-purple-950/30">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-purple-200/70 bg-purple-50 text-purple-600 dark:border-purple-800/60 dark:bg-purple-950/60 dark:text-purple-400">
                    <PenTool size={18} />
                  </div>
                  <div>
                    <p className="text-sm font-extrabold text-text-primary">
                      {isVi ? 'Điểm phần Viết (Writing)' : 'Writing Score'}
                    </p>
                    <p className="text-[11px] font-medium text-text-tertiary">
                      {isVi ? 'Thang điểm chuẩn TOEIC Writing 200' : 'Standard TOEIC Writing 200 scale'}
                    </p>
                  </div>
                </div>
                <span className="rounded-full border border-purple-200/90 bg-purple-50 px-2.5 py-0.5 text-[10.5px] font-extrabold text-purple-700 dark:border-purple-800/60 dark:bg-purple-950/70 dark:text-purple-300">
                  AI + ETS Scaled
                </span>
              </div>

              <div className="mt-4 flex items-baseline justify-between gap-2">
                <div className="flex items-baseline gap-1.5 tabular-nums">
                  <span className="text-3xl font-black tracking-tight text-purple-700 dark:text-purple-300">
                    {writingScore}
                  </span>
                  <span className="text-xs font-bold text-text-tertiary">
                    / 200 {isVi ? 'điểm' : 'pts'}
                  </span>
                </div>
                <span className="rounded-lg bg-purple-50 px-2 py-0.5 text-xs font-extrabold text-purple-700 tabular-nums dark:bg-purple-950/70 dark:text-purple-300">
                  {writingPct}%
                </span>
              </div>

              <div className="relative mt-3 h-2.5 w-full overflow-hidden rounded-full bg-purple-100/90 dark:bg-purple-950/70">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-purple-500 to-fuchsia-600 transition-all duration-500"
                  style={{ width: `${Math.max(writingScore > 0 ? 3 : 0, writingPct)}%` }}
                />
              </div>
            </div>
          )}
          </div>
        </div>
      )}

      {teacherFeedback && (
        <div className="relative overflow-hidden rounded-2xl border border-indigo-200/80 bg-gradient-to-r from-indigo-50/70 via-card to-card p-5 pl-6 shadow-2xs dark:border-indigo-800/50 dark:from-indigo-950/35">
          <div className="absolute bottom-0 left-0 top-0 w-1 bg-gradient-to-b from-[#232DC4] to-[#6366f1]" />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 text-sm font-extrabold text-indigo-700 dark:text-indigo-300">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-100 text-indigo-600 dark:bg-indigo-950/80 dark:text-indigo-400">
                <MessageSquareQuote size={16} />
              </span>
              <span>
                {isVi
                  ? 'Nhận xét và đánh giá từ giáo viên / người chấm'
                  : 'Teacher / Grader Feedback'}
              </span>
            </div>
            {isScoreManuallyEdited && (
              <span className="rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-[10.5px] font-extrabold text-indigo-700 dark:border-indigo-800/60 dark:bg-indigo-950/70 dark:text-indigo-300">
                {isVi ? 'Điểm đã được hiệu chỉnh' : 'Score Adjusted'}
              </span>
            )}
          </div>
          <p className="mt-3 whitespace-pre-line pl-10.5 text-xs leading-relaxed text-text-secondary sm:text-sm">
            {teacherFeedback}
          </p>
        </div>
      )}
    </div>
  )
}
