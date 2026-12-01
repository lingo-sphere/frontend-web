import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { usePracticeReview } from "@/features/practice/hooks/use.practice.review";

export function PracticeReviewPanel({
  state,
}: {
  state: ReturnType<typeof usePracticeReview>;
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const { i18n } = useTranslation(),
    vi = i18n.language === "vi";
  if (!state.enabled) return null;
  const data = state.query.data;
  const review = data?.review;
  return (
    <section
      aria-label={vi ? "Phúc khảo điểm luyện tập" : "Practice score review"}
      className="mb-5 space-y-3 rounded-xl border border-primary/20 bg-surface p-4 text-sm"
    >
      {state.query.isPending && (
        <p>
          {vi ? "Đang tải trạng thái phúc khảo…" : "Loading review status…"}
        </p>
      )}
      {state.query.isError && (
        <div role="alert">
          <p>
            {vi
              ? "Chưa tải được trạng thái phúc khảo."
              : "Unable to load review status."}
          </p>
          <button
            onClick={() => void state.query.refetch()}
            className="text-primary underline"
          >
            {vi ? "Thử lại" : "Retry"}
          </button>
        </div>
      )}
      {["REQUESTED", "CLAIMED"].includes(review?.status || "") && (
        <>
          <span className="inline-block rounded-full bg-amber-100 px-3 py-1 font-semibold text-amber-900">
            {vi
              ? review?.status === "CLAIMED" ? "Giáo viên đang xử lý phúc khảo" : "Đã yêu cầu phúc khảo — Chờ giáo viên"
              : "Review requested — Awaiting teacher"}
          </span>
          <p className="whitespace-pre-wrap">{review?.reason}</p>
          <p className="text-text-secondary">
            {vi
              ? "Bài được ưu tiên kiểm tra. Điểm hiện tại được giữ trong khi chờ."
              : "Your submission is prioritized. Your current score remains while waiting."}
          </p>
        </>
      )}
      {review?.status === "RESOLVED" && (
        <>
          <strong className="text-primary">
            {vi ? "Giáo viên đã kiểm tra bài" : "Teacher review completed"}
          </strong>
          <p>
            {vi ? "Điểm AI ban đầu" : "Original AI score"}:{" "}
            {data?.grading_standard === "TOEIC"
              ? typeof data.original_ai_raw_score === 'number' ? `${data.original_ai_raw_score}/${data.max_score}` : vi ? 'Chưa có điểm AI' : 'No AI score'
              : typeof data?.ai_score === 'number' ? `${data.ai_score}/100` : vi ? 'Chưa có điểm AI' : 'No AI score'}
          </p>
          <p>
            {review.reviewer_name}
            {review.reviewed_at
              ? ` · ${new Date(review.reviewed_at).toLocaleString(
                  vi ? "vi-VN" : "en-US", { timeZone: 'Asia/Ho_Chi_Minh', hour12: false },
                )}`
              : ""}
          </p>
          <p className="whitespace-pre-wrap">{review.feedback}</p>
          {review.teacher_grading && <details><summary>{vi ? 'Phiếu chấm của giáo viên' : 'Teacher grading sheet'}: {review.teacher_grading.raw_score}/{review.teacher_grading.max_score}</summary><ul className="mt-2 space-y-1">{Object.entries(review.teacher_grading.criteria_scores).map(([key, score]) => <li key={key}>{review.teacher_grading!.rubric_snapshot.criteria.find(c => c.key === key)?.label || key}: {score == null ? (vi ? 'Không áp dụng' : 'Not applicable') : `${score}/100`}</li>)}</ul></details>}
        </>
      )}
      {data?.can_request && !open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="rounded-lg border border-primary px-4 py-2 font-semibold text-primary transition-all duration-150 hover:bg-primary hover:text-white active:scale-[0.98] active:bg-primary-hover cursor-pointer"
        >
          {vi ? "Yêu cầu phúc khảo điểm" : "Request a score review"}
        </button>
      )}
      {data?.can_request && open && (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            state.request.mutate(reason, { onSuccess: () => setOpen(false) });
          }}
          className="space-y-3"
        >
          <label
            className="block font-medium"
            htmlFor={`review-reason-${data.id}`}
          >
            {vi
              ? "Bạn muốn giáo viên kiểm tra lại điều gì?"
              : "What would you like the teacher to review?"}
          </label>
          <textarea
            id={`review-reason-${data.id}`}
            minLength={10}
            maxLength={2000}
            required
            rows={3}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            placeholder={
              vi
                ? "Nêu tiêu chí hoặc nhận xét AI bạn thấy chưa phù hợp…"
                : "Describe the score or AI feedback you would like reviewed…"
            }
            className="w-full rounded-lg border border-border bg-surface p-3"
          />
          {state.request.isError && (
            <p role="alert" className="text-red-600">
              {state.request.error.message}
            </p>
          )}
          <div className="flex gap-3">
            <button
              type="submit"
              disabled={state.request.isPending || reason.trim().length < 10}
              className="rounded-lg bg-primary px-4 py-2 font-semibold text-white transition-all duration-150 hover:bg-primary-hover active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {state.request.isPending
                ? vi
                  ? "Đang gửi…"
                  : "Submitting…"
                : vi
                ? "Gửi yêu cầu phúc khảo"
                : "Submit review request"}
            </button>
            <button
              type="button"
              disabled={state.request.isPending}
              onClick={() => setOpen(false)}
              className="rounded-lg border border-border px-4 py-2 font-medium text-text-secondary transition-colors hover:bg-surface-subtle hover:text-text-primary active:scale-[0.98] disabled:opacity-50 cursor-pointer"
            >
              {vi ? "Hủy" : "Cancel"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
