"use client";

import type { SkillEvaluation } from "@/features/courses/services/course.service";
import { WritingTaskAssessmentView } from "@/features/practice/components/writing.task.assessment";
import { SpeakingLearningFeedback } from "@/features/practice/components/speaking.learning.feedback";
import type { SpeakingLearningIssue } from "@/features/practice/types/speaking";
import { tUi, useUiLanguage } from '@/i18n/ui.text'

const labels: Record<string, string> = {
  get pronunciation() { return tUi('Phát âm') },
  get fluency() { return tUi('Lưu loát') },
  get grammatical_accuracy() { return tUi('Ngữ pháp') },
  get lexical_resource() { return tUi('Từ vựng') },
  get task_achievement() { return tUi('Đáp ứng yêu cầu') },
  get coherence() { return tUi('Mạch lạc và liên kết') },
  get naturalness() { return tUi('Diễn đạt tự nhiên') },
  get register() { return tUi('Văn phong phù hợp') },
};

export function SkillEvaluationFeedback({
  evaluation,
  skill,
  onPlayIssue,
}: {
  evaluation?: SkillEvaluation;
  skill?: "SPEAKING" | "WRITING";
  onPlayIssue?: (issue: SpeakingLearningIssue) => void;
}) {
  useUiLanguage()
  if (!evaluation) return null;
  return (
    <div className="space-y-4">
      <WritingTaskAssessmentView
        assessment={evaluation.task_assessment}
        policy={evaluation.score_policy}
        skill={
          skill ||
          (evaluation.task_policy_version?.startsWith("speaking-task-gate-")
            ? "SPEAKING"
            : "WRITING")
        }
      />
      {skill === "SPEAKING" &&
        (!!evaluation.azure_assessments?.length ||
          !!evaluation.learning_issues?.length) && (
          <SpeakingLearningFeedback
            readOnly
            onPlay={onPlayIssue}
            issues={evaluation.learning_issues || []}
            assessments={evaluation.azure_assessments}
          />
        )}
      <p className="text-sm text-text-secondary">
        {evaluation.detailed_feedback}
      </p>
      {evaluation.grading_standard === "TOEIC" && (
        <p className="text-sm">
          {tUi('Điểm nhiệm vụ:')} {evaluation.raw_score}/{evaluation.max_score}{tUi('. Các chỉ số dưới đây dùng để giải thích bài làm, không phải điểm TOEIC trên thang 200.')}
        </p>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        {Object.entries(evaluation.criteria_scores || {})
          .filter(([key]) => labels[key])
          .map(([key, score]) => (
            <div
              key={key}
              className="rounded-xl border border-border p-3 text-sm"
            >
              <div className="flex justify-between gap-2">
                <span>{labels[key]}</span>
                <strong>
                  {score === null ? tUi('Không áp dụng') : `${score}/100`}
                </strong>
              </div>
              {evaluation.criteria_feedback?.[key]?.comment && (
                <p className="mt-2 text-text-secondary">
                  {evaluation.criteria_feedback[key].comment}
                </p>
              )}
              {evaluation.criteria_feedback?.[key]?.evidence?.map((item, i) => (
                <blockquote key={i} className="mt-1 border-l-2 pl-2 italic">
                  {item}
                </blockquote>
              ))}
            </div>
          ))}
      </div>
      {(
        [
          [tUi('Điểm mạnh'), evaluation.strengths],
          [tUi('Cần cải thiện'), evaluation.weaknesses],
          [tUi('Gợi ý luyện tập'), evaluation.actionable_tips],
        ] as const
      ).map(([title, items]) =>
        items?.length ? (
          <div key={title}>
            <p className="text-sm font-semibold">{title}</p>
            <ul className="list-disc pl-5 text-sm">
              {items.map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </div>
        ) : null,
      )}
      {!!evaluation.grammar_errors?.length && (
        <div className="space-y-2 text-sm">
          <p className="font-semibold">{tUi('Sửa lỗi ngữ pháp')}</p>
          {evaluation.grammar_errors.map((error, i) => (
            <div key={i}>
              <p>
                <del>{error.original}</del> → {error.corrected}
              </p>
              <p className="text-text-secondary">{error.explanation}</p>
            </div>
          ))}
        </div>
      )}
      {evaluation.improved_version && (
        <div className="rounded-xl bg-surface-subtle p-3 text-sm">
          <p className="font-semibold">{tUi('Gợi ý diễn đạt')}</p>
          <p className="whitespace-pre-wrap">{evaluation.improved_version}</p>
        </div>
      )}
    </div>
  );
}
