// Component hiển thị danh sách thẻ lịch sử bài thi và kiểm tra đồng bộ hệ thống thiết kế LingoSphere.
'use client'

import {
  AlertCircle,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Eye,
  FileQuestion,
  GraduationCap,
  Hourglass,
  ListChecks,
  RotateCcw,
  Sparkles,
  Trophy,
  XCircle,
} from 'lucide-react'
import { Button } from '@/components/button'
import { TeacherReviewBadge } from '@/features/progress/components/teacher.review.badge'
import { useLanguage } from '@/hooks/use.language'
import { UnifiedTestAttempt, ExamHistoryTab } from '@/features/toeic/hooks/use.exam.history'

interface ExamHistoryTableProps {
  filteredList: UnifiedTestAttempt[]
  activeTab: ExamHistoryTab
  onNavigateDetail: (item: UnifiedTestAttempt) => void
  onRetake: (item: UnifiedTestAttempt) => void
  onNavigatePlacement: () => void
  formatDate: (dateStr?: string) => string
  formatDuration: (seconds?: number) => string
}

interface AttemptVisualTheme {
  strip: string
  iconWrap: string
  badge: string
  labelVi: string
  labelEn: string
}

function getAttemptTheme(item: UnifiedTestAttempt): AttemptVisualTheme {
  const isToeic = item.sourceType === 'TOEIC'
  const isPlacement = item.testType === 'PLACEMENT'
  const isFinal = item.testType === 'final-test'

  if (isPlacement) {
    return {
      strip: 'bg-sky-500',
      iconWrap:
        'border-sky-200/80 bg-gradient-to-br from-sky-50 to-blue-100/80 text-sky-600 dark:border-sky-800/60 dark:from-sky-950/70 dark:to-blue-950/60 dark:text-sky-400',
      badge:
        'border-sky-200/90 bg-sky-50 text-sky-700 dark:border-sky-800/60 dark:bg-sky-950/60 dark:text-sky-300',
      labelVi: 'Test đầu vào',
      labelEn: 'Placement Test',
    }
  }
  if (!isToeic && isFinal) {
    return {
      strip: 'bg-purple-500',
      iconWrap:
        'border-purple-200/80 bg-gradient-to-br from-purple-50 to-fuchsia-100/80 text-purple-600 dark:border-purple-800/60 dark:from-purple-950/70 dark:to-fuchsia-950/60 dark:text-purple-400',
      badge:
        'border-purple-200/90 bg-purple-50 text-purple-700 dark:border-purple-800/60 dark:bg-purple-950/60 dark:text-purple-300',
      labelVi: 'Tốt nghiệp Exit Test',
      labelEn: 'Final Exit Test',
    }
  }
  if (!isToeic) {
    return {
      strip: 'bg-indigo-500',
      iconWrap:
        'border-indigo-200/80 bg-gradient-to-br from-indigo-50 to-blue-100/80 text-indigo-600 dark:border-indigo-800/60 dark:from-indigo-950/70 dark:to-blue-950/60 dark:text-indigo-400',
      badge:
        'border-indigo-200/90 bg-indigo-50 text-indigo-700 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-300',
      labelVi: 'Kiểm tra chương',
      labelEn: 'Chapter Test',
    }
  }
  return {
    strip: 'bg-blue-600',
    iconWrap:
      'border-blue-200/80 bg-gradient-to-br from-blue-50 to-indigo-100/80 text-blue-600 dark:border-blue-800/60 dark:from-blue-950/70 dark:to-indigo-950/60 dark:text-blue-400',
    badge:
      'border-blue-200/90 bg-blue-50 text-blue-700 dark:border-blue-800/60 dark:bg-blue-950/60 dark:text-blue-300',
    labelVi: 'Đề thi TOEIC',
    labelEn: 'TOEIC Exam',
  }
}

export function ExamHistoryTable({
  filteredList,
  activeTab,
  onNavigateDetail,
  onRetake,
  onNavigatePlacement,
  formatDate,
  formatDuration,
}: ExamHistoryTableProps) {
  const { isVietnamese: isVi } = useLanguage()

  if (filteredList.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 rounded-[24px] border border-dashed border-border bg-card/70 px-6 py-16 text-center shadow-2xs">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-indigo-200/80 bg-indigo-50 text-indigo-600 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-400">
          <FileQuestion size={26} />
        </div>
        <h3 className="text-base font-extrabold text-text-primary">
          {activeTab === 'PLACEMENT'
            ? (isVi ? 'Chưa có bài test đầu vào nào' : 'No placement tests yet')
            : activeTab === 'CHAPTER_TEST'
              ? (isVi ? 'Chưa có bài kiểm tra chương nào' : 'No chapter tests yet')
              : (isVi ? 'Chưa có bài kiểm tra nào' : 'No exam attempts yet')}
        </h3>
        <p className="max-w-sm text-xs leading-relaxed text-text-secondary">
          {activeTab === 'PLACEMENT'
            ? (isVi
                ? 'Bạn chưa hoàn thành bài test đánh giá năng lực đầu vào. Hãy làm bài test nhanh để hệ thống gợi ý lộ trình phù hợp nhất nhé!'
                : 'You have not completed a placement test yet. Take a quick test so we can recommend the best learning path for you!')
            : (isVi
                ? 'Bạn chưa hoàn thành bài kiểm tra nào trong mục này. Hãy làm bài test đầu vào hoặc bài kiểm tra trong khóa học để ghi nhận kết quả nhé!'
                : 'You have not completed any tests in this category yet. Take a placement test or course quiz to record your results!')}
        </p>
        <div className="pt-2">
          <Button
            onClick={onNavigatePlacement}
            className="rounded-xl bg-primary px-5 text-xs font-bold text-white shadow-xs hover:bg-primary-hover cursor-pointer"
          >
            {isVi ? 'Làm bài Test đầu vào ngay' : 'Take Placement Test Now'}
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-3.5">
      {filteredList.map((item) => {
        const isToeic = item.sourceType === 'TOEIC'
        const isFinal = item.testType === 'final-test'
        const isPending = item.scoreValue === null
        const theme = getAttemptTheme(item)
        const totalQuestions = item.totalQuestions || 0
        const accuracyPct =
          !isPending && totalQuestions > 0 && item.correctCount != null
            ? Math.min(100, Math.round((item.correctCount / totalQuestions) * 100))
            : null

        return (
          <div
            key={item.id}
            role="button"
            tabIndex={0}
            onClick={() => onNavigateDetail(item)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                onNavigateDetail(item)
              }
            }}
            className="group relative overflow-hidden rounded-2xl border border-slate-200/85 bg-white shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-300/90 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-primary/30 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700/80 cursor-pointer"
          >
            <div className={`absolute bottom-0 left-0 top-0 w-1 ${isPending ? 'bg-amber-400' : theme.strip}`} />

            <div className="flex flex-col justify-between gap-4 p-4 pl-5 sm:p-5 sm:pl-6 xl:flex-row xl:items-center">
              <div className="flex min-w-0 flex-1 items-start gap-3.5 sm:gap-4">
                <div
                  className={`mt-0.5 flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border shadow-2xs transition-transform duration-200 group-hover:scale-105 ${theme.iconWrap}`}
                >
                  {isToeic ? (
                    <Trophy size={20} />
                  ) : isFinal ? (
                    <GraduationCap size={21} />
                  ) : (
                    <BookOpen size={20} />
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <TeacherReviewBadge review={item.teacher_review} isVietnamese={isVi} />
                    <span
                      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10.5px] font-extrabold ${theme.badge}`}
                    >
                      {isVi ? theme.labelVi : theme.labelEn}
                    </span>

                    {isPending ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-amber-200/90 bg-amber-50 px-2.5 py-0.5 text-[10.5px] font-extrabold text-amber-700 dark:border-amber-800/60 dark:bg-amber-950/60 dark:text-amber-300">
                        <Hourglass size={11} />
                        <span>{isVi ? 'Đang chờ chấm' : 'Awaiting grading'}</span>
                      </span>
                    ) : item.isPassed ? (
                      <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200/90 bg-emerald-50 px-2.5 py-0.5 text-[10.5px] font-extrabold text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300">
                        <CheckCircle2 size={11} />
                        <span>{isVi ? 'Đạt chuẩn' : 'Passed'}</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full border border-rose-200/90 bg-rose-50 px-2.5 py-0.5 text-[10.5px] font-extrabold text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/60 dark:text-rose-300">
                        <AlertCircle size={11} />
                        <span>{isVi ? 'Cần cải thiện' : 'Needs focus'}</span>
                      </span>
                    )}

                    {item.status === 'EXPIRED' && (
                      <span className="inline-flex items-center rounded-full border border-amber-200/90 bg-amber-50 px-2 py-0.5 text-[10.5px] font-bold text-amber-700 dark:border-amber-800/60 dark:bg-amber-950/60 dark:text-amber-300">
                        {isVi ? 'Hết giờ' : 'Time Up'}
                      </span>
                    )}

                    {item.isBestAttempt && (
                      <span className="inline-flex items-center gap-1 rounded-full border border-amber-200/90 bg-amber-50 px-2 py-0.5 text-[10.5px] font-extrabold text-amber-700 dark:border-amber-800/60 dark:bg-amber-950/60 dark:text-amber-300">
                        <Sparkles size={10} />
                        <span>{isVi ? 'Điểm cao nhất' : 'Best Score'}</span>
                      </span>
                    )}
                  </div>

                  <div className="space-y-0.5">
                    <h3 className="truncate text-[15px] font-extrabold tracking-tight text-slate-900 transition-colors group-hover:text-primary dark:text-slate-100 sm:text-base">
                      {item.title}
                    </h3>
                    {item.subtitle && (
                      <p className="truncate text-xs font-medium text-slate-500 dark:text-slate-400">
                        {item.subtitle}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-slate-50/90 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:border-slate-700/80 dark:bg-slate-800/70 dark:text-slate-300">
                      <Calendar size={12} className="text-slate-400" />
                      <span>{formatDate(item.submittedAt)}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-slate-50/90 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:border-slate-700/80 dark:bg-slate-800/70 dark:text-slate-300">
                      <Clock size={12} className="text-slate-400" />
                      <span>{formatDuration(item.durationSeconds)}</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-slate-50/90 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:border-slate-700/80 dark:bg-slate-800/70 dark:text-slate-300">
                      <ListChecks size={12} className="text-slate-400" />
                      <span>
                        {totalQuestions} {isVi ? 'câu' : 'qs'}
                      </span>
                    </span>

                    {isToeic &&
                      (item.listeningScore !== undefined ||
                        item.readingScore !== undefined ||
                        item.is4Skills) && (
                        <>
                          <span className="rounded-lg border border-indigo-200/70 bg-indigo-50/80 px-2 py-0.5 text-[10.5px] font-extrabold text-indigo-700 tabular-nums dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-300">
                            LC {item.listeningScore ?? 0}
                          </span>
                          <span className="rounded-lg border border-sky-200/70 bg-sky-50/80 px-2 py-0.5 text-[10.5px] font-extrabold text-sky-700 tabular-nums dark:border-sky-800/60 dark:bg-sky-950/60 dark:text-sky-300">
                            RC {item.readingScore ?? 0}
                          </span>
                          {item.is4Skills && (
                            <>
                              <span className="rounded-lg border border-amber-200/70 bg-amber-50/80 px-2 py-0.5 text-[10.5px] font-extrabold text-amber-700 tabular-nums dark:border-amber-800/60 dark:bg-amber-950/60 dark:text-amber-300">
                                SP {item.speakingScore ?? 0}
                              </span>
                              <span className="rounded-lg border border-purple-200/70 bg-purple-50/80 px-2 py-0.5 text-[10.5px] font-extrabold text-purple-700 tabular-nums dark:border-purple-800/60 dark:bg-purple-950/60 dark:text-purple-300">
                                WR {item.writingScore ?? 0}
                              </span>
                            </>
                          )}
                        </>
                      )}
                  </div>
                </div>
              </div>

              <div className="flex flex-col justify-between gap-3 border-t border-slate-100 pt-3.5 sm:flex-row sm:items-center xl:shrink-0 xl:justify-end xl:gap-4 xl:border-t-0 xl:pt-0 dark:border-slate-800/80">
                <div className="flex items-stretch gap-2.5">
                  <div
                    className={`flex min-w-[134px] flex-col justify-center rounded-xl border px-3.5 py-2 ${
                      isPending
                        ? 'border-amber-200/80 bg-amber-50/60 dark:border-amber-800/50 dark:bg-amber-950/30'
                        : item.isPassed
                          ? 'border-emerald-200/80 bg-emerald-50/50 dark:border-emerald-800/50 dark:bg-emerald-950/25'
                          : 'border-indigo-200/70 bg-indigo-50/50 dark:border-indigo-800/50 dark:bg-indigo-950/25'
                    }`}
                  >
                    <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                      {isVi ? 'Điểm số' : 'Score'}
                    </span>
                    {item.is4Skills ? (
                      <div className="mt-0.5 space-y-0.5 tabular-nums">
                        <div className="text-sm font-black leading-tight text-indigo-700 dark:text-indigo-300">
                          L&amp;R {item.scoreValue}/990
                        </div>
                        <div className="text-[11px] font-extrabold leading-tight text-amber-700 dark:text-amber-300">
                          S&amp;W {item.swTotalScore ?? 0}/400
                        </div>
                      </div>
                    ) : isPending ? (
                      <div className="mt-0.5 text-xs font-extrabold text-amber-700 dark:text-amber-300">
                        {isVi ? 'Đang chờ chấm' : 'Pending'}
                      </div>
                    ) : (
                      <div
                        className={`mt-0.5 text-lg font-black leading-tight tabular-nums ${
                          item.isPassed
                            ? 'text-emerald-700 dark:text-emerald-300'
                            : 'text-indigo-700 dark:text-indigo-300'
                        }`}
                      >
                        {item.scoreDisplay}
                      </div>
                    )}
                  </div>

                  <div className="flex min-w-[116px] flex-col justify-center rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2 dark:border-slate-800 dark:bg-slate-800/50">
                    <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                      {isVi ? 'Kết quả' : 'Result'}
                    </span>
                    <div className="mt-0.5 flex items-center gap-1.5 text-xs font-extrabold tabular-nums">
                      <span className="inline-flex items-center gap-0.5 text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 size={13} />
                        {item.correctCount ?? '—'}
                      </span>
                      <span className="text-slate-300 dark:text-slate-600">/</span>
                      <span className="inline-flex items-center gap-0.5 text-rose-500 dark:text-rose-400">
                        <XCircle size={13} />
                        {item.incorrectCount ?? '—'}
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-700/80">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          accuracyPct == null
                            ? 'bg-amber-300/70 dark:bg-amber-600/50'
                            : accuracyPct >= 70
                              ? 'bg-gradient-to-r from-emerald-500 to-teal-500'
                              : accuracyPct >= 40
                                ? 'bg-gradient-to-r from-amber-500 to-orange-500'
                                : 'bg-gradient-to-r from-rose-500 to-pink-500'
                        }`}
                        style={{
                          width: `${accuracyPct == null ? 0 : Math.max(accuracyPct > 0 ? 6 : 0, accuracyPct)}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation()
                      onNavigateDetail(item)
                    }}
                    className="flex-1 rounded-xl bg-gradient-to-r from-[#232DC4] to-[#4f46e5] px-3.5 text-xs font-bold text-white shadow-xs transition-all hover:brightness-110 sm:flex-none cursor-pointer gap-1.5"
                  >
                    <Eye size={14} />
                    <span>{isVi ? 'Xem chi tiết' : 'View Details'}</span>
                  </Button>

                  <Button
                    size="sm"
                    variant="outline"
                    onClick={(e) => {
                      e.stopPropagation()
                      onRetake(item)
                    }}
                    className="flex-1 rounded-xl border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/50 hover:text-indigo-700 sm:flex-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-indigo-700 dark:hover:bg-indigo-950/40 dark:hover:text-indigo-300 cursor-pointer gap-1.5"
                  >
                    <RotateCcw size={14} />
                    <span>
                      {isToeic
                        ? (isVi ? 'Làm lại' : 'Retake')
                        : (isVi ? 'Làm lại bài' : 'Retake Quiz')}
                    </span>
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
