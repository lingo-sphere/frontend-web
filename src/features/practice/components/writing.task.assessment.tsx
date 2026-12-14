// Thẻ hiển thị kết quả đánh giá mức độ đáp ứng yêu cầu đề bài cho kỹ năng Viết và Nói.
'use client'

import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  Quote,
  ShieldAlert,
  XCircle,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type {
  WritingTaskAssessment,
  WritingScorePolicy,
} from '@/features/practice/types/writing'

export function WritingTaskAssessmentView({
  assessment,
  policy,
  source,
  skill = 'WRITING',
  compact = false,
}: {
  assessment?: WritingTaskAssessment
  policy?: WritingScorePolicy
  source?: string
  skill?: 'WRITING' | 'SPEAKING'
  compact?: boolean
}) {
  const { i18n } = useTranslation()
  const vi = i18n.language.startsWith('vi')
  if (!assessment) return null

  const labels = {
    ON_TASK: vi ? 'Đáp ứng đầy đủ nhiệm vụ' : 'Task fulfilled',
    PARTIAL: vi ? 'Đáp ứng một phần nhiệm vụ' : 'Task partially fulfilled',
    OFF_TOPIC: vi
      ? skill === 'SPEAKING'
        ? 'Bài nói không thực hiện nhiệm vụ chính'
        : 'Bài viết hoàn toàn lệch đề'
      : 'Off-topic response',
    UNGRADABLE: vi ? 'Không có nội dung có thể chấm' : 'No assessable response',
    UNCERTAIN: vi
      ? 'Cần kiểm tra đánh giá đáp ứng đề'
      : 'Task assessment needs review',
  }

  const isOnTask = assessment.outcome === 'ON_TASK'
  const isPartial =
    assessment.outcome === 'PARTIAL' || assessment.outcome === 'UNCERTAIN'

  const outcomeStyles = isOnTask
    ? {
        card: 'border-emerald-200/80 bg-gradient-to-br from-emerald-50/55 via-card to-card dark:border-emerald-800/50 dark:from-emerald-950/25',
        strip: 'bg-emerald-500',
        orb: 'bg-emerald-400/15',
        iconBox:
          'border-emerald-200/80 bg-emerald-50 text-emerald-600 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-400',
        badge:
          'border-emerald-200/90 bg-emerald-50 text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300',
        Icon: CheckCircle2,
      }
    : isPartial
      ? {
          card: 'border-amber-200/80 bg-gradient-to-br from-amber-50/55 via-card to-card dark:border-amber-800/50 dark:from-amber-950/25',
          strip: 'bg-amber-500',
          orb: 'bg-amber-400/15',
          iconBox:
            'border-amber-200/80 bg-amber-50 text-amber-600 dark:border-amber-800/60 dark:bg-amber-950/60 dark:text-amber-400',
          badge:
            'border-amber-200/90 bg-amber-50 text-amber-700 dark:border-amber-800/60 dark:bg-amber-950/60 dark:text-amber-300',
          Icon: AlertTriangle,
        }
      : {
          card: 'border-rose-200/80 bg-gradient-to-br from-rose-50/55 via-card to-card dark:border-rose-800/50 dark:from-rose-950/25',
          strip: 'bg-rose-500',
          orb: 'bg-rose-400/15',
          iconBox:
            'border-rose-200/80 bg-rose-50 text-rose-600 dark:border-rose-800/60 dark:bg-rose-950/60 dark:text-rose-400',
          badge:
            'border-rose-200/90 bg-rose-50 text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/60 dark:text-rose-300',
          Icon: XCircle,
        }

  const OutcomeIcon = outcomeStyles.Icon

  const statuses = {
    MET: vi ? 'Đã đáp ứng' : 'Met',
    PARTIAL: vi ? 'Chưa đầy đủ' : 'Partial',
    MISSING: vi ? 'Chưa thực hiện' : 'Missing',
    UNKNOWN: vi ? 'Chưa xác định' : 'Unknown',
  }

  const statusTone = (status: keyof typeof statuses) => {
    if (status === 'MET') {
      return 'border-emerald-200/90 bg-emerald-50 text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300'
    }
    if (status === 'PARTIAL') {
      return 'border-amber-200/90 bg-amber-50 text-amber-700 dark:border-amber-800/60 dark:bg-amber-950/60 dark:text-amber-300'
    }
    if (status === 'MISSING') {
      return 'border-rose-200/90 bg-rose-50 text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/60 dark:text-rose-300'
    }
    return 'border-border bg-surface-subtle text-text-secondary'
  }

  const requirements = assessment.requirements ?? []
  const metCount = requirements.filter((r) => r.status === 'MET').length

  return (
    <section
      className={`relative overflow-hidden rounded-2xl border shadow-2xs text-sm ${outcomeStyles.card} ${
        compact ? 'space-y-3 p-4 pl-5' : 'space-y-4 p-5 pl-6'
      }`}
    >
      <div className={`absolute bottom-0 left-0 top-0 w-1 ${outcomeStyles.strip}`} />
      <div
        className={`pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full blur-2xl ${outcomeStyles.orb}`}
      />

      <div className="relative flex flex-wrap items-start justify-between gap-3 border-b border-border/70 pb-3.5">
        <div className="flex min-w-0 items-start gap-3">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${outcomeStyles.iconBox}`}
          >
            <OutcomeIcon size={19} />
          </div>
          <div className="min-w-0 space-y-0.5">
            {source && !compact && (
              <span className="block text-[10.5px] font-extrabold uppercase tracking-wider text-text-tertiary">
                {source}
              </span>
            )}
            <h2 className="text-sm font-black tracking-tight text-text-primary sm:text-[15px]">
              {labels[assessment.outcome]}
            </h2>
            <p className="text-[11.5px] font-medium text-text-tertiary">
              {vi
                ? 'Đánh giá mức độ bám sát yêu cầu và cấu trúc đề bài'
                : 'Assessment of prompt alignment and task requirements'}
            </p>
          </div>
        </div>

        <span
          className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1 text-[11px] font-extrabold ${outcomeStyles.badge}`}
        >
          <OutcomeIcon size={12} />
          <span>
            {assessment.outcome === 'ON_TASK'
              ? vi
                ? 'Đạt yêu cầu'
                : 'Fulfilled'
              : assessment.outcome === 'PARTIAL'
                ? vi
                  ? 'Thiếu chi tiết'
                  : 'Partial'
                : vi
                  ? 'Cần lưu ý'
                  : 'Attention'}
          </span>
        </span>
      </div>

      {assessment.reason && (
        <div className="relative rounded-xl border border-border/75 bg-card/85 p-3.5 text-[13.5px] leading-relaxed text-text-primary shadow-2xs">
          {assessment.reason}
        </div>
      )}

      {policy?.applied_cap === 0 && (
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-200/90 bg-rose-50/75 p-3.5 text-xs font-medium text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-200">
          <ShieldAlert size={16} className="mt-0.5 shrink-0 text-rose-600 dark:text-rose-400" />
          <span>
            {vi
              ? 'Điểm bài làm: 0/100. Điểm ngôn ngữ được giữ để hướng dẫn học và không bù cho việc không thực hiện nhiệm vụ.'
              : 'Assignment score: 0/100. Language diagnostics are retained for learning and do not compensate for an unfulfilled task.'}
          </span>
        </div>
      )}

      {typeof policy?.applied_cap === 'number' &&
        policy.applied_cap > 0 &&
        !['TURN_COVERAGE', 'REFERENCE_COVERAGE'].includes(policy.reason_code) && (
          <div className="space-y-1.5 rounded-xl border border-amber-200/90 bg-amber-50/70 p-3.5 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
            <p className="flex items-center gap-1.5 font-bold">
              <AlertTriangle size={14} className="shrink-0 text-amber-600 dark:text-amber-400" />
              <span>
                {vi
                  ? `Mức trần chính sách áp dụng: ≤ ${policy.applied_cap}/100 (điểm trước điều chỉnh: ${policy.pre_policy_score}/100 → chốt: ${policy.final_score}/100)`
                  : `Score ceiling applied: ≤ ${policy.applied_cap}/100 (pre-policy: ${policy.pre_policy_score}/100 → final: ${policy.final_score}/100)`}
              </span>
            </p>
            {Array.isArray(policy.cap_reasons) && policy.cap_reasons.length > 0 && (
              <ul className="list-disc space-y-0.5 pl-5 text-[11.5px]">
                {policy.cap_reasons.slice(0, 3).map((item) => (
                  <li key={`${item.code}-${item.cap}`}>{item.detail}</li>
                ))}
              </ul>
            )}
          </div>
        )}

      {policy?.reason_code === 'TURN_COVERAGE' && (
        <p className="rounded-xl border border-amber-200/90 bg-amber-50/60 p-3 text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/25 dark:text-amber-200">
          {vi
            ? 'Điểm tối đa bị giới hạn theo mức hoàn thành từng lượt (đầy đủ, một phần hoặc chưa thực hiện); các lượt chưa thực hiện không được bù bằng điểm phát âm.'
            : 'The score ceiling follows the completion level of each turn; pronunciation cannot compensate for unfulfilled turns.'}
        </p>
      )}

      {policy?.reason_code === 'REFERENCE_COVERAGE' && (
        <p className="rounded-xl border border-amber-200/90 bg-amber-50/60 p-3 text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/25 dark:text-amber-200">
          {vi
            ? 'Điểm bài đọc/nhại được giới hạn theo mức hoàn thành văn bản tham chiếu; điểm phát âm vẫn được giữ riêng.'
            : 'The reading/repetition score is limited by reference-text coverage; pronunciation diagnostics are retained separately.'}
        </p>
      )}

      {requirements.length > 0 && (
        <details open={!compact} className="group/req">
          <summary className="flex cursor-pointer list-none select-none items-center justify-between gap-2 rounded-xl border border-border/80 bg-card/85 px-4 py-2.5 text-xs font-extrabold text-text-primary transition-colors hover:border-indigo-300/80 hover:bg-indigo-50/40 dark:hover:border-indigo-800/60 dark:hover:bg-indigo-950/25 [&::-webkit-details-marker]:hidden">
            <span className="flex items-center gap-2">
              <ClipboardCheck size={15} className="text-indigo-600 dark:text-indigo-400" />
              <span className="uppercase tracking-wider">
                {vi
                  ? `Đối chiếu từng yêu cầu (${requirements.length})`
                  : `Requirement coverage (${requirements.length})`}
              </span>
            </span>
            <span className="flex items-center gap-2">
              <span className="rounded-full border border-emerald-200/80 bg-emerald-50 px-2.5 py-0.5 text-[10.5px] font-extrabold text-emerald-700 tabular-nums dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300">
                {metCount}/{requirements.length} {vi ? 'đạt' : 'met'}
              </span>
              <ChevronDown
                size={15}
                className="text-text-tertiary transition-transform duration-200 group-open/req:rotate-180"
              />
            </span>
          </summary>

          <ul className="mt-3 space-y-3">
            {requirements.map((r, index) => (
              <li
                key={r.requirement_id}
                className="space-y-3 rounded-xl border border-border/80 bg-card p-4 shadow-2xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-2.5">
                  <div className="flex min-w-[200px] flex-1 items-start gap-2.5">
                    <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-indigo-200/80 bg-indigo-50 text-[11px] font-black text-indigo-700 tabular-nums dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-300">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <div className="space-y-0.5">
                      <span className="block text-[10px] font-extrabold uppercase tracking-wider text-text-tertiary">
                        {vi ? 'Yêu cầu đối chiếu' : 'Evaluated requirement'}
                      </span>
                      <p className="text-[13px] font-bold leading-snug text-text-primary">
                        {r.text ||
                          (index === 0
                            ? vi
                              ? 'Nhiệm vụ chính'
                              : 'Core task'
                            : `${vi ? 'Yêu cầu' : 'Requirement'} ${index}`)}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${statusTone(r.status)}`}
                  >
                    {r.status === 'MET' && <CheckCircle2 size={11} />}
                    {statuses[r.status]}
                  </span>
                </div>

                {r.evidence?.length > 0 ? (
                  <div className="space-y-2 rounded-xl border border-indigo-100/90 bg-indigo-50/35 p-3 dark:border-indigo-900/50 dark:bg-indigo-950/20">
                    <span className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-indigo-700/80 dark:text-indigo-300/80">
                      <Quote size={11} />
                      <span>
                        {vi ? 'Trích dẫn từ bài làm của bạn' : 'Evidence from your response'}
                      </span>
                    </span>
                    <div className="space-y-1.5">
                      {r.evidence.map((q, i) => (
                        <blockquote
                          key={i}
                          className="rounded-lg border border-indigo-200/60 border-l-[3px] border-l-indigo-500 bg-card px-3 py-2 text-xs italic leading-relaxed text-text-secondary shadow-2xs dark:border-indigo-800/50"
                        >
                          “{q}”
                        </blockquote>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="rounded-lg bg-surface-subtle/60 px-3 py-2 text-xs italic text-text-tertiary">
                    {vi
                      ? 'Chưa tìm thấy nội dung đáp ứng trong bài làm.'
                      : 'No matching content found in your response.'}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  )
}
