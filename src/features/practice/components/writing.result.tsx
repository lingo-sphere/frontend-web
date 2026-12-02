"use client";

import { useEffect, useMemo, useState } from "react";
import { usePracticeReview } from "@/features/practice/hooks/use.practice.review";
import { PracticeReviewPanel } from "@/features/practice/components/practice.review.panel";
import { useNavigate } from "@/lib/navigation";
import { useTranslation } from "react-i18next";
import {
  ArrowLeft,
  ChevronRight,
  RotateCcw,
  Copy,
  Check,
  ChevronDown,
  X,
} from "lucide-react";
import { Button } from "@/components/button";
import { Badge } from "@/components/badge";
import { resolveMediaUrlAsync } from "@/utils/media.utils";
import type { WritingSubmission, WritingExercise } from "@/features/practice/types/writing";
import { writingScoreLabel } from "@/features/practice/lib/writing-score";
import { WritingCorrections } from "@/features/practice/components/writing.corrections";
import { WritingEvaluationCard } from "@/features/practice/components/writing.evaluation.card";
import { WritingTaskAssessmentView } from "@/features/practice/components/writing.task.assessment";

interface WritingResultProps {
  submission: WritingSubmission;
  exercise: WritingExercise;
  onBack: () => void;
  onTryAgain: () => void;
  onNextExercise: () => void;
  onViewHistory: () => void;
}

export function WritingResult({
  submission,
  exercise,
  onBack,
  onTryAgain,
  onNextExercise,
}: WritingResultProps) {
  const reviewState = usePracticeReview(
    "WRITING",
    submission.id,
    Number.isFinite(submission.overall_score),
  );
  const navigate = useNavigate();
  const { i18n } = useTranslation();
  const vi = i18n.language.startsWith("vi");

  const [copiedOriginal, setCopiedOriginal] = useState(false);
  const [copiedSuggested, setCopiedSuggested] = useState(false);
  const [rightTab, setRightTab] = useState<"assessment" | "criteria">("assessment");
  const [highlightedErrIdx, setHighlightedErrIdx] = useState<number | null>(null);
  const [imageUrl, setImageUrl] = useState<string>("");
  const [isImagePreviewOpen, setIsImagePreviewOpen] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const mediaId = exercise.prompt_image_id || exercise.media_id;
    if (!mediaId) {
      setImageUrl("");
      return;
    }
    resolveMediaUrlAsync(mediaId)
      .then((url) => {
        if (isMounted) setImageUrl(url);
      })
      .catch(() => {
        if (isMounted) setImageUrl("");
      });
    return () => {
      isMounted = false;
    };
  }, [exercise.prompt_image_id, exercise.media_id]);

  const evaluation = submission.ai_evaluation;
  const toeic = submission.grading_standard === "TOEIC";
  const errors = evaluation?.errors || [];

  const handleCopy = async (text: string, type: "original" | "suggested") => {
    try {
      await navigator.clipboard.writeText(text);
      if (type === "original") {
        setCopiedOriginal(true);
        setTimeout(() => setCopiedOriginal(false), 2000);
      } else {
        setCopiedSuggested(true);
        setTimeout(() => setCopiedSuggested(false), 2000);
      }
    } catch {
      // Fallback if clipboard API is restricted
    }
  };

  const submittedAtText = useMemo(() => {
    const raw = submission.submitted_at || submission.created_at;
    if (!raw) return "";
    const d = new Date(raw);
    if (Number.isNaN(d.getTime())) return "";
    return d.toLocaleString(vi ? "vi-VN" : "en-US", {
      hour: "2-digit",
      minute: "2-digit",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour12: false,
    });
  }, [submission.submitted_at, submission.created_at, vi]);

  // Tô sáng các cụm từ lỗi trực tiếp trong bài viết
  const highlightedParagraphs = useMemo(() => {
    const content = submission.content || "";
    const paragraphs = content.split(/\n+/).filter((p) => p.trim().length > 0);
    const terms = errors
      .map((err, idx) => ({ term: (err.original || "").trim(), idx, type: err.type }))
      .filter((t) => t.term.length > 0);

    return paragraphs.map((para) => {
      if (terms.length === 0) return [{ text: para, errIdx: null as number | null }];

      const segments: Array<{ text: string; errIdx: number | null }> = [];
      let cursor = 0;

      while (cursor < para.length) {
        let bestMatch: { start: number; len: number; errIdx: number } | null = null;
        const lowerPara = para.slice(cursor).toLowerCase();

        for (const t of terms) {
          const pos = lowerPara.indexOf(t.term.toLowerCase());
          if (pos !== -1) {
            const absPos = cursor + pos;
            if (!bestMatch || absPos < bestMatch.start) {
              bestMatch = { start: absPos, len: t.term.length, errIdx: t.idx };
            }
          }
        }

        if (!bestMatch) {
          segments.push({ text: para.slice(cursor), errIdx: null });
          break;
        }

        if (bestMatch.start > cursor) {
          segments.push({ text: para.slice(cursor, bestMatch.start), errIdx: null });
        }
        segments.push({
          text: para.slice(bestMatch.start, bestMatch.start + bestMatch.len),
          errIdx: bestMatch.errIdx,
        });
        cursor = bestMatch.start + bestMatch.len;
      }

      return segments;
    });
  }, [submission.content, errors]);

  const wordCount = submission.word_count || 0;
  const writingMinutes = Math.round((submission.writing_time_seconds || 0) / 60);
  const paragraphCount = highlightedParagraphs.length || 1;
  const minWordsMet = !exercise.min_words || wordCount >= exercise.min_words;

  const subScores = [
    {
      label: vi ? "Nhiệm vụ" : "Task",
      score: submission.task_achievement_score,
    },
    {
      label: vi ? "Liên kết" : "Coherence",
      score: submission.coherence_score,
    },
    {
      label: vi ? "Từ vựng" : "Lexical",
      score: submission.lexical_resource_score,
    },
    {
      label: vi ? "Ngữ pháp" : "Grammar",
      score: submission.grammatical_accuracy_score,
    },
  ].filter((s) => typeof s.score === "number" && Number.isFinite(s.score));

  const insightGroups = [
    {
      title: vi ? "Điểm mạnh" : "Strengths",
      tone: "border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/30 dark:bg-emerald-950/20",
      items: evaluation?.strengths || [],
    },
    {
      title: vi ? "Cần cải thiện" : "Areas to improve",
      tone: "border-amber-200 dark:border-amber-900/60 bg-amber-50/30 dark:bg-amber-950/20",
      items: evaluation?.weaknesses || [],
    },
    {
      title: vi ? "Việc nên làm tiếp" : "Next steps",
      tone: "border-primary/20 bg-primary/5",
      items: evaluation?.improvement_tips || [],
    },
  ];

  const handleSelectHighlight = (errIdx: number) => {
    setRightTab("assessment");
    setHighlightedErrIdx(errIdx);
    setTimeout(() => setHighlightedErrIdx(null), 1800);
  };

  const activeAssessment =
    reviewState.query.data?.review?.teacher_grading?.task_assessment ||
    evaluation?.task_assessment;
  const activePolicy =
    reviewState.query.data?.review?.teacher_grading?.score_policy ||
    evaluation?.score_policy;
  const activeSource = reviewState.query.data?.review?.teacher_grading
    ? vi
      ? "Đánh giá giáo viên hiện tại"
      : "Current teacher assessment"
    : vi
    ? "Đánh giá AI"
    : "AI assessment";

  return (
    <main className="mx-auto max-w-[1360px] space-y-5 px-4 py-5 sm:px-6">
      {/* Top Navigation Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-1.5 text-xs sm:text-sm font-medium text-text-secondary hover:text-text-primary transition cursor-pointer"
        >
          <ArrowLeft size={16} />
          {vi ? "Quay lại danh sách" : "Back to exercises"}
        </button>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={onTryAgain}
            className="flex items-center gap-1.5"
          >
            <RotateCcw size={14} />
            {vi ? "Luyện lại" : "Try again"}
          </Button>
          <Button
            size="sm"
            onClick={onNextExercise}
            className="flex items-center gap-1.5 bg-primary hover:bg-primary-hover text-white shadow-xs"
          >
            {vi ? "Bài tiếp theo" : "Next exercise"}
            <ChevronRight size={15} />
          </Button>
        </div>
      </div>

      {/* TOP SUMMARY SCORE BANNER (Stitch Layout) */}
      <section className="w-full rounded-2xl border border-border bg-surface p-5 sm:p-6 shadow-xs flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-5">
        {/* Left Metadata & Context */}
        <div className="flex flex-col gap-2.5 min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-text-secondary">
            <span className="rounded-md bg-primary/10 px-2.5 py-0.5 font-bold text-primary uppercase tracking-wide">
              {toeic
                ? vi
                  ? "Nhiệm vụ TOEIC Writing"
                  : "TOEIC Writing"
                : vi
                ? "Giao tiếp thực tế"
                : "Practical Writing"}
            </span>
            {exercise.cefr_level && (
              <Badge variant="secondary" className="text-[11px] font-semibold">
                CEFR {exercise.cefr_level}
              </Badge>
            )}
            {submittedAtText && (
              <span className="text-text-tertiary">• {submittedAtText}</span>
            )}
          </div>

          <h1 className="text-lg sm:text-xl font-extrabold text-text-primary tracking-tight">
            {vi && exercise.title_vi ? exercise.title_vi : exercise.title}
          </h1>

          <div className="flex flex-wrap items-center gap-2 text-xs text-text-secondary">
            <span className="rounded-lg bg-surface-subtle px-2.5 py-1 border border-border/60">
              <strong className="text-primary">{wordCount} {vi ? "từ" : "words"}</strong>
              {exercise.min_words ? ` (${vi ? "mục tiêu" : "target"}: ${exercise.min_words}+)` : ""}
            </span>
            <span className="rounded-lg bg-surface-subtle px-2.5 py-1 border border-border/60">
              <strong className="text-text-primary">{writingMinutes} {vi ? "phút" : "mins"}</strong>{" "}
              {vi ? "làm bài" : "writing"}
            </span>
            <span className="rounded-lg bg-surface-subtle px-2.5 py-1 border border-border/60">
              <strong className="text-text-primary">{errors.length}</strong>{" "}
              {vi ? "góp ý sửa lỗi" : "corrections"}
            </span>
          </div>
        </div>

        {/* Right Scoring Grid */}
        <div className="flex flex-wrap sm:flex-nowrap items-stretch gap-3 shrink-0">
          {/* Overall Score Dark Badge */}
          <div className="flex flex-col items-center justify-center rounded-xl bg-slate-900 dark:bg-slate-950 text-white px-5 py-3 min-w-[132px] shadow-xs">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-300">
              {toeic ? "TOEIC Band" : "Overall Score"}
            </span>
            <div className="mt-0.5 text-2xl sm:text-3xl font-black tracking-tight">
              {writingScoreLabel(reviewState.query.data || submission)}
            </div>
            {exercise.cefr_level && (
              <span className="mt-0.5 text-[11px] font-medium text-emerald-300">
                CEFR {exercise.cefr_level}
              </span>
            )}
          </div>

          {/* Sub-criteria mini cards */}
          {subScores.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 flex-1 sm:flex-initial">
              {subScores.map((item) => {
                const val = Math.round(item.score ?? 0);
                return (
                  <div
                    key={item.label}
                    className="rounded-xl bg-surface-subtle/70 border border-border/70 p-2.5 flex flex-col justify-between min-w-[88px]"
                  >
                    <span className="text-[11px] font-bold text-text-secondary">
                      {item.label}
                    </span>
                    <div className="mt-1 flex items-baseline justify-between gap-1">
                      <span className="text-sm font-extrabold text-text-primary tabular-nums">
                        {val}
                      </span>
                      <span className="text-[10px] text-text-tertiary">/100</span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full rounded-full bg-border/60 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          val >= 80
                            ? "bg-emerald-500"
                            : val >= 60
                            ? "bg-primary"
                            : "bg-amber-500"
                        }`}
                        style={{ width: `${Math.min(100, Math.max(5, val))}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Teacher Review Status Panel */}
      <PracticeReviewPanel state={reviewState} />

      {/* SRS Spaced Repetition Flashcard Sync Banner */}
      {["writing-v2", "writing-v3", "writing-v4"].includes(submission.grading_version || "") && (
        <section
          className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl border border-primary/25 bg-primary/5 p-3.5 text-xs sm:text-sm"
          aria-label={vi ? "Theo dõi ôn Writing" : "Writing review tracking"}
        >
          <div className="space-y-0.5">
            <p className="font-semibold text-text-primary">
              {vi ? "Đồng bộ lỗi vào Sổ tay ôn tập SRS" : "Spaced Repetition Notebook Synced"}
            </p>
            <p className="text-text-secondary text-xs">
              {submission.writing_srs_version !== 1
                ? vi
                  ? "Điểm bài đã lưu. Lỗi và bằng chứng sẵn sàng đồng bộ vào sổ tay."
                  : "Score saved. Target mistakes are queued for your notebook."
                : submission.writing_srs_summary?.some((row) => row.credited)
                ? vi
                  ? "Đã ghi nhận vận dụng đúng trong bài viết khác. Lịch ôn đã cập nhật."
                  : "Independent application recorded. Spaced schedule updated."
                : submission.writing_srs_summary?.some((row) => row.outcome === "ERROR")
                ? vi
                  ? "Đã ghi nhận các lỗi trong bài này vào sổ tay để nhắc ôn tập ngắt quãng."
                  : "Recorded error targets in this response for your spaced review."
                : vi
                ? "Lượt này chưa phát hiện thêm lỗi cần theo dõi mới."
                : "No new error targets recorded for this response."}
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate("/practice/mistakes?section=WRITING")}
            className="shrink-0 text-xs"
          >
            {vi ? "Mở Sổ tay Writing" : "Open Notebook"}
          </Button>
        </section>
      )}

      {/* MAIN DUAL-COLUMN WORKSPACE (7 Left / 5 Right) */}
      <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN (7 COLS): PROMPT + ESSAY MANUSCRIPT + SUGGESTED VERSION */}
        <div className="lg:col-span-7 flex flex-col gap-5">
          {/* Prompt & Requirements Collapsible Card (Full Prompt) */}
          <details open className="group rounded-2xl border border-border bg-surface p-5 shadow-xs">
            <summary className="flex items-start justify-between gap-3 cursor-pointer list-none">
              <div className="space-y-1 min-w-0">
                <span className="text-[11px] font-bold uppercase tracking-wider text-text-tertiary block">
                  {vi ? "Đề bài & Yêu cầu" : "Prompt & Requirements"}
                </span>
                {(exercise.prompt_en || exercise.prompt) && (
                  <p className="text-sm sm:text-[15px] font-bold text-text-primary leading-snug">
                    {exercise.prompt_en || exercise.prompt}
                  </p>
                )}
              </div>
              <ChevronDown className="w-4 h-4 text-text-tertiary shrink-0 mt-1 transition-transform group-open:rotate-180" />
            </summary>

            <div className="mt-4 pt-4 border-t border-border/60 space-y-4 text-xs sm:text-sm text-text-secondary">
              {/* Ảnh đề bài (nếu có) */}
              {imageUrl && (
                <div>
                  <button
                    type="button"
                    onClick={() => setIsImagePreviewOpen(true)}
                    className="block w-full overflow-hidden rounded-xl border border-border bg-surface-subtle cursor-pointer"
                  >
                    <img
                      src={imageUrl}
                      alt={exercise.title}
                      className="max-h-72 w-full object-contain"
                    />
                  </button>
                  {isImagePreviewOpen && (
                    <div
                      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
                      onClick={() => setIsImagePreviewOpen(false)}
                    >
                      <button
                        type="button"
                        aria-label={vi ? "Đóng ảnh" : "Close image"}
                        onClick={() => setIsImagePreviewOpen(false)}
                        className="absolute top-4 right-4 rounded-full bg-white/20 p-2 text-white hover:bg-white/40 cursor-pointer"
                      >
                        <X className="h-6 w-6" />
                      </button>
                      <img
                        src={imageUrl}
                        alt={exercise.title}
                        className="max-h-[90vh] max-w-[90vw] object-contain rounded-xl shadow-2xl"
                        onClick={(e) => e.stopPropagation()}
                      />
                    </div>
                  )}
                </div>
              )}

              {/* Yêu cầu chính */}
              {(exercise.instructions || exercise.description_vi || exercise.description) && (
                <div className="space-y-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-text-tertiary block">
                    {vi ? "Yêu cầu" : "Requirements"}
                  </span>
                  <p className="text-text-primary leading-relaxed">
                    {vi
                      ? exercise.description_vi || exercise.instructions || exercise.description
                      : exercise.instructions || exercise.description}
                  </p>
                </div>
              )}

              {/* 3 Câu hỏi gợi ý cho bức ảnh */}
              {exercise.guiding_questions && exercise.guiding_questions.length > 0 && (
                <div className="rounded-xl border border-primary/25 bg-primary/5 p-3.5 space-y-2">
                  <span className="text-xs font-bold text-primary block">
                    {vi ? "Câu hỏi gợi ý cho bức ảnh" : "Guiding Questions for the Picture"}
                  </span>
                  <ol className="list-decimal list-inside space-y-1.5 text-text-primary">
                    {exercise.guiding_questions.map((q, idx) => (
                      <li key={idx} className="leading-relaxed">
                        <span className="font-medium">{q}</span>
                        {exercise.guiding_questions_vi?.[idx] && (
                          <p className="text-xs text-text-secondary italic ml-5 mt-0.5">
                            {exercise.guiding_questions_vi[idx]}
                          </p>
                        )}
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              {/* Văn bản / Email nguồn */}
              {exercise.source_text && (
                <div className="rounded-xl bg-surface-subtle/60 border border-border/60 p-3.5 space-y-1.5">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-text-tertiary block">
                    {exercise.exercise_type === "WRITE_EMAIL"
                      ? vi
                        ? "Email nguồn"
                        : "Original email"
                      : vi
                      ? "Văn bản nguồn"
                      : "Source text"}
                  </span>
                  <p className="whitespace-pre-wrap leading-relaxed text-text-primary">{exercise.source_text}</p>
                  {vi && exercise.source_text_vi && (
                    <p className="whitespace-pre-wrap text-xs italic text-text-secondary">{exercise.source_text_vi}</p>
                  )}
                </div>
              )}

              {/* Đề bài đầy đủ (EN + VI) */}
              {(exercise.prompt_en || exercise.prompt) && (
                <div className="rounded-xl bg-surface-subtle/60 border border-border/60 p-3.5 space-y-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-text-tertiary block">
                    {vi ? "Đề bài" : "Prompt"}
                  </span>
                  <p className="whitespace-pre-wrap italic text-text-primary leading-relaxed">
                    &ldquo;{exercise.prompt_en || exercise.prompt}&rdquo;
                  </p>
                  {vi && exercise.prompt_vi && exercise.prompt_vi !== (exercise.prompt_en || exercise.prompt) && (
                    <p className="text-xs italic text-text-secondary">
                      &ldquo;{exercise.prompt_vi}&rdquo;
                    </p>
                  )}
                </div>
              )}

              {/* Yêu cầu cụ thể (min_words / max_words) & Từ khóa */}
              {(exercise.min_words || exercise.max_words || (exercise.keywords && exercise.keywords.filter((k) => k && k.trim()).length > 0)) && (
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  {exercise.min_words && (
                    <span className="rounded-lg bg-surface-subtle border border-border/60 px-2.5 py-1 text-xs font-medium text-text-primary">
                      {vi ? `Tối thiểu ${exercise.min_words} từ` : `Min ${exercise.min_words} words`}
                    </span>
                  )}
                  {exercise.max_words && (
                    <span className="rounded-lg bg-surface-subtle border border-border/60 px-2.5 py-1 text-xs font-medium text-text-primary">
                      {vi ? `Tối đa ${exercise.max_words} từ` : `Max ${exercise.max_words} words`}
                    </span>
                  )}
                  {exercise.keywords &&
                    exercise.keywords
                      .filter((k) => k && k.trim())
                      .map((keyword, index) => (
                        <span
                          key={index}
                          className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary"
                        >
                          {keyword}
                        </span>
                      ))}
                </div>
              )}
            </div>
          </details>

          {/* Essay Manuscript Card with Inline Highlighting */}
          <section className="rounded-2xl border border-border bg-surface p-5 sm:p-6 shadow-xs space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-border/70">
              <div>
                <h2 className="text-sm font-bold uppercase tracking-wider text-text-secondary">
                  {vi ? "Bài viết của bạn" : "Your Essay"}
                </h2>
                {errors.length > 0 && (
                  <p className="text-[11px] text-text-tertiary mt-0.5">
                    {vi ? "Nhấp vào chữ tô sáng để xem góp ý sửa lỗi bên phải" : "Click highlighted phrases to view corrections"}
                  </p>
                )}
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleCopy(submission.content, "original")}
                className="h-8 px-2.5 text-xs text-text-secondary hover:text-text-primary"
              >
                {copiedOriginal ? (
                  <>
                    <Check size={13} className="mr-1 text-emerald-500" />
                    {vi ? "Đã chép" : "Copied"}
                  </>
                ) : (
                  <>
                    <Copy size={13} className="mr-1" />
                    {vi ? "Sao chép" : "Copy"}
                  </>
                )}
              </Button>
            </div>

            <div className="text-[15px] leading-[1.85] text-text-primary space-y-4 select-text">
              {highlightedParagraphs.length > 0 ? (
                highlightedParagraphs.map((segments, pIdx) => (
                  <p key={pIdx} className="whitespace-pre-wrap">
                    {segments.map((seg, sIdx) =>
                      seg.errIdx !== null ? (
                        <mark
                          key={sIdx}
                          onClick={() => handleSelectHighlight(seg.errIdx!)}
                          title={vi ? "Nhấp để xem sửa lỗi" : "Click to inspect correction"}
                          className={`rounded px-1 py-0.5 cursor-pointer transition-colors ${
                            highlightedErrIdx === seg.errIdx
                              ? "bg-amber-300/70 text-text-primary ring-2 ring-amber-500"
                              : "bg-rose-500/15 text-rose-700 dark:text-rose-300 hover:bg-rose-500/25"
                          }`}
                        >
                          {seg.text}
                        </mark>
                      ) : (
                        <span key={sIdx}>{seg.text}</span>
                      ),
                    )}
                  </p>
                ))
              ) : (
                <p className="italic text-text-tertiary">
                  {vi ? "Không có nội dung bài viết." : "No writing content."}
                </p>
              )}
            </div>

            {/* Quick Summary Footer */}
            <div className="pt-3 border-t border-border/60 flex flex-wrap items-center justify-between gap-2 text-xs text-text-secondary">
              <div className="flex flex-wrap items-center gap-4">
                <span>
                  {vi ? "Đoạn văn:" : "Paragraphs:"} <strong className="text-text-primary">{paragraphCount}</strong>
                </span>
                <span>
                  {vi ? "Số từ:" : "Words:"} <strong className="text-text-primary">{wordCount}</strong>
                </span>
              </div>
              <span className={minWordsMet ? "font-semibold text-emerald-600 dark:text-emerald-400" : "font-semibold text-amber-600 dark:text-amber-400"}>
                {exercise.min_words
                  ? minWordsMet
                    ? vi
                      ? `Đạt độ dài yêu cầu (${wordCount}/${exercise.min_words} từ)`
                      : `Target length met (${wordCount}/${exercise.min_words} words)`
                    : vi
                    ? `Chưa đạt tối thiểu ${exercise.min_words} từ (${wordCount}/${exercise.min_words})`
                    : `Below target length (${wordCount}/${exercise.min_words} words)`
                  : vi
                  ? "Đã hoàn thành bài viết"
                  : "Submission recorded"}
              </span>
            </div>
          </section>

          {/* Suggested Upgraded Version Card */}
          <section className="rounded-2xl border border-primary/25 bg-primary/5 p-5 sm:p-6 shadow-xs space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold uppercase tracking-wider text-primary">
                {vi ? "Bản hoàn thiện tham khảo (AI)" : "Suggested Polished Version (AI)"}
              </h2>
              {evaluation?.suggested_version && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleCopy(evaluation.suggested_version!, "suggested")}
                  className="h-8 px-2.5 text-xs text-primary hover:bg-primary/10"
                >
                  {copiedSuggested ? (
                    <>
                      <Check size={13} className="mr-1 text-emerald-500" />
                      {vi ? "Đã chép" : "Copied"}
                    </>
                  ) : (
                    <>
                      <Copy size={13} className="mr-1" />
                      {vi ? "Sao chép" : "Copy"}
                    </>
                  )}
                </Button>
              )}
            </div>

            <div className="rounded-xl bg-surface p-4 text-[14px] leading-relaxed text-text-primary whitespace-pre-wrap border border-border/60">
              {evaluation?.suggested_version ? (
                evaluation.suggested_version
              ) : (
                <span className="italic text-text-tertiary">
                  {vi ? "Chưa có bản sửa mẫu cho bài viết này." : "Suggested revision unavailable."}
                </span>
              )}
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN (5 COLS): INTERACTIVE EXAMINER & DIAGNOSTICS */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          {/* Tab Switcher inside Right Panel */}
          <div className="grid grid-cols-2 rounded-xl bg-surface-subtle p-1 border border-border">
            <button
              type="button"
              onClick={() => setRightTab("assessment")}
              className={`py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                rightTab === "assessment"
                  ? "bg-surface text-primary shadow-2xs"
                  : "text-text-secondary hover:text-text-primary"
              }`}
            >
              {vi ? `Đánh giá & Sửa lỗi (${errors.length})` : `Assessment & Fixes (${errors.length})`}
            </button>
            <button
              type="button"
              onClick={() => setRightTab("criteria")}
              className={`py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                rightTab === "criteria"
                  ? "bg-surface text-primary shadow-2xs"
                  : "text-text-secondary hover:text-text-primary"
              }`}
            >
              {vi ? "6 Tiêu chí & Lời khuyên" : "Rubric & Insights"}
            </button>
          </div>

          {rightTab === "assessment" ? (
            <div className="space-y-5">
              {/* 1. AI / Teacher Task Assessment */}
              <WritingTaskAssessmentView
                assessment={activeAssessment}
                policy={activePolicy}
                source={activeSource}
              />

              {/* Fallback AI feedback if task_assessment is absent */}
              {!activeAssessment && (evaluation?.score_reason || evaluation?.overall_feedback) && (
                <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4 text-sm text-text-primary space-y-1">
                  <span className="text-xs font-bold uppercase tracking-wider text-primary block">
                    {vi ? "Đánh giá AI" : "AI Assessment"}
                  </span>
                  <p className="leading-relaxed whitespace-pre-wrap">
                    {evaluation?.score_reason || evaluation?.overall_feedback}
                  </p>
                </div>
              )}

              {/* 2. Corrections List */}
              {errors.length > 0 ? (
                <div className={highlightedErrIdx !== null ? "ring-2 ring-primary/40 rounded-2xl transition-all" : ""}>
                  <WritingCorrections submissionId={submission.id} errors={errors} compact />
                </div>
              ) : (
                <div className="rounded-2xl border border-border bg-surface p-6 text-center space-y-1.5">
                  <h3 className="text-sm font-bold text-text-primary">
                    {vi ? "Không phát hiện lỗi sai nào!" : "No errors detected!"}
                  </h3>
                  <p className="text-xs text-text-secondary">
                    {vi
                      ? "Bài viết của bạn có độ chính xác ngữ pháp và từ vựng tốt."
                      : "Your writing shows good grammar and lexical accuracy."}
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-5">
              {/* 6 Writing Criteria Diagnostics */}
              <WritingEvaluationCard submission={submission} />

              {/* Strengths, Weaknesses, Next steps */}
              <div className="space-y-3">
                <h2 className="text-sm font-bold uppercase tracking-wider text-text-secondary">
                  {vi ? "Định hướng & Lời khuyên" : "Actionable Insights"}
                </h2>
                {insightGroups.map(({ title, tone, items }) => (
                  <div key={title} className={`rounded-2xl border p-4 shadow-2xs ${tone}`}>
                    <h3 className="text-sm font-bold text-text-primary mb-2">{title}</h3>
                    {items.length > 0 ? (
                      <ul className="space-y-1.5 pl-4 list-disc text-xs sm:text-sm text-text-secondary leading-relaxed">
                        {items.map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-xs text-text-tertiary italic">
                        {vi ? "Không có ghi chú thêm." : "No additional points."}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* TOEIC Rubric Reference (only if TOEIC) */}
      {toeic && !!evaluation?.rubric_snapshot?.bands.length && (
        <details className="rounded-2xl border border-border bg-surface p-4 text-xs text-text-secondary">
          <summary className="cursor-pointer font-semibold hover:text-text-primary transition">
            {vi ? "Xem mô tả thang điểm Rubric TOEIC nhiệm vụ này" : "View TOEIC task rubric band descriptions"}
          </summary>
          <ul className="mt-3 space-y-1.5">
            {evaluation.rubric_snapshot.bands.map((band, index) => (
              <li
                key={index}
                className={`rounded-lg p-2 ${
                  index === submission.raw_score
                    ? "bg-primary/10 font-medium text-primary"
                    : "bg-surface-subtle/40"
                }`}
              >
                <span className="font-bold mr-1.5">Band {index}:</span>
                {band}
              </li>
            ))}
          </ul>
        </details>
      )}
    </main>
  );
}
