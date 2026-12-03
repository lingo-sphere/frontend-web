/**
 * @file grammar.workspace.tsx
 * @description Không gian luyện tập ngữ pháp tương tác (Grammar Practice Session Workspace)
 */

"use client";

import { PracticeKeyboard, PracticeOptionKey } from '@/features/practice/components/practice.keyboard'


import { useState, useMemo } from "react";
import { useGrammarSession } from "@/features/practice/hooks/use.grammar.session";
import { GrammarMedia } from "@/features/practice/components/grammar.media";
import { Card, CardContent } from "@/components/card";
import { Button } from "@/components/button";
import { Badge } from "@/components/badge";
import { AnimatedTimer } from "@/components/animated.timer";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/tabs";
import { Icon } from "@/components/icon.map";
import {
  RotateCcw,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Sparkles,
  BookOpen,
  Layers,
  Award,
  Clock,
  ArrowLeft,
  Check,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  FileText,
  Zap,
  Volume2,
} from "lucide-react";
import { useNavigate } from "@/lib/navigation";
import { PracticeExitConfirmModal } from "@/features/practice/components/practice.exit-confirm.modal";
import type {
  GrammarSession,
  GrammarQuestionItem,
  GrammarSessionResult,
  GrammarSessionResultDetail,
} from "@/features/practice/types/grammar-practice";

interface GrammarWorkspaceProps {
  session: GrammarSession;
  userId?: string;
  onClose: () => void;
  onRetry: () => void;
  backLabel?: string;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function cleanGrammarExplanation(raw?: string, correctAnswer?: string): string {
  if (!raw) return "";
  let text = raw.trim();
  if (!text) return "";

  text = text.replace(
    /^(?:đáp án(?:\s+đúng)?|câu trả lời(?:\s+đúng)?|answer|correct\s+answer)\s*[:：\-]\s*/i,
    ""
  ).trim();

  if (correctAnswer) {
    const normalizedAnswer = correctAnswer.trim();
    const answerWithoutKey = normalizedAnswer.replace(/^[A-D]\s*[.):\-]\s*/i, "").trim();
    const candidates = Array.from(new Set([normalizedAnswer, answerWithoutKey].filter(Boolean)));

    for (const candidate of candidates) {
      const prefixPattern = new RegExp(`^${escapeRegExp(candidate)}(?:\\s*[.;:!?\\-–—]\\s*|\\s+$)`, "i");
      if (prefixPattern.test(text)) {
        text = text.replace(prefixPattern, "").trim();
        break;
      }
    }
  }

  return text;
}

function formatGrammarOptionAnswer(
  answer: string | undefined,
  question?: GrammarQuestionItem
): string {
  const trimmed = (answer || "").trim();
  if (!trimmed) return "(Bỏ qua)";

  if (question?.question_type === "MULTIPLE_CHOICE" && question.options?.length) {
    if (/^[A-D]\.\s+/i.test(trimmed)) return trimmed;
    const matched = question.options.find(
      (opt) => opt.key.trim().toUpperCase() === trimmed.toUpperCase()
    );
    if (matched) {
      return `${matched.key}. ${matched.text}`;
    }
  }

  return trimmed;
}

function tokenizeOrderingAnswer(answer: string, bank: string[]): string[] {
  const trimmed = answer.trim();
  if (!trimmed) return [];
  if (!bank.length) return trimmed.split(/\s+/);

  const sortedBank = [...bank]
    .map((item, idx) => ({ item: item.trim(), idx }))
    .filter((entry) => entry.item.length > 0)
    .sort((a, b) => b.item.length - a.item.length);

  const usedIndices = new Set<number>();
  const result: string[] = [];
  let cursor = trimmed;

  while (cursor.length > 0) {
    let matched: { item: string; idx: number } | undefined;
    for (const candidate of sortedBank) {
      if (usedIndices.has(candidate.idx)) continue;
      if (
        cursor === candidate.item ||
        cursor.startsWith(`${candidate.item} `)
      ) {
        matched = candidate;
        break;
      }
    }

    if (matched) {
      usedIndices.add(matched.idx);
      result.push(matched.item);
      cursor = cursor.slice(matched.item.length).trimStart();
    } else {
      const spaceIdx = cursor.indexOf(" ");
      if (spaceIdx === -1) {
        result.push(cursor);
        break;
      }
      result.push(cursor.slice(0, spaceIdx));
      cursor = cursor.slice(spaceIdx + 1).trimStart();
    }
  }

  return result;
}

export function GrammarWorkspace({
  session,
  userId,
  onClose,
  onRetry,
  backLabel,
}: GrammarWorkspaceProps) {
  const navigate = useNavigate();
  const state = useGrammarSession(session, userId);
  const {
    index: currentIndex,
    currentAnswer,
    result: sessionResult,
    submitting: isSubmitting,
  } = state;
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [exitError, setExitError] = useState("");
  const currentQuestion: GrammarQuestionItem | undefined =
    session.questions[currentIndex];
  const totalQuestions = session.total_questions;
  const checkedState = {
    isChecked: Boolean(state.checked),
    isCorrect: state.checked?.is_correct || false,
  };
  const reorderSelectedWords = useMemo(
    () => tokenizeOrderingAnswer(currentAnswer, currentQuestion?.ordering_items || []),
    [currentAnswer, currentQuestion?.ordering_items]
  );
  const locked =
    !state.ready ||
    state.checking ||
    isSubmitting ||
    state.pending ||
    checkedState.isChecked;
  const formattedTime =
    Math.floor(state.seconds / 60)
      .toString()
      .padStart(2, "0") +
    ":" +
    (state.seconds % 60).toString().padStart(2, "0");
  const handleInitiateExit = () => {
    if (sessionResult) onClose();
    else {
      state.setPaused(true);
      setShowExitConfirm(true);
    }
  };
  const handleResume = () => {
    state.setPaused(false);
    setShowExitConfirm(false);
  };
  const handleConfirmExit = async () => {
    try {
      await state.exit();
      onClose();
    } catch {
      setExitError(
        "Chưa đồng bộ được bản nháp. Hãy thử lại hoặc tiếp tục làm bài."
      );
      setShowExitConfirm(false);
      state.setPaused(false);
    }
  };
  const handleSelectWord = (word: string) =>
    state.change([...reorderSelectedWords, word].join(" "));
  const handleRemoveWord = (index: number) =>
    state.change(
      reorderSelectedWords.filter((_word, i) => i !== index).join(" ")
    );
  const handleResetReorder = () => state.change("");
  const handleCheckAnswer = () => {
    void state.check();
  };
  const handleNextOrFinish = () => {
    if (currentIndex < totalQuestions - 1) state.next();
    else void state.submit();
  };
  if (!currentQuestion)
    return (
      <p role="alert">
        Phiên không có câu hỏi. <Button onClick={onClose}>Quay lại</Button>
      </p>
    );

  // ==========================================================================
  // RENDER: KẾT QUẢ PHIÊN LUYỆN TẬP (PROMAX IN-PAGE VIEW)
  // ==========================================================================
  if (sessionResult) {
    return (
      <GrammarResultView
        session={session}
        result={sessionResult}
        formattedTime={formattedTime}
        onRetry={onRetry}
        onClose={onClose}
        backLabel={backLabel}
      />
    );
  }

  // ==========================================================================
  // RENDER: WORKSPACE ĐANG LÀM BÀI
  // ==========================================================================
  const progressPercent = Math.round(
    ((currentIndex + 1) / totalQuestions) * 100
  );

  const cleanedExplanation = cleanGrammarExplanation(
    state.checked?.explanation_vi || state.checked?.explanation,
    state.checked?.correct_answer
  );

  return (
    <PracticeKeyboard enterMode features={['answers','navigate','check','submit']} className="mx-auto max-w-4xl px-4 py-4 sm:px-6 sm:py-5 space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface/95 px-4 py-3 shadow-xs backdrop-blur-md">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            data-practice-action="exit"
            onClick={handleInitiateExit}
            disabled={!state.ready || state.checking || isSubmitting}
            className="flex items-center gap-2 text-[14px] text-text-secondary transition-colors hover:text-primary disabled:opacity-50 cursor-pointer"
          >
            <ArrowLeft size={18} />
            <span>{backLabel || "Thoát"}</span>
          </button>
          <div className="h-6 w-px bg-border shrink-0" />
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="shrink-0 rounded-full bg-primary px-2.5 py-0.5 text-xs font-bold text-white">
              {session.cefr_level}
            </span>
            <h1 className="truncate text-sm font-semibold text-text-primary sm:text-base">
              {session.topic_name_vi}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-blue-600 dark:border-blue-900 dark:bg-blue-950/40 dark:text-blue-400">
            <Clock className="h-4 w-4 shrink-0" />
            <AnimatedTimer
              seconds={state.seconds}
              showIcon={false}
              size="sm"
              isWarningThreshold={0}
              className="border-0 bg-transparent p-0 font-mono font-bold text-inherit shadow-none"
            />
          </div>
        </div>
      </header>

      {(state.error || exitError) && (
        <div
          role="alert"
          className="rounded-lg border border-red-300 bg-red-50/60 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300"
        >
          {state.error || exitError}
        </div>
      )}
      {state.saveError && (
        <div
          role="alert"
          className="rounded-lg border border-amber-300 bg-amber-50/60 p-3 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-300"
        >
          {state.saveError}{" "}
          <button
            type="button"
            className="underline font-medium"
            onClick={() => void state.save().catch(() => {})}
          >
            Đồng bộ lại
          </button>{" "}
          <button
            type="button"
            className="underline font-medium"
            onClick={() => window.location.reload()}
          >
            Tải lại phiên
          </button>
        </div>
      )}
      <Card className="overflow-hidden border border-border shadow-lg">
        {/* Progress Bar */}
        <div className="h-1.5 w-full bg-surface-subtle">
          <div
            className="h-full bg-primary transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        <CardContent data-practice-question tabIndex={-1} role="group" aria-label={`Câu ${currentIndex + 1}: ${currentQuestion.question_text_en}`} className="p-5 sm:p-7 space-y-5">
          {/* Question Meta & Question Index */}
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-primary">
              Câu {currentIndex + 1} / {totalQuestions}
            </span>
            <span className="rounded-full bg-surface-subtle px-2.5 py-0.5 text-xs font-medium text-text-secondary">
              {currentQuestion.question_type === "MULTIPLE_CHOICE" &&
                "Trắc nghiệm"}
              {currentQuestion.question_type === "FILL_BLANK" &&
                "Điền vào chỗ trống"}
              {currentQuestion.question_type === "ORDERING" && "Sắp xếp câu"}
            </span>
          </div>

          {/* Question Text */}
          <div className="space-y-2">
            <p className="text-lg font-semibold text-text-primary leading-relaxed sm:text-xl">
              {currentQuestion.question_text_en}
            </p>
            {currentQuestion.question_text_vi && (
              <p className="text-sm text-text-secondary italic">
                {currentQuestion.question_text_vi}
              </p>
            )}
          </div>

          {currentQuestion.media_id && (
            <GrammarMedia
              key={currentQuestion.media_id}
              id={currentQuestion.media_id}
            />
          )}

          {/* INTERACTION TYPES */}
          {/* 1. MULTIPLE CHOICE */}
          {currentQuestion.question_type === "MULTIPLE_CHOICE" &&
            currentQuestion.options && (
              <div className="grid gap-3 sm:grid-cols-2 pt-2">
                {currentQuestion.options.map((opt, optionIndex) => {
                  const isSelected =
                    currentAnswer.toUpperCase() === opt.key.toUpperCase();
                  return (
                    <button
                      data-practice-option={opt.key} key={opt.key}
                      type="button"
                      disabled={locked}
                      onClick={() => state.change(opt.key)}
                      className={`flex items-center gap-3.5 rounded-xl border p-4 text-left font-medium transition-all ${
                        isSelected
                          ? "border-primary bg-primary/10 text-primary shadow-sm ring-2 ring-primary/20"
                          : "border-border bg-surface-subtle hover:border-primary/40 hover:bg-surface-elevated text-text-primary"
                      }`}
                    >
                      <span
                        className={`flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                          isSelected
                            ? "bg-primary text-white"
                            : "bg-surface-elevated text-text-secondary"
                        }`}
                      >
                        {opt.key}
                      </span>
                      <span className="text-sm sm:text-base leading-snug">
                        {opt.text}
                      </span>
                      <PracticeOptionKey index={optionIndex}/>
                    </button>
                  );
                })}
              </div>
            )}

          {/* 2. FILL IN THE BLANK */}
          {currentQuestion.question_type === "FILL_BLANK" && (
            <div className="space-y-3 pt-2">
              <label className="text-xs font-medium text-text-secondary">
                Nhập câu trả lời chính xác:
              </label>
              <input
                type="text"
                disabled={locked}
                value={currentAnswer}
                onChange={(e) => state.change(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !locked && currentAnswer.trim()) {
                    handleCheckAnswer();
                  }
                }}
                placeholder="Nhập từ hoặc cụm từ..."
                className="w-full rounded-xl border border-border bg-surface-subtle px-4 py-3 text-base font-medium text-text-primary placeholder:text-text-tertiary focus:border-primary focus:bg-surface-elevated focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
          )}

          {/* 3. SENTENCE REORDERING */}
          {currentQuestion.question_type === "ORDERING" &&
            currentQuestion.ordering_items && (
              <div className="space-y-4 pt-2">
                {/* Drop area / Sentence Constructed */}
                <div className="min-h-[64px] rounded-xl border-2 border-dashed border-primary/30 bg-surface-subtle p-3 flex flex-wrap items-center gap-2">
                  {reorderSelectedWords.length === 0 ? (
                    <span className="text-sm text-text-tertiary select-none">
                      Nhấp vào các khối từ bên dưới để ghép thành câu đúng...
                    </span>
                  ) : (
                    reorderSelectedWords.map((word, idx) => (
                      <button
                        key={idx}
                        type="button"
                        disabled={locked}
                        onClick={() => handleRemoveWord(idx)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-sm font-semibold text-white shadow-sm hover:bg-primary-hover active:scale-95 transition-all"
                      >
                        <span>{word}</span>
                        <Icon name="x" size={13} className="opacity-70" />
                      </button>
                    ))
                  )}
                </div>

                {/* Word Bank */}
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-text-tertiary">
                      Ngân hàng từ:
                    </span>
                    {reorderSelectedWords.length > 0 &&
                      !checkedState.isChecked && (
                        <button
                          type="button"
                          disabled={locked}
                          onClick={handleResetReorder}
                          className="text-xs font-medium text-text-secondary hover:text-primary transition-colors"
                        >
                          Đặt lại
                        </button>
                      )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {currentQuestion.ordering_items.map((word, idx) => {
                      const timesUsed = reorderSelectedWords.filter(
                        (w) => w === word
                      ).length;
                      const timesInSource =
                        currentQuestion.ordering_items?.filter(
                          (w) => w === word
                        ).length || 1;
                      const isExhausted = timesUsed >= timesInSource;

                      return (
                        <button
                          key={idx}
                          type="button"
                          disabled={isExhausted || locked}
                          onClick={() => handleSelectWord(word)}
                          className={`rounded-lg border px-3.5 py-2 text-sm font-medium transition-all ${
                            isExhausted
                              ? "border-border bg-surface-subtle text-text-tertiary opacity-40 cursor-not-allowed"
                              : "border-border bg-surface-elevated text-text-primary shadow-sm hover:border-primary/40 hover:bg-surface-subtle active:scale-95"
                          }`}
                        >
                          {word}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

          {/* CHECK RESULT & EXPLANATION */}
          {checkedState.isChecked && state.checked && (
            <div
              className={`rounded-xl border p-4 animate-in fade-in duration-200 ${
                checkedState.isCorrect
                  ? "border-success/30 bg-success/10"
                  : "border-error/30 bg-error/10"
              }`}
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span className="text-xs sm:text-sm font-semibold text-text-secondary">
                      Đáp án đúng:
                    </span>
                    <span
                      className={`inline-flex items-center rounded-lg border bg-surface px-3 py-1 text-base sm:text-lg font-extrabold ${
                        checkedState.isCorrect
                          ? "border-success/30 text-success"
                          : "border-error/30 text-error"
                      }`}
                    >
                      {state.checked.correct_answer}
                    </span>
                  </div>
                  <p
                    className={`font-semibold text-xs sm:text-sm ${
                      checkedState.isCorrect ? "text-success" : "text-error"
                    }`}
                  >
                    {checkedState.isCorrect
                      ? "Chính xác! Làm rất tốt!"
                      : "Chưa chính xác!"}
                  </p>
                </div>

                {cleanedExplanation && (
                  <p className="text-sm leading-relaxed text-text-secondary">
                    {cleanedExplanation}
                  </p>
                )}

                {!checkedState.isCorrect && (
                  <p className="text-xs text-text-tertiary">
                    Câu sai sẽ được lưu vào Sổ tay lỗi sai khi bạn nộp cả bài.
                  </p>
                )}
              </div>
            </div>
          )}
          {/* FOOTER ACTIONS */}
          <div className="flex items-center justify-end border-t border-border pt-5">
            <div className="flex items-center gap-3">
              {!checkedState.isChecked && !state.pending ? (
                <Button
                  variant="default"
                  disabled={!currentAnswer.trim() || locked}
                  data-practice-action="check" onClick={handleCheckAnswer}
                  className="min-w-[120px]"
                >
                  {state.checking ? "Đang kiểm tra…" : "Kiểm tra"}
                </Button>
              ) : (
                <Button
                  variant="default"
                  disabled={isSubmitting || state.checking || !state.ready}
                  data-practice-action={state.pending || currentIndex === totalQuestions - 1 ? "submit" : "next"} onClick={
                    state.pending
                      ? () => void state.submit()
                      : handleNextOrFinish
                  }
                  className="min-w-[140px] gap-2"
                >
                  <span>
                    {state.pending
                      ? "Thử nộp lại"
                      : currentIndex < totalQuestions - 1
                      ? "Câu tiếp theo"
                      : "Xem kết quả"}
                  </span>
                  <Icon name="arrowRight" size={16} />
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Hộp thoại xác nhận tạm dừng & thoát phiên */}
      <PracticeExitConfirmModal
        isOpen={showExitConfirm}
        onClose={handleResume}
        onConfirmExit={handleConfirmExit}
        title="Tạm dừng bài luyện ngữ pháp?"
        description="Đồng hồ đếm thời gian đang được tạm ngưng. Bạn có chắc muốn dừng bài luyện tập ngữ pháp này?"
        savedNotice="Đáp án và thời gian được lưu để làm tiếp. Câu sai chưa được thêm vào Sổ tay lỗi sai; bạn cần mở lại phiên và nộp cả bài thành công."
      />
    </PracticeKeyboard>
  );
}

// ============================================================================
// COMPONENT: GRAMMAR RESULT VIEW (PROMAX IN-PAGE VIEW)
// ============================================================================

interface GrammarResultViewProps {
  session: GrammarSession;
  result: GrammarSessionResult;
  formattedTime: string;
  onRetry: () => void;
  onClose: () => void;
  backLabel?: string;
}

function GrammarResultView({
  session,
  result,
  formattedTime,
  onRetry,
  onClose,
  backLabel,
}: GrammarResultViewProps) {
  const navigate = useNavigate();
  const score = result.accuracy_rate ?? 0;
  const isPassed = score >= 80;
  const isGood = score >= 50 && score < 80;
  const wrongCount = result.incorrect_count + result.skipped_count;

  const [playingKey, setPlayingKey] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<"ALL" | "WRONG" | "CORRECT">("ALL");
  const [expandedIndices, setExpandedIndices] = useState<Set<number>>(() => {
    const initial = new Set<number>();
    result.details
      .filter((d) => !d.is_correct)
      .slice(0, 3)
      .forEach((d) => initial.add(d.question_index));
    return initial;
  });

  const speakText = (text?: string, key?: string) => {
    if (!text || typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = "en-US";
    utterance.rate = 0.95;
    if (key) setPlayingKey(key);
    utterance.onend = () => setPlayingKey(null);
    utterance.onerror = () => setPlayingKey(null);
    window.speechSynthesis.speak(utterance);
  };

  const scoreColor = isPassed
    ? "text-indigo-600 dark:text-indigo-400"
    : isGood
    ? "text-amber-600 dark:text-amber-400"
    : "text-rose-600 dark:text-rose-400";

  const toggleExpand = (idx: number) => {
    setExpandedIndices((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  const scrollToQuestion = (idx: number, isCorrect: boolean) => {
    if (
      (activeFilter === "WRONG" && isCorrect) ||
      (activeFilter === "CORRECT" && !isCorrect)
    ) {
      setActiveFilter("ALL");
    }
    setExpandedIndices((prev) => {
      if (prev.has(idx)) return prev;
      const next = new Set(prev);
      next.add(idx);
      return next;
    });
    window.setTimeout(() => {
      const el = document.getElementById(`grammar-result-question-${idx}`);
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 40);
  };

  const expandAll = () => {
    const all = new Set<number>();
    result.details.forEach((d) => all.add(d.question_index));
    setExpandedIndices(all);
  };

  const collapseAll = () => {
    setExpandedIndices(new Set());
  };

  const mistakesList = useMemo(
    () => result.details.filter((d) => !d.is_correct),
    [result.details]
  );

  const filteredQuestions = useMemo(() => {
    if (activeFilter === "WRONG") return result.details.filter((d) => !d.is_correct);
    if (activeFilter === "CORRECT") return result.details.filter((d) => d.is_correct);
    return result.details;
  }, [result.details, activeFilter]);

  const defaultTab = wrongCount > 0 ? "mistakes" : "all_questions";

  return (
    <main className="mx-auto max-w-[1360px] space-y-5 px-4 py-5 sm:px-6">
      {/* Top Navigation Bar (WritingResult Pattern) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onClose}
          className="flex items-center gap-1.5 text-xs sm:text-sm font-medium text-text-secondary hover:text-text-primary transition cursor-pointer"
        >
          <ArrowLeft size={16} />
          {backLabel || "Về danh sách chủ đề"}
        </button>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={onRetry}
            className="flex items-center gap-1.5 cursor-pointer"
          >
            <RotateCcw size={14} />
            Luyện lại
          </Button>
          {wrongCount > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate("/practice/mistakes")}
              className="flex items-center gap-1.5 text-warning border-warning/40 hover:bg-warning/10 cursor-pointer"
            >
              <BookOpen size={14} />
              Ôn lỗi sai (SRS)
            </Button>
          )}
          <Button
            size="sm"
            onClick={onClose}
            className="flex items-center gap-1.5 bg-primary hover:bg-primary-hover text-white shadow-xs cursor-pointer"
          >
            Hoàn tất
            <ChevronRight size={15} />
          </Button>
        </div>
      </div>

      {/* TOP SUMMARY SCORE BANNER (WritingResult Layout) */}
      <section className="w-full rounded-2xl border border-border bg-surface p-5 sm:p-6 shadow-xs flex flex-col xl:flex-row items-stretch xl:items-center justify-between gap-6">
        {/* Left Metadata & Context */}
        <div className="flex flex-col justify-center gap-2 min-w-0 flex-1">
          <div className="flex items-center">
            <span className="rounded-md bg-primary/10 px-2.5 py-0.5 text-xs font-bold text-primary uppercase tracking-wide">
              Luyện tập Ngữ pháp
            </span>
          </div>

          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-text-primary tracking-tight">
              {session.topic_name_vi || session.topic_name_en}
            </h1>
            {session.topic_name_en && session.topic_name_vi && (
              <p className="text-xs sm:text-sm text-text-secondary mt-1">
                {session.topic_name_en}
              </p>
            )}
          </div>
        </div>

        {/* Right Scoring Grid */}
        <div className="flex flex-wrap sm:flex-nowrap items-stretch gap-3 shrink-0">
          {/* Overall Score Dark Badge */}
          <div className="flex flex-col items-center justify-center rounded-xl bg-slate-900 dark:bg-slate-950 text-white px-6 py-3.5 min-w-[144px] shadow-xs">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
              Độ chính xác
            </span>
            <div className="mt-1 text-3xl sm:text-4xl font-black tracking-tight">
              {score}%
            </div>
            <span className={`mt-1 text-xs font-semibold ${isPassed ? "text-emerald-300" : isGood ? "text-amber-300" : "text-rose-300"}`}>
              {isPassed ? "Đạt yêu cầu" : isGood ? "Khá tốt" : "Cần ôn thêm"}
            </span>
          </div>

          {/* Sub-stats cards */}
          <div className="grid grid-cols-3 gap-2.5 flex-1 sm:flex-initial">
            <div className="rounded-xl bg-surface-subtle/70 border border-border/70 px-4 py-3.5 flex flex-col justify-between min-w-[116px]">
              <span className="text-xs font-bold text-text-secondary flex items-center gap-1.5">
                <CheckCircle2 size={14} className="text-indigo-500 shrink-0" />
                Đúng
              </span>
              <div className="mt-2 flex items-baseline gap-0.5">
                <span className="text-2xl sm:text-3xl font-black tracking-tight text-indigo-600 dark:text-indigo-400">
                  {result.correct_count}
                </span>
                <span className="text-sm font-semibold text-text-tertiary">/{result.total_questions}</span>
              </div>
            </div>

            <div className="rounded-xl bg-surface-subtle/70 border border-border/70 px-4 py-3.5 flex flex-col justify-between min-w-[116px]">
              <span className="text-xs font-bold text-text-secondary flex items-center gap-1.5">
                <XCircle size={14} className="text-rose-500 shrink-0" />
                Chưa đúng
              </span>
              <div className="mt-2 flex items-baseline gap-1">
                <span className="text-2xl sm:text-3xl font-black tracking-tight text-rose-600 dark:text-rose-400">
                  {wrongCount}
                </span>
                <span className="text-sm font-semibold text-text-tertiary">câu</span>
              </div>
            </div>

            <div className="rounded-xl bg-surface-subtle/70 border border-border/70 px-4 py-3.5 flex flex-col justify-between min-w-[116px]">
              <span className="text-xs font-bold text-text-secondary flex items-center gap-1.5">
                <Clock size={14} className="text-blue-500 shrink-0" />
                Thời gian
              </span>
              <div className="mt-2 text-2xl sm:text-3xl font-black tracking-tight text-text-primary font-mono">
                {formattedTime}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* All Questions Review */}
      <section className="w-full space-y-4">
          {/* Question Navigator Strip */}
          <div className="rounded-xl border border-border bg-surface p-3 space-y-2">
            <span className="text-xs font-semibold text-text-secondary">
              Danh sách câu hỏi:
            </span>
            <div className="flex flex-wrap gap-1.5">
              {result.details.map((d) => (
                <button
                  key={d.question_index}
                  type="button"
                  onClick={() => scrollToQuestion(d.question_index, d.is_correct)}
                  className={`flex h-7 w-7 items-center justify-center rounded-md text-xs font-bold transition cursor-pointer ${
                    d.is_correct
                      ? "bg-indigo-100 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300 hover:bg-indigo-200"
                      : "bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 hover:bg-rose-200"
                  }`}
                >
                  {d.question_index + 1}
                </button>
              ))}
            </div>
          </div>

          {/* Filter Pills */}
          <div className="flex items-center gap-1.5 border-b border-border/60 pb-3 text-xs">
            <button
              type="button"
              onClick={() => setActiveFilter("ALL")}
              className={`rounded-full px-3 py-1 font-semibold transition cursor-pointer ${
                activeFilter === "ALL"
                  ? "bg-primary text-white"
                  : "bg-surface-subtle text-text-secondary hover:text-text-primary"
              }`}
            >
              Tất cả ({result.total_questions})
            </button>
            <button
              type="button"
              onClick={() => setActiveFilter("WRONG")}
              className={`rounded-full px-3 py-1 font-semibold transition cursor-pointer ${
                activeFilter === "WRONG"
                  ? "bg-rose-600 text-white"
                  : "bg-surface-subtle text-text-secondary hover:text-text-primary"
              }`}
            >
              Câu sai ({wrongCount})
            </button>
            <button
              type="button"
              onClick={() => setActiveFilter("CORRECT")}
              className={`rounded-full px-3 py-1 font-semibold transition cursor-pointer ${
                activeFilter === "CORRECT"
                  ? "bg-indigo-600 text-white"
                  : "bg-surface-subtle text-text-secondary hover:text-text-primary"
              }`}
            >
              Câu đúng ({result.correct_count})
            </button>
          </div>

          {/* Questions List */}
          <div className="space-y-3">
            {filteredQuestions.map((detail) => {
              const isExpanded = expandedIndices.has(detail.question_index);
              const question = session.questions[detail.question_index];
              const qText = detail.question_text_en || question?.question_text_en || "";
              const userAnswerDisplay = formatGrammarOptionAnswer(detail.user_answer, question);
              const correctAnswerDisplay = formatGrammarOptionAnswer(detail.correct_answer, question);
              const explanation = cleanGrammarExplanation(
                detail.explanation_vi || detail.explanation,
                detail.correct_answer
              );

              return (
                <article
                  id={`grammar-result-question-${detail.question_index}`}
                  key={detail.question_index}
                  className={`scroll-mt-24 rounded-2xl border transition-all duration-200 overflow-hidden shadow-2xs ${
                    detail.is_correct
                      ? "border-indigo-200/80 dark:border-indigo-900/40 bg-surface"
                      : "border-rose-200/90 dark:border-rose-900/50 bg-surface"
                  }`}
                >
                  <div
                    onClick={() => toggleExpand(detail.question_index)}
                    className={`flex cursor-pointer items-center justify-between px-5 py-3.5 border-b ${
                      detail.is_correct
                        ? "bg-indigo-50/50 dark:bg-indigo-950/20 border-indigo-100 dark:border-indigo-900/30"
                        : "bg-rose-50/50 dark:bg-rose-950/20 border-rose-100 dark:border-rose-900/30"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-text-primary">
                        Câu {detail.question_index + 1}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      {detail.is_correct ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-100 text-indigo-800 dark:bg-indigo-900/50 dark:text-indigo-200">
                          <Check size={13} strokeWidth={3} />
                          <span>Đúng</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-800 dark:bg-rose-900/50 dark:text-rose-200">
                          <XCircle size={13} strokeWidth={2.5} />
                          <span>Chưa đúng</span>
                        </span>
                      )}
                      <span className="text-text-secondary ml-1">
                        {isExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                      </span>
                    </div>
                  </div>

                  {/* Card Body */}
                  <div className="p-5 space-y-4">
                    {/* Question Text */}
                    <div>
                      <h4 className="text-sm sm:text-base font-bold text-text-primary leading-snug">
                        {qText}
                      </h4>
                    </div>

                    {/* Answers Comparison */}
                    <div className="flex flex-wrap items-center gap-2 pt-1 text-xs sm:text-sm">
                      <span className="text-text-secondary font-medium">Đáp án của bạn:</span>
                      <span
                        className={`px-2 py-0.5 rounded font-medium ${
                          detail.is_correct
                            ? "text-indigo-700 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40"
                            : "line-through decoration-rose-400 text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40"
                        }`}
                      >
                        {userAnswerDisplay}
                      </span>
                      {!detail.is_correct && (
                        <>
                          <span className="text-text-secondary">➔</span>
                          <span className="text-text-secondary font-medium">Đáp án đúng:</span>
                          <span className="text-indigo-700 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/40 px-2 py-0.5 rounded font-bold">
                            {correctAnswerDisplay}
                          </span>
                        </>
                      )}
                    </div>

                    {/* Explanation */}
                    {explanation && (
                      <div className="rounded-xl border border-blue-200/80 dark:border-blue-900/50 bg-blue-50/50 dark:bg-blue-950/20 p-3.5 space-y-1">
                        <span className="text-xs font-bold text-blue-900 dark:text-blue-300 flex items-center gap-1.5">
                          <BookOpen size={14} className="text-blue-600 dark:text-blue-400" />
                          <span>Quy tắc ngữ pháp & Giải thích:</span>
                        </span>
                        <p className="text-xs sm:text-sm text-text-secondary leading-relaxed">
                          {explanation}
                        </p>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
      </section>
    </main>
  );
}
