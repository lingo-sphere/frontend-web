"use client";
import { useTranslation } from 'react-i18next';
import type { WritingTaskAssessment, WritingScorePolicy } from '@/features/practice/types/writing';

export function WritingTaskAssessmentView({
  assessment,
  policy,
  source,
  skill = 'WRITING',
}: {
  assessment?: WritingTaskAssessment;
  policy?: WritingScorePolicy;
  source?: string;
  skill?: 'WRITING' | 'SPEAKING';
}) {
  const { i18n } = useTranslation();
  const vi = i18n.language.startsWith('vi');
  if (!assessment) return null;

  const labels = {
    ON_TASK: vi ? 'Đáp ứng đầy đủ nhiệm vụ' : 'Task fulfilled',
    PARTIAL: vi ? 'Đáp ứng một phần nhiệm vụ' : 'Task partially fulfilled',
    OFF_TOPIC: vi
      ? skill === 'SPEAKING'
        ? 'Bài nói không thực hiện nhiệm vụ chính'
        : 'Bài viết hoàn toàn lệch đề'
      : 'Off-topic response',
    UNGRADABLE: vi ? 'Không có nội dung có thể chấm' : 'No assessable response',
    UNCERTAIN: vi ? 'Cần kiểm tra đánh giá đáp ứng đề' : 'Task assessment needs review',
  };

  const outcomeTone =
    assessment.outcome === 'ON_TASK'
      ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25'
      : assessment.outcome === 'PARTIAL' || assessment.outcome === 'UNCERTAIN'
      ? 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25'
      : 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/25';

  const statuses = {
    MET: vi ? 'Đã đáp ứng' : 'Met',
    PARTIAL: vi ? 'Chưa đầy đủ' : 'Partial',
    MISSING: vi ? 'Chưa thực hiện' : 'Missing',
    UNKNOWN: vi ? 'Chưa xác định' : 'Unknown',
  };

  const statusTone = (status: keyof typeof statuses) => {
    if (status === 'MET') return 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25';
    if (status === 'PARTIAL') return 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25';
    if (status === 'MISSING') return 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/25';
    return 'bg-surface-subtle text-text-secondary border-border';
  };

  return (
    <section className="rounded-2xl border border-border bg-surface p-5 sm:p-6 shadow-xs space-y-4 text-sm">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border/70">
        <div className="space-y-1">
          {source && (
            <span className="text-[11px] font-bold uppercase tracking-wider text-text-tertiary block">
              {source}
            </span>
          )}
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-base font-bold text-text-primary">
              {labels[assessment.outcome]}
            </h2>
            <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${outcomeTone}`}>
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
          </div>
        </div>

        {policy && (
          <div className="flex flex-wrap items-center gap-2 text-xs shrink-0">
            <span className="rounded-xl border border-border bg-surface-subtle/60 px-3 py-1.5 text-text-secondary font-medium">
              {vi ? 'Trước đối chiếu:' : 'Pre-policy:'}{' '}
              <strong className="text-text-primary">{policy.pre_policy_score}</strong>
            </span>
            <span className="rounded-xl border border-primary/25 bg-primary/10 px-3 py-1.5 text-primary font-semibold">
              {vi ? 'Điểm cuối:' : 'Final:'}{' '}
              <strong>{policy.final_score}</strong>
            </span>
          </div>
        )}
      </div>

      {assessment.reason && (
        <div className="rounded-xl border border-border/70 bg-surface-subtle/50 p-3.5 text-sm leading-relaxed text-text-primary">
          {assessment.reason}
        </div>
      )}

      {policy?.applied_cap === 0 && (
        <div className="rounded-xl border border-rose-200 bg-rose-50/60 dark:border-rose-900/50 dark:bg-rose-950/20 p-3 text-xs font-medium text-rose-800 dark:text-rose-200">
          {vi
            ? 'Điểm bài làm: 0/100. Điểm ngôn ngữ được giữ để hướng dẫn học và không bù cho việc không thực hiện nhiệm vụ.'
            : 'Assignment score: 0/100. Language diagnostics are retained for learning and do not compensate for an unfulfilled task.'}
        </div>
      )}

      {policy?.reason_code === 'TURN_COVERAGE' && (
        <p className="rounded-xl border border-amber-200 bg-amber-50/50 dark:border-amber-900/50 dark:bg-amber-950/20 p-3 text-xs text-amber-800 dark:text-amber-200">
          {vi
            ? 'Điểm tối đa bị giới hạn theo mức hoàn thành từng lượt (đầy đủ, một phần hoặc chưa thực hiện); các lượt chưa thực hiện không được bù bằng điểm phát âm.'
            : 'The score ceiling follows the completion level of each turn; pronunciation cannot compensate for unfulfilled turns.'}
        </p>
      )}

      {policy?.reason_code === 'REFERENCE_COVERAGE' && (
        <p className="rounded-xl border border-amber-200 bg-amber-50/50 dark:border-amber-900/50 dark:bg-amber-950/20 p-3 text-xs text-amber-800 dark:text-amber-200">
          {vi
            ? 'Điểm bài đọc/nhại được giới hạn theo mức hoàn thành văn bản tham chiếu; điểm phát âm vẫn được giữ riêng.'
            : 'The reading/repetition score is limited by reference-text coverage; pronunciation diagnostics are retained separately.'}
        </p>
      )}

      {assessment.requirements?.length > 0 && (
        <details open className="group">
          <summary className="cursor-pointer select-none rounded-xl border border-border/80 bg-surface-subtle/40 px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-text-secondary hover:bg-surface-subtle hover:text-text-primary transition-colors">
            {vi ? `Đối chiếu từng yêu cầu (${assessment.requirements.length})` : `Requirement coverage (${assessment.requirements.length})`}
          </summary>
          <ul className="mt-3 space-y-2.5">
            {assessment.requirements.map((r, index) => (
              <li
                key={r.requirement_id}
                className="rounded-xl border border-border/80 bg-surface-subtle/30 p-3.5 space-y-2"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex-1 min-w-[200px] space-y-0.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-text-tertiary block">
                      {vi ? 'Yêu cầu đối chiếu' : 'Evaluated requirement'}
                    </span>
                    <p className="font-semibold text-text-primary">
                      {r.text || (index === 0 ? (vi ? 'Nhiệm vụ chính' : 'Core task') : `${vi ? 'Yêu cầu' : 'Requirement'} ${index}`)}
                    </p>
                  </div>
                  <span className={`shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusTone(r.status)}`}>
                    {statuses[r.status]}
                  </span>
                </div>
                {r.evidence?.length > 0 ? (
                  <div className="space-y-1.5 pt-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-text-tertiary block">
                      {vi ? 'Trích dẫn từ bài làm của bạn' : 'Evidence from your response'}
                    </span>
                    {r.evidence.map((q, i) => (
                      <blockquote
                        key={i}
                        className="rounded-r-lg border-l-2 border-primary/50 bg-surface px-3 py-1.5 text-xs italic text-text-secondary"
                      >
                        {q}
                      </blockquote>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs italic text-text-tertiary">
                    {vi ? 'Chưa tìm thấy nội dung đáp ứng trong bài làm.' : 'No matching content found in your response.'}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
