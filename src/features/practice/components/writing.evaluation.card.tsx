"use client";

import { WritingScoreExplanation } from "@/features/practice/components/writing.score.explanation";
import { useTranslation } from "react-i18next";
import { ChevronDown, Layers, Quote } from "lucide-react";
import type { WritingSubmission } from "@/features/practice/types/writing";

const criteria = [
  [
    "task_achievement",
    "task_achievement_score",
    "Đáp ứng yêu cầu",
    "Task achievement",
  ],
  [
    "grammatical_accuracy",
    "grammatical_accuracy_score",
    "Ngữ pháp",
    "Grammatical accuracy",
  ],
  [
    "lexical_resource",
    "lexical_resource_score",
    "Từ vựng",
    "Lexical resource",
  ],
  [
    "coherence",
    "coherence_score",
    "Mạch lạc & Liên kết",
    "Coherence & cohesion",
  ],
  [
    "naturalness",
    "naturalness_score",
    "Diễn đạt tự nhiên",
    "Naturalness",
  ],
  [
    "register",
    "register_score",
    "Văn phong phù hợp",
    "Register & tone",
  ],
] as const;

function getScoreTone(score: number) {
  if (score >= 80) return { bar: "bg-indigo-500", text: "text-indigo-600 dark:text-indigo-400", badge: "bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300" };
  if (score >= 65) return { bar: "bg-primary", text: "text-primary", badge: "bg-primary/10 text-primary" };
  if (score >= 50) return { bar: "bg-amber-500", text: "text-amber-600 dark:text-amber-400", badge: "bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300" };
  return { bar: "bg-rose-500", text: "text-rose-600 dark:text-rose-400", badge: "bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300" };
}

export function WritingEvaluationCard({
  submission,
}: {
  submission: WritingSubmission;
}) {
  const { i18n } = useTranslation();
  const vi = i18n.language === "vi";

  return (
    <section
      aria-label={vi ? "Sáu tiêu chí Writing" : "Six writing criteria"}
      className="space-y-4"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Layers size={16} />
          </div>
          <h2 className="text-sm font-bold uppercase tracking-wider text-text-secondary">
            {vi ? "Phân tích 6 tiêu chí chi tiết" : "6-Criteria Breakdown"}
          </h2>
        </div>
      </div>

      {submission.grading_standard === "TOEIC" && (
        <p className="rounded-xl border border-border bg-surface-subtle/50 p-3 text-xs text-text-secondary">
          {vi
            ? "Các chỉ số này dùng để phân tích điểm mạnh - điểm yếu cho bài viết, không phải điểm thành phần TOEIC chính thức."
            : "These diagnostics explain your writing strengths and gaps. They are not official TOEIC subscores."}
        </p>
      )}

      <div className="min-w-0 space-y-2">
        {criteria.map(([key, field, labelVi, labelEn]) => {
          const score = submission[field];
          const detail = submission.ai_evaluation?.criteria_feedback?.[key];
          const numeric = typeof score === "number" && Number.isFinite(score);
          const value = numeric ? Math.min(100, Math.max(0, score)) : 0;
          const tone = getScoreTone(value);

          return (
            <details
              key={key}
              className="group min-w-0 overflow-hidden rounded-xl border border-border/80 bg-surface open:border-primary/30"
            >
              <summary className="cursor-pointer list-none rounded-xl px-4 py-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary [&::-webkit-details-marker]:hidden">
                <h3 className="flex min-w-0 items-center gap-3 text-sm">
                  <span className="min-w-0 flex-1 break-words font-semibold leading-snug text-text-primary">
                    {vi ? labelVi : labelEn}
                  </span>
                  <span className={`shrink-0 whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-bold tabular-nums ${numeric ? tone.badge : "bg-surface-subtle text-text-secondary"}`}>
                    {numeric ? `${value}/100` : score === null ? "N/A" : "—"}
                  </span>
                  <ChevronDown size={16} aria-hidden="true" className="shrink-0 text-text-secondary group-open:rotate-180" />
                </h3>
              </summary>

              <div className="min-w-0 space-y-3 border-t border-border/60 px-4 py-3 text-sm">
                {numeric && (
                  <div
                    role="progressbar"
                    aria-label={vi ? labelVi : labelEn}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={value}
                    className="h-1.5 overflow-hidden rounded-full bg-surface-subtle"
                  >
                    <div className={`h-full rounded-full ${tone.bar}`} style={{ width: `${value}%` }} />
                  </div>
                )}
                {detail?.comment ? (
                  <p className="whitespace-pre-wrap break-words leading-relaxed text-text-secondary">
                    {detail.comment}
                  </p>
                ) : (
                  <p className="text-text-secondary">
                    {score === null
                      ? vi ? "Tiêu chí này không áp dụng cho bài viết này." : "This criterion does not apply to this task."
                      : vi ? "Chưa có nhận xét chi tiết cho tiêu chí này." : "Detailed feedback is not available for this criterion."}
                  </p>
                )}

                {!!detail?.evidence?.length && (
                  <div className="min-w-0 space-y-2">
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-text-secondary">
                      <Quote size={13} aria-hidden="true" className="shrink-0 text-primary" />
                      {vi ? "Trích dẫn từ bài viết" : "Evidence from your writing"}
                    </p>
                    {detail.evidence.map((quote, index) => (
                      <blockquote key={index} lang="en" className="whitespace-pre-wrap break-words rounded-r-lg border-l-2 border-primary/50 bg-surface-subtle/50 px-3 py-2 text-sm italic leading-relaxed text-text-primary">
                        “{quote}”
                      </blockquote>
                    ))}
                  </div>
                )}
              </div>
            </details>
          );
        })}
      </div>

      <WritingScoreExplanation submission={submission} />
    </section>
  );
}
