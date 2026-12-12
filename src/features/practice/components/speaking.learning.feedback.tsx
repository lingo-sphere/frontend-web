// Khối hiển thị danh sách lỗi phát âm, ngữ pháp, từ vựng có tìm kiếm, phân trang và chi tiết âm vị Azure Speech.
'use client'

import { useMemo, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import {
  AlertCircle,
  BookOpen,
  Search,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react'
import { Pagination } from '@/components/pagination'
import { SpeakingGrammarActions } from '@/features/practice/components/speaking.grammar.actions'
import type {
  AIEvaluationResult,
  SpeakingLearningIssue,
} from '@/features/practice/types/speaking'

interface SpeakingLearningFeedbackProps {
  issues: SpeakingLearningIssue[]
  assessments?: AIEvaluationResult['azure_assessments']
  onPlay?: (issue: SpeakingLearningIssue) => void
  onPractice?: (issue: SpeakingLearningIssue) => void
  renderSaveAction?: (issue: SpeakingLearningIssue) => ReactNode
  attemptId?: string
  className?: string
  readOnly?: boolean
  pageSize?: number
}

function getAccuracyTone(accuracy: number) {
  if (accuracy < 50) {
    return {
      badge:
        'bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/60',
      bar: 'bg-rose-500',
    }
  }
  if (accuracy < 75) {
    return {
      badge:
        'bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60',
      bar: 'bg-amber-500',
    }
  }
  return {
    badge:
      'bg-emerald-50 text-emerald-700 border-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60',
    bar: 'bg-emerald-500',
  }
}

export function SpeakingLearningFeedback({
  issues,
  assessments,
  onPlay,
  renderSaveAction,
  attemptId,
  className,
  readOnly = false,
  pageSize = 8,
}: SpeakingLearningFeedbackProps) {
  const { i18n } = useTranslation()
  const vi = i18n.language.startsWith('vi')
  const sectionRef = useRef<HTMLElement | null>(null)
  const [kind, setKind] = useState('ALL')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)

  const labels: Record<string, string> = {
    ALL: vi ? 'Tất cả' : 'All',
    PRONUNCIATION: vi ? 'Phát âm' : 'Pronunciation',
    GRAMMAR: vi ? 'Ngữ pháp' : 'Grammar',
    VOCABULARY: vi ? 'Từ vựng' : 'Vocabulary',
  }

  const categoryBadges: Record<string, string> = {
    PRONUNCIATION:
      'bg-sky-50 text-sky-700 border-sky-200/80 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800/60',
    GRAMMAR:
      'bg-purple-50 text-purple-700 border-purple-200/80 dark:bg-purple-950/50 dark:text-purple-300 dark:border-purple-800/60',
    VOCABULARY:
      'bg-indigo-50 text-indigo-700 border-indigo-200/80 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800/60',
  }

  const countsByKind = useMemo(() => {
    const counts: Record<string, number> = {
      ALL: issues.length,
      PRONUNCIATION: 0,
      GRAMMAR: 0,
      VOCABULARY: 0,
    }
    for (const issue of issues) {
      if (issue.kind in counts) {
        counts[issue.kind] += 1
      }
    }
    return counts
  }, [issues])

  const filteredIssues = useMemo(() => {
    const keyword = search.trim().toLowerCase()
    return issues.filter((issue) => {
      if (kind !== 'ALL' && issue.kind !== kind) return false
      if (!keyword) return true
      return (
        issue.original.toLowerCase().includes(keyword) ||
        (issue.corrected?.toLowerCase().includes(keyword) ?? false) ||
        (issue.explanation?.toLowerCase().includes(keyword) ?? false) ||
        (issue.practice?.toLowerCase().includes(keyword) ?? false)
      )
    })
  }, [issues, kind, search])

  const effectivePageSize = Math.max(1, pageSize)
  const totalPages = Math.max(
    1,
    Math.ceil(filteredIssues.length / effectivePageSize)
  )
  const safePage = Math.min(Math.max(1, page), totalPages)
  const paginatedIssues = useMemo(() => {
    const start = (safePage - 1) * effectivePageSize
    return filteredIssues.slice(start, start + effectivePageSize)
  }, [filteredIssues, safePage, effectivePageSize])

  const handleKindChange = (nextKind: string) => {
    setKind(nextKind)
    setPage(1)
  }

  const handleSearchChange = (value: string) => {
    setSearch(value)
    setPage(1)
  }

  const handlePageChange = (nextPage: number) => {
    setPage(nextPage)
    sectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const hasWeakPronunciation = assessments?.some((a) =>
    a.assessment.words.some((w) => w.accuracy != null && w.accuracy < 40)
  )

  return (
    <section
      ref={sectionRef}
      className={
        className ||
        'rounded-3xl border border-border bg-surface p-5 sm:p-6 shadow-xs space-y-5'
      }
      aria-labelledby="speaking-learning-feedback"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20">
            <Sparkles size={19} />
          </span>
          <div className="space-y-0.5">
            <h2
              id="speaking-learning-feedback"
              className="text-base font-bold text-text-primary sm:text-lg"
            >
              {readOnly
                ? vi
                  ? 'Phân tích phát âm & ngôn ngữ'
                  : 'Pronunciation & language feedback'
                : vi
                  ? 'Sửa lỗi & ôn tập cá nhân hóa'
                  : 'Corrections & Personalized Review'}
            </h2>
            <p className="text-xs text-text-secondary">
              {assessments?.length
                ? vi
                  ? 'Phát âm được đo trực tiếp từ audio bằng Azure. Lỗi ngôn ngữ do AI phân tích từ lời nhận dạng.'
                  : 'Pronunciation measured via Azure Speech. AI analyzes syntax and lexical phrasing.'
                : vi
                  ? 'AI phân tích bản ghi âm và nội dung lời nói của bạn theo từng lượt.'
                  : 'AI analyzes your recordings and spoken responses by turn.'}
            </p>
          </div>
        </div>

        {issues.length > 0 && (
          <div className="relative w-full lg:w-72 shrink-0">
            <Search
              size={15}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-text-tertiary"
            />
            <input
              type="text"
              value={search}
              onChange={(event) => handleSearchChange(event.target.value)}
              placeholder={
                vi ? 'Tìm từ, cụm từ hoặc giải thích...' : 'Search words or notes...'
              }
              aria-label={vi ? 'Tìm kiếm lỗi nói' : 'Search speaking issues'}
              className="h-10 w-full rounded-xl border border-border bg-surface-secondary/70 pl-9 pr-9 text-xs sm:text-sm text-text-primary placeholder:text-text-tertiary focus:border-indigo-500 focus:bg-surface focus:outline-none focus:ring-2 focus:ring-indigo-500/15 transition"
            />
            {search && (
              <button
                type="button"
                onClick={() => handleSearchChange('')}
                aria-label={vi ? 'Xóa tìm kiếm' : 'Clear search'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-text-tertiary hover:bg-surface-hover hover:text-text-primary transition cursor-pointer"
              >
                <X size={14} />
              </button>
            )}
          </div>
        )}
      </div>

      {hasWeakPronunciation && (
        <div
          role="note"
          className="flex items-start gap-2.5 rounded-2xl border border-amber-500/35 bg-amber-500/10 p-3.5 text-xs text-text-primary"
        >
          <AlertCircle
            size={16}
            className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-400"
          />
          <p className="leading-relaxed">
            {vi
              ? 'Một số từ có tín hiệu phát âm rất yếu nên bản nhận dạng có thể chưa đúng. Hệ thống không dùng các cụm chứa từ này để tự kết luận lỗi ngữ pháp/từ vựng. Hãy nghe lại để kiểm chứng.'
              : 'Some words have very weak pronunciation evidence and may be misrecognized. Replay your recording to verify.'}
          </p>
        </div>
      )}

      <div
        className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 pb-4"
        aria-label={vi ? 'Lọc loại lỗi' : 'Filter error types'}
      >
        <div className="flex flex-wrap gap-2">
          {Object.entries(labels).map(([value, label]) => {
            const count = countsByKind[value] ?? 0
            const active = kind === value
            return (
              <button
                type="button"
                key={value}
                aria-pressed={active}
                onClick={() => handleKindChange(value)}
                className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all cursor-pointer ${
                  active
                    ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/25'
                    : 'bg-surface-secondary text-text-secondary hover:bg-surface-hover hover:text-text-primary'
                }`}
              >
                <span>{label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                    active
                      ? 'bg-white/20 text-white'
                      : 'bg-surface text-text-secondary border border-border/60'
                  }`}
                >
                  {count}
                </span>
              </button>
            )
          })}
        </div>

        {filteredIssues.length > 0 && (
          <span className="text-xs font-medium text-text-tertiary tabular-nums">
            {vi
              ? `Hiển thị ${paginatedIssues.length} / ${filteredIssues.length} lỗi`
              : `Showing ${paginatedIssues.length} of ${filteredIssues.length} issues`}
          </span>
        )}
      </div>

      {!issues.length ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-surface-secondary/30 py-12 px-6 text-center">
          <BookOpen size={28} className="mb-2 text-text-tertiary" />
          <p className="text-sm font-medium text-text-secondary">
            {vi
              ? 'Chưa ghi nhận lỗi cụ thể có đủ minh chứng. Xem thêm các tiêu chí đánh giá.'
              : 'No specific errors recorded. Review the subskill rubric.'}
          </p>
        </div>
      ) : !filteredIssues.length ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-surface-secondary/30 py-12 px-6 text-center space-y-2">
          <Search size={26} className="text-text-tertiary" />
          <p className="text-sm font-semibold text-text-primary">
            {vi ? 'Không tìm thấy lỗi phù hợp' : 'No matching issues found'}
          </p>
          <p className="text-xs text-text-secondary">
            {vi
              ? 'Thử đổi bộ lọc loại lỗi hoặc xóa từ khóa tìm kiếm.'
              : 'Try switching the error category or clearing your search query.'}
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            {paginatedIssues.map((issue, index) => {
              const badgeClass =
                categoryBadges[issue.kind] ||
                'bg-surface-secondary text-text-secondary border-border'
              const accuracyTone =
                issue.accuracy != null ? getAccuracyTone(issue.accuracy) : null

              return (
                <article
                  key={`${issue.exercise_id || ''}:${issue.turn_number}:${issue.kind}:${safePage}:${index}`}
                  className="group flex flex-col justify-between rounded-2xl border border-border bg-surface p-4 sm:p-5 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:border-indigo-500/35 hover:shadow-md"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-text-secondary">
                        <span
                          className={`inline-flex items-center rounded-lg border px-2.5 py-0.5 font-bold ${badgeClass}`}
                        >
                          {labels[issue.kind]}
                        </span>
                        <span className="rounded-lg bg-surface-secondary px-2 py-0.5 font-medium text-text-secondary">
                          {issue.turn_number
                            ? `${vi ? 'Lượt' : 'Turn'} ${issue.turn_number}`
                            : vi
                              ? 'Bản thu'
                              : 'Recording'}
                        </span>
                        <span className="text-text-tertiary">
                          {issue.source === 'AZURE_SPEECH'
                            ? 'Azure Speech'
                            : 'AI Analysis'}
                        </span>
                        {issue.occurrences && issue.occurrences > 1 ? (
                          <span className="rounded-lg bg-amber-500/10 px-2 py-0.5 font-semibold text-amber-700 dark:text-amber-300">
                            {vi
                              ? `Lặp ${issue.occurrences} lần`
                              : `${issue.occurrences}x`}
                          </span>
                        ) : null}
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        {issue.accuracy != null && accuracyTone && (
                          <span
                            className={`inline-flex items-center rounded-lg border px-2 py-0.5 text-[11px] font-bold tabular-nums ${accuracyTone.badge}`}
                          >
                            {issue.accuracy}/100
                          </span>
                        )}
                        {issue.kind === 'PRONUNCIATION' &&
                          renderSaveAction?.(issue)}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2 break-words text-sm">
                        <span
                          className={`inline-flex items-center rounded-xl px-3 py-1 font-bold text-sm ${
                            issue.kind === 'PRONUNCIATION'
                              ? 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/20'
                              : 'bg-rose-500/10 text-rose-600 dark:text-rose-400 line-through decoration-rose-400/80'
                          }`}
                        >
                          “{issue.original}”
                        </span>
                        {issue.kind !== 'PRONUNCIATION' && issue.corrected && (
                          <>
                            <span className="text-text-tertiary font-bold">→</span>
                            <span className="inline-flex items-center rounded-xl bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 font-semibold text-emerald-700 dark:text-emerald-300 text-sm">
                              “{issue.corrected}”
                            </span>
                          </>
                        )}
                      </div>

                      {issue.accuracy != null && accuracyTone && (
                        <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-secondary">
                          <div
                            className={`h-full rounded-full transition-all ${accuracyTone.bar}`}
                            style={{
                              width: `${Math.min(100, Math.max(6, issue.accuracy))}%`,
                            }}
                          />
                        </div>
                      )}
                    </div>

                    {issue.explanation && (
                      <p className="text-xs sm:text-[13px] text-text-secondary leading-relaxed">
                        {issue.explanation}
                      </p>
                    )}

                    {issue.kind === 'GRAMMAR' && !readOnly && (
                      <div>
                        <SpeakingGrammarActions
                          attemptId={attemptId || issue.attempt_id}
                          issue={issue}
                        />
                      </div>
                    )}
                  </div>

                  <div className="mt-3.5 space-y-2.5">
                    {issue.practice && (
                      <div className="rounded-xl border border-indigo-500/15 bg-indigo-500/[0.06] dark:bg-indigo-950/35 px-3.5 py-2.5 text-xs text-text-primary leading-relaxed">
                        <span className="font-bold text-indigo-600 dark:text-indigo-400">
                          {vi ? 'Luyện tập đúng lỗi: ' : 'Focused practice: '}
                        </span>
                        {issue.practice}
                      </div>
                    )}

                    {onPlay && issue.offset_seconds != null && (
                      <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border/60">
                        <button
                          type="button"
                          onClick={() => onPlay(issue)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-surface-secondary/70 hover:bg-surface-hover px-3 py-1.5 text-xs font-semibold text-text-primary transition cursor-pointer"
                        >
                          <Volume2 size={13} className="text-indigo-600 dark:text-indigo-400" />
                          {vi
                            ? `Nghe tại ${issue.offset_seconds.toFixed(1)}s`
                            : `Replay at ${issue.offset_seconds.toFixed(1)}s`}
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              )
            })}
          </div>

          <Pagination
            currentPage={safePage}
            totalPages={totalPages}
            itemsPerPage={effectivePageSize}
            totalItems={filteredIssues.length}
            itemLabel={vi ? 'lỗi' : 'issues'}
            onPageChange={handlePageChange}
          />
        </>
      )}

      {!!assessments?.length && (
        <details className="rounded-2xl border border-border bg-surface-secondary/35 p-4 text-xs text-text-secondary">
          <summary className="cursor-pointer text-xs font-bold text-text-primary hover:text-indigo-600 dark:hover:text-indigo-400 transition">
            {vi
              ? 'Xem chi tiết đo lường phát âm từng âm tiết (Azure Phonemes)'
              : 'View detailed Azure phoneme analysis'}
          </summary>
          <p className="mt-2 text-text-secondary">
            {vi
              ? 'Điểm âm thấp chỉ ra phần cần cải thiện phát âm.'
              : 'Low phoneme scores indicate pronunciation targets.'}
          </p>
          {assessments.map(({ turn_number, assessment: a }) => (
            <div
              key={turn_number}
              className="mt-3 border-t border-border/60 pt-2.5"
            >
              <p className="font-semibold text-text-primary">
                {turn_number
                  ? `${vi ? 'Lượt' : 'Turn'} ${turn_number}`
                  : vi
                    ? 'Bản thu'
                    : 'Recording'}{' '}
                · Accuracy {a.accuracy}/100 · Fluency {a.fluency}/100
              </p>
              <div className="mt-2 max-h-60 space-y-1.5 overflow-y-auto">
                {a.words.map((w, n) => (
                  <p key={n} className="break-words text-text-secondary">
                    <strong className="text-text-primary">{w.word}</strong>:{' '}
                    {w.accuracy ?? '—'}/100
                    <span className="ml-2 text-[11px] text-text-tertiary">
                      (
                      {w.phonemes
                        .map((p) => `${p.phoneme}: ${p.accuracy ?? '—'}`)
                        .join(' · ')}
                      )
                    </span>
                  </p>
                ))}
              </div>
            </div>
          ))}
        </details>
      )}
    </section>
  )
}
