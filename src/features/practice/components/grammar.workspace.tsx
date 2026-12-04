// Không gian luyện tập ngữ pháp tương tác toàn chiều rộng và màn hình kết quả phiên luyện tập.
"use client";

import { PracticeKeyboard } from "@/features/practice/components/practice.keyboard";
import { useState, useMemo } from "react";
import { useGrammarSession } from "@/features/practice/hooks/use.grammar.session";
import { GrammarWorkspaceHeader } from "@/features/practice/components/grammar.workspace.header";
import { GrammarQuestionStage } from "@/features/practice/components/grammar.question.stage";
import { GrammarSessionSidebar } from "@/features/practice/components/grammar.session.sidebar";
import { Button } from "@/components/button";
import {
  RotateCcw,
  CheckCircle2,
  XCircle,
  BookOpen,
  Clock,
  ArrowLeft,
  Check,
  ChevronRight,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { useNavigate } from "@/lib/navigation";
import { PracticeExitConfirmModal } from "@/features/practice/components/practice.exit-confirm.modal";
import type {
  GrammarSession,
  GrammarQuestionItem,
  GrammarSessionResult,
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

  const cleanedExplanation = cleanGrammarExplanation(
    state.checked?.explanation_vi || state.checked?.explanation,
    state.checked?.correct_answer
  );

  const checkedList = Object.values(state.checkedMap);
  const correctCount = checkedList.filter((item) => item.is_correct).length;
  const incorrectCount = checkedList.length - correctCount;

  return (
    <PracticeKeyboard
      enterMode
      features={["answers", "navigate", "check", "submit"]}
      className="w-full space-y-5"
    >
      <GrammarWorkspaceHeader
        session={session}
        currentIndex={currentIndex}
        totalQuestions={totalQuestions}
        correctCount={correctCount}
        incorrectCount={incorrectCount}
        seconds={state.seconds}
        backLabel={backLabel}
        isExitDisabled={!state.ready || state.checking || isSubmitting}
        error={state.error || exitError}
        saveError={state.saveError}
        onExitClick={handleInitiateExit}
        onRetrySave={() => void state.save().catch(() => {})}
      />

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        <GrammarQuestionStage
          currentIndex={currentIndex}
          totalQuestions={totalQuestions}
          currentQuestion={currentQuestion}
          currentAnswer={currentAnswer}
          reorderSelectedWords={reorderSelectedWords}
          checked={state.checked}
          cleanedExplanation={cleanedExplanation}
          locked={locked}
          isReady={state.ready}
          isChecking={state.checking}
          isSubmitting={isSubmitting}
          isPending={state.pending}
          onChangeAnswer={state.change}
          onSelectWord={handleSelectWord}
          onRemoveWord={handleRemoveWord}
          onResetReorder={handleResetReorder}
          onCheckAnswer={handleCheckAnswer}
          onNextOrFinish={handleNextOrFinish}
          onRetrySubmit={() => void state.submit()}
        />

        <GrammarSessionSidebar
          session={session}
          currentIndex={currentIndex}
          currentQuestion={currentQuestion}
          checkedMap={state.checkedMap}
        />
      </div>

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

  const [activeFilter, setActiveFilter] = useState<"ALL" | "WRONG" | "CORRECT">("ALL");
  const [expandedIndices, setExpandedIndices] = useState<Set<number>>(() => {
    const initial = new Set<number>();
    result.details
      .filter((d) => !d.is_correct)
      .slice(0, 3)
      .forEach((d) => initial.add(d.question_index));
    return initial;
  });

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

  const filteredQuestions = useMemo(() => {
    if (activeFilter === "WRONG") return result.details.filter((d) => !d.is_correct);
    if (activeFilter === "CORRECT") return result.details.filter((d) => d.is_correct);
    return result.details;
  }, [result.details, activeFilter]);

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
