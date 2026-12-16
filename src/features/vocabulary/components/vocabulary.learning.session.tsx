// Quản lý phiên học từ vựng thích ứng và tương tác đa chế độ.
"use client";

import { useState, useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { refreshGamificationAfterActivity } from "@/features/progress/utils/gamification-refresh";
import {
  X,
  Check,
  RotateCcw,
  Volume2,
  AlertTriangle,
  ArrowRight,
  Bookmark,
  BookOpen,
  CheckCircle2,
  Crown,
} from "lucide-react";
import { Card, CardContent } from "@/components/card";
import { Button } from "@/components/button";
import { ApiRequestError } from "@/lib/auth-error";
import { useAuthStore } from "@/features/auth/store/auth.store";
import { UpgradeModal } from "@/features/upgrade/components/upgrade.modal";
import {
  extractDeckQuotaError,
  normalizeIpaPronunciation,
} from "@/features/vocabulary/utils/deck.filter.utils";
import type {
  VocabularyDeck,
  LearningResult,
} from "@/features/vocabulary/types/vocabulary.learn";
import { vocabularyService } from "@/features/vocabulary/services/vocabulary.service";
import { speakWord } from "@/features/practice/lib/audio.utils";
import { resolveAudioUrl } from "@/utils/media.utils";
import { PracticeExitConfirmModal } from "@/features/practice/components/practice.exit-confirm.modal";
import { VocabularySessionHeader } from "@/features/vocabulary/components/vocabulary.session.header";
import { VocabularySessionSidebar } from "@/features/vocabulary/components/vocabulary.session.sidebar";
import { usePracticeControls } from "@/features/vocabulary/hooks/use.practice.controls";
import { getAutoAdvanceDelay } from "@/features/vocabulary/lib/practice-controls";
import { useMobilePractice } from "@/features/vocabulary/hooks/use.mobile.practice";
import { useSettings } from "@/features/settings/store/settings.store";
import { playLearningSoundEffect } from "@/lib/learning.sound.effects";
import { runBypassingNavigationGuard, useNavigationGuard } from "@/lib/navigation.guard";
import { tUi, useUiLanguage } from '@/i18n/ui.text'

interface VocabularyLearningSessionProps {
  deck?: VocabularyDeck;
  sourceType?: "DECK" | "TOPIC" | "WRONG_WORDS" | "DUE_SRS";
  sourceId?: string;
  sessionMode?: string;
  sessionType?: "LEARN_NEW" | "REVIEW";
  onComplete: (result: LearningResult) => void;
  onExit: () => void;
  onAction?: (message: string) => void;
}

interface QuestionPrompt {
  word?: string;
  part_of_speech?: string;
  ipa?: string;
  meaning_vi?: string;
  audio_url?: string;
  audio_url_us?: string;
  audio_url_uk?: string;
  examples?: Array<{ e: string; v: string }>;
  first_letter_hint?: string;
  word_length?: number;
  context_sentence_en?: string;
  context_sentence_vi?: string;
}

interface QuestionOption {
  id: string;
  text: string;
  word?: string;
  meaning_vi?: string;
}

interface FeedbackState {
  result: "CORRECT" | "NEAR_CORRECT" | "INCORRECT";
  is_correct: boolean;
  is_near_correct: boolean;
  correct_answer: string;
  meaning_vi?: string;
  message?: string;
  is_recovery?: boolean;
  is_recovered?: boolean;
}

function updateUrlSessionId(id: string | null) {
  if (typeof window === "undefined") return;
  try {
    const currentUrl = new URL(window.location.href);
    const existing = currentUrl.searchParams.get("session");
    if (id) {
      if (existing !== id) {
        currentUrl.searchParams.set("session", id);
        window.history.replaceState(
          null,
          "",
          currentUrl.pathname + currentUrl.search,
        );
      }
    } else {
      if (existing !== null) {
        currentUrl.searchParams.delete("session");
        window.history.replaceState(
          null,
          "",
          currentUrl.pathname + currentUrl.search,
        );
      }
    }
  } catch {}
}

export function VocabularyLearningSession({
  deck,
  sourceType = "DECK",
  sourceId,
  sessionMode = "SMART_ADAPTIVE",
  sessionType,
  onComplete,
  onExit,
  onAction,
}: VocabularyLearningSessionProps) {
  useUiLanguage()
  const { i18n } = useTranslation();
  const isVietnamese = i18n.language === "vi";

  const [sessionId, setSessionId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSlowLoading, setIsSlowLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedMode, setSelectedMode] = useState<string>(sessionMode);
  const [showModeMenu, setShowModeMenu] = useState(false);

  const [currentQuestion, setCurrentQuestion] = useState<{
    lexical_item_id: string;
    question_id: string;
    queue_item_id?: string;
    meaning_index: number;
    notice?: string;
    mode: string;
    prompt: QuestionPrompt;
    options?: QuestionOption[];
    progress?: {
      resolved: number;
      total: number;
      current_index?: number;
      is_relearning?: boolean;
      is_recovery?: boolean;
      unresolved_count?: number;
      recovery_total?: number;
      recovery_resolved?: number;
    };
  } | null>(null);

  const [userInput, setUserInput] = useState("");
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [isFlipped, setIsFlipped] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);

  const [resolvedCount, setResolvedCount] = useState(0);
  const [totalCount, setTotalCount] = useState(deck?.cardCount || 10);
  const [currentIndex, setCurrentIndex] = useState(1);
  const [isRelearning, setIsRelearning] = useState(false);
  const [correctStreak, setCorrectStreak] = useState(0);

  const queryClient = useQueryClient();
  const user = useAuthStore((state) => state.user);
  const userId = user?.user_id || "";

  const [isSaved, setIsSaved] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [audioNotice, setAudioNotice] = useState("");
  const [isPlayingAudio, setIsPlayingAudio] = useState<"us" | "uk" | null>(
    null,
  );

  const [initialElapsedSeconds, setInitialElapsedSeconds] = useState(0);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const pendingNavigationRef = useRef<(() => void) | null>(null);
  const [isPausing, setIsPausing] = useState(false);
  const [autoAdvance, setAutoAdvance] = useState(true);
  const sessionRoot = useRef<HTMLDivElement>(null);
  const answerInput = useRef<HTMLInputElement>(null);
  const nextRequest = useRef(false);
  const answerRequest = useRef(false);
  const pauseRequest = useRef(false);
  const isMountedRef = useRef(true);
  const [answeredCards, setAnsweredCards] = useState<
    Array<{
      question: NonNullable<typeof currentQuestion>;
      answer: string;
      feedback: FeedbackState;
    }>
  >([]);
  const [reviewIndex, setReviewIndex] = useState<number | null>(null);
  const reviewingRef = useRef(false);
  const [swipeNotice, setSwipeNotice] = useState("");
  const reviewCard = reviewIndex === null ? null : answeredCards[reviewIndex];

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const [error, setError] = useState("");
  const [initErrorState, setInitErrorState] = useState<{
    title: string;
    message: string;
    isEmptySource: boolean;
    isQuotaError?: boolean;
  } | null>(null);
  const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);
  const [retryInit, setRetryInit] = useState(0);

  const stopAudio = () => {
    audioRef.current?.pause();
    if (
      typeof window !== "undefined" &&
      typeof window.speechSynthesis !== "undefined"
    ) {
      window.speechSynthesis.cancel();
    }
    setIsPlayingAudio(null);
  };
  const revisionRef = useRef(0);
  const chainRef = useRef<Promise<unknown>>(Promise.resolve());
  const serialize = <T,>(operation: () => Promise<T>): Promise<T> => {
    const next = chainRef.current.catch(() => {}).then(operation);
    chainRef.current = next;
    return next;
  };
  const pointerKey = `vocabulary-session:${userId}:${sourceType}:${
    sourceId || deck?.id || ""
  }:${sessionMode}:${sessionType || ""}`;
  const settingsSnapshot = useSettings();
  const autoPlayAudio =
    settingsSnapshot.status === "ready" &&
    settingsSnapshot.data?.autoPlayAudio === true;
  const preferences = {
    autoPlayAudio,
    showPhonetic: true,
  };
  useEffect(() => {
    try {
      setAutoAdvance(
        localStorage.getItem("lingosphere_vocabulary_auto_advance") !== "false",
      );
    } catch {}
  }, []);
  useEffect(() => {
    if (!autoPlayAudio) {
      audioRef.current?.pause();
      if (typeof window !== "undefined" && typeof window.speechSynthesis !== "undefined") {
        window.speechSynthesis.cancel();
      }
    }
  }, [autoPlayAudio]);
  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState !== "visible") {
        audioRef.current?.pause();
        if (typeof window.speechSynthesis !== "undefined") {
          window.speechSynthesis.cancel();
        }
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);
  const draftRef = useRef({
    question_id: "",
    input: "",
    selected_option_id: null as string | null,
  });
  useEffect(() => {
    draftRef.current = {
      question_id: currentQuestion?.question_id || "",
      input: userInput,
      selected_option_id: selectedOptionId,
    };
  }, [currentQuestion?.question_id, userInput, selectedOptionId]);
  const saveState = (action: "SAVE" | "PAUSE" | "RESUME") => {
    if (!sessionId) return Promise.reject(new Error(tUi('Phiên chưa sẵn sàng')));
    const draft = { ...draftRef.current };
    return serialize(async () => {
      const result = await vocabularyService.saveLearningSession(sessionId, {
        action,
        expected_revision: revisionRef.current,
        draft,
      });
      revisionRef.current = result.revision;
      return result;
    });
  };
  useEffect(() => {
    if (!sessionId || !currentQuestion || feedback || showExitConfirm) return;
    try {
      localStorage.setItem(
        `vocabulary-draft:${userId}:${sessionId}`,
        JSON.stringify(draftRef.current),
      );
    } catch {}
    const timer = setTimeout(() => {
      void saveState("SAVE").catch(() =>
        setError(
          isVietnamese
            ? "Chưa đồng bộ bản nháp; bản sao đang ở thiết bị."
            : "Draft sync failed; copy saved on this device.",
        ),
      );
    }, 700);
    return () => clearTimeout(timer);
  }, [
    sessionId,
    currentQuestion?.question_id,
    userInput,
    selectedOptionId,
    feedback,
    showExitConfirm,
  ]);
  useEffect(() => {
    if (!sessionId) return;
    const syncVisibility = () => {
      if (!document.hidden && showExitConfirm) return;
      void saveState(document.hidden ? "PAUSE" : "RESUME").catch(() =>
        setError(
          isVietnamese
            ? "Chưa đồng bộ phiên. Hãy thử lại khi có mạng."
            : "Session sync failed. Retry when online.",
        ),
      );
    };
    const heartbeat = setInterval(() => {
      if (!document.hidden && !showExitConfirm)
        void saveState("SAVE").catch(() =>
          setError(
            isVietnamese
              ? "Phiên chưa đồng bộ; bản nháp đang ở thiết bị."
              : "Session sync failed; draft is on this device.",
          ),
        );
    }, 15000);
    document.addEventListener("visibilitychange", syncVisibility);
    return () => {
      clearInterval(heartbeat);
      document.removeEventListener("visibilitychange", syncVisibility);
    };
  }, [sessionId, showExitConfirm]);
  const handleInitiateExit = async (pendingProceed?: unknown) => {
    if (isSubmitting || isLoading || pauseRequest.current) return;
    pendingNavigationRef.current =
      typeof pendingProceed === "function" ? (pendingProceed as () => void) : null;
    pauseRequest.current = true;
    setIsPausing(true);
    try {
      await saveState("PAUSE");
      setShowExitConfirm(true);
      setError("");
    } catch {
      pendingNavigationRef.current = null;
      setError(
        isVietnamese
          ? "Không thể đồng bộ tạm dừng. Hãy thử lại."
          : "Failed to sync pause. Please retry.",
      );
    } finally {
      pauseRequest.current = false;
      setIsPausing(false);
    }
  };
  useNavigationGuard({
    active: Boolean(sessionId && currentQuestion && !isLoading && !initErrorState),
    beforeUnload: true,
    onAttemptLeave: (proceed) => {
      if (showExitConfirm) {
        pendingNavigationRef.current = proceed;
        return;
      }
      void handleInitiateExit(proceed);
    },
  });
  const handleResume = async () => {
    pendingNavigationRef.current = null;
    try {
      await saveState("RESUME");
      setShowExitConfirm(false);
      setError("");
    } catch {
      setError(
        isVietnamese
          ? "Không thể tiếp tục phiên. Hãy thử lại."
          : "Unable to resume. Please retry.",
      );
    }
  };
  const handleConfirmExit = () => {
    setShowExitConfirm(false);
    const proceed = pendingNavigationRef.current;
    pendingNavigationRef.current = null;
    if (proceed) {
      proceed();
    } else {
      runBypassingNavigationGuard(onExit);
    }
  };

  useEffect(() => {
    if (!userId) {
      setIsLoading(false);
      setError(
        isVietnamese
          ? "Hãy đăng nhập để học và lưu tiến độ."
          : "Please sign in to study and save progress.",
      );
      return;
    }

    const slowLoadingTimer = setTimeout(() => {
      setIsSlowLoading(true);
    }, 4500);

    async function initSession() {
      setIsLoading(true);
      setError("");
      setInitErrorState(null);
      try {
        const resolvedSourceId = sourceId || deck?.id;
        const currentUrl =
          typeof window !== "undefined" ? new URL(window.location.href) : null;
        const previous =
          currentUrl?.searchParams.get("session") ||
          sessionStorage.getItem(pointerKey);
        const keyName = `${pointerKey}:start-key`;
        let startKey = sessionStorage.getItem(keyName);
        if (!startKey) {
          startKey = crypto.randomUUID();
          sessionStorage.setItem(keyName, startKey);
        }

        let res: any = null;
        if (previous) {
          try {
            res = await vocabularyService.readLearningSession(previous);
            if (res?.status === "COMPLETED" || res?.summary) {
              res = null;
              sessionStorage.removeItem(pointerKey);
              sessionStorage.removeItem(keyName);
              updateUrlSessionId(null);
            }
          } catch {
            sessionStorage.removeItem(pointerKey);
            sessionStorage.removeItem(keyName);
            updateUrlSessionId(null);
            res = null;
          }
        }

        if (!res) {
          startKey = crypto.randomUUID();
          sessionStorage.setItem(keyName, startKey);
          res = await vocabularyService.startLearningSession({
            source_type: sourceType,
            source_id: resolvedSourceId,
            session_mode: sessionMode,
            session_type: sessionType,
            session_key: startKey,
          });
        }

        if (!isMountedRef.current) return;
        const activeId = res.session_id;
        sessionStorage.setItem(pointerKey, activeId);
        updateUrlSessionId(activeId);
        setSessionId(activeId);
        setTotalCount(res.total_items);
        revisionRef.current = res.revision || 0;
        setInitialElapsedSeconds(res.elapsed_seconds || 0);

        if (res.summary) {
          await handleFinishSession(activeId);
          return;
        }

        if (res.status === "PAUSED") {
          const resumed = await vocabularyService.saveLearningSession(
            activeId,
            {
              action: "RESUME",
              expected_revision: revisionRef.current,
              draft: res.draft || {},
            },
          );
          revisionRef.current = resumed.revision;
        }

        if (res.question) {
          setCurrentQuestion(res.question);
          setFeedback(res.feedback);
          setIsFlipped(Boolean(res.feedback));
          const local = JSON.parse(
            localStorage.getItem(`vocabulary-draft:${userId}:${activeId}`) ||
              "null",
          );
          const draft =
            local?.question_id === res.question.question_id ? local : res.draft;
          setUserInput(draft?.input || "");
          setSelectedOptionId(draft?.selected_option_id || null);
          setResolvedCount(
            res.feedback?.progress?.resolved ??
              res.question.progress?.resolved ??
              0,
          );
          setCurrentIndex(res.question.progress?.current_index || 1);
          setIsRelearning(Boolean(res.question.progress?.is_relearning));
        } else {
          await fetchNextQuestion(activeId);
        }
      } catch (err: unknown) {
        if (!isMountedRef.current) return;
        const quotaErr = extractDeckQuotaError(err);
        if (quotaErr) {
          const msg =
            quotaErr.message ||
            (isVietnamese
              ? "Gói Miễn phí chỉ lưu/học tối đa 3 bộ thẻ có sẵn (Hệ thống & Cộng đồng). Hãy gỡ bớt bộ đã học xong hoặc nâng cấp VIP!"
              : "Free plan allows up to 3 saved/active decks. Remove a completed deck or upgrade to VIP!");
          setError(msg);
          setInitErrorState({
            title: isVietnamese
              ? "Đạt giới hạn gói Miễn phí"
              : "Free Plan Limit Reached",
            message: msg,
            isEmptySource: false,
            isQuotaError: true,
          });
          return;
        }

        const isEmptySource =
          err instanceof ApiRequestError &&
          (err.status === 400 || err.message.includes("Không có thẻ hợp lệ"));

        if (isEmptySource) {
          const emptyCopy =
            sourceType === "DUE_SRS"
              ? {
                  title: isVietnamese
                    ? "Chưa có từ đến hạn ôn tập SRS"
                    : "All Caught Up!",
                  message: isVietnamese
                    ? "Hiện tại chưa có từ vựng nào đến hạn ôn lại. Bạn có thể học thêm từ mới trong các bộ thẻ, hệ thống sẽ tự nhắc ôn đúng lúc sắp quên."
                    : "You have no vocabulary due for review right now. Learn new words from decks and they will automatically return at the optimal SRS interval.",
                }
              : sourceType === "WRONG_WORDS"
                ? {
                    title: isVietnamese
                      ? "Chưa có từ hay sai cần ôn"
                      : "No Weak Words",
                    message: isVietnamese
                      ? "Tuyệt vời! Hiện bạn không có từ hay sai nào cần củng cố."
                      : "Great job! You currently have no active weak words to review.",
                  }
                : {
                    title: isVietnamese
                      ? "Chưa có thẻ từ vựng hợp lệ"
                      : "No Cards Available",
                    message: isVietnamese
                      ? "Bộ thẻ hoặc chủ đề này hiện chưa có thẻ từ vựng hợp lệ để bắt đầu phiên học."
                      : "This deck or topic currently has no valid cards to study.",
                  };
          setInitErrorState({ ...emptyCopy, isEmptySource: true });
          return;
        }

        const fallbackMsg =
          isVietnamese
            ? "Không thể tải phiên học. Hãy thử lại hoặc bắt đầu phiên mới."
            : "Unable to load session. Retry or start a new session.";
        setError(fallbackMsg);
        setInitErrorState({
          title: isVietnamese
            ? "Không thể tải phiên học"
            : "Unable to load session",
          message: fallbackMsg,
          isEmptySource: false,
        });
      } finally {
        if (isMountedRef.current) {
          clearTimeout(slowLoadingTimer);
          setIsLoading(false);
        }
      }
    }

    initSession();

    return () => {
      clearTimeout(slowLoadingTimer);
    };
  }, [sourceType, sourceId, deck?.id, userId, retryInit]);

  async function fetchNextQuestion(
    activeSessionId: string,
    requestedMode?: string,
    targetVocabId?: string,
  ) {
    if (
      nextRequest.current ||
      answerRequest.current ||
      pauseRequest.current ||
      reviewingRef.current
    )
      return;
    nextRequest.current = true;
    setIsLoading(true);
    try {
      const q = await serialize(() =>
        vocabularyService.getNextLearningQuestion(
          activeSessionId,
          requestedMode,
          targetVocabId,
        ),
      );
      if (!isMountedRef.current) return;
      revisionRef.current = q.revision ?? revisionRef.current;
      setError("");
      if (q.is_completed) {
        await handleFinishSession(activeSessionId);
        return;
      }

      setAudioNotice("");
      setSwipeNotice("");
      setFeedback(null);
      setUserInput("");
      setSelectedOptionId(null);
      setIsFlipped(false);
      setCurrentQuestion({
        lexical_item_id: q.lexical_item_id || "",
        question_id: q.question_id || "",
        queue_item_id: q.queue_item_id,
        meaning_index: q.meaning_index ?? 0,
        notice: q.notice,
        mode: q.mode || "FLASHCARD",
        prompt: q.prompt || {},
        options: q.options || [],
        progress: q.progress,
      });

      if (q.progress) {
        setResolvedCount(q.progress.resolved);
        setTotalCount(q.progress.total);
        if (q.progress.current_index !== undefined) {
          setCurrentIndex(q.progress.current_index);
        }
        if (q.progress.is_relearning !== undefined) {
          setIsRelearning(Boolean(q.progress.is_relearning));
        }
      }
    } catch (err: unknown) {
      if (!isMountedRef.current) return;
      sessionStorage.removeItem(pointerKey);
      updateUrlSessionId(null);
      setError(
        isVietnamese
          ? "Không thể tải câu kế tiếp. Nhấn Thử lại."
          : "Unable to load next question. Retry.",
      );
    } finally {
      nextRequest.current = false;
      if (isMountedRef.current) {
        setIsLoading(false);
      }
    }
  }

  async function handleFinishSession(activeSessionId: string) {
    try {
      const summary = await serialize(() =>
        vocabularyService.completeLearningSession(activeSessionId),
      );

      const learningResult: LearningResult = {
        totalWords: summary.total_words,
        correctAnswers: summary.correct_count,
        totalItems: summary.total_items,
        firstTryCorrectCount:
          summary.first_try_correct_count ?? summary.correct_count,
        recoveredCount: summary.recovered_count ?? 0,
        assessmentType: summary.assessment_type,
        accuracy: summary.accuracy_percent,
        skillBreakdown: summary.skill_breakdown,
        weakWords: summary.weak_words || [],
      };
      sessionStorage.removeItem(pointerKey);
      sessionStorage.removeItem(`${pointerKey}:start-key`);
      localStorage.removeItem(`vocabulary-draft:${userId}:${activeSessionId}`);
      updateUrlSessionId(null);
      onAction?.(
        isVietnamese ? `Đã hoàn thành phiên học.` : `Session completed.`,
      );
      refreshGamificationAfterActivity(queryClient);
      onComplete(learningResult);
    } catch (err: unknown) {
      console.error("Lỗi khi chốt phiên học:", err);
      setError(
        isVietnamese
          ? "Chưa chốt được kết quả. Nhấn Thử lại; tiến độ đã trả lời vẫn được lưu."
          : "Unable to finalize. Retry; submitted answers are saved.",
      );
    }
  }

  const handleSubmitAnswer = async (answerRaw: string) => {
    if (
      reviewingRef.current ||
      !sessionId ||
      !currentQuestion ||
      isSubmitting ||
      isLoading ||
      feedback ||
      answerRequest.current ||
      nextRequest.current ||
      pauseRequest.current ||
      showExitConfirm
    )
      return;

    stopAudio();
    answerRequest.current = true;
    setIsSubmitting(true);

    let shouldAutoAdvanceFlashcard = false;
    try {
      const requestStorage = `vocabulary-answer:${userId}:${sessionId}:${currentQuestion.question_id}`;
      const pending = sessionStorage.getItem(requestStorage);
      const request = pending
        ? JSON.parse(pending)
        : {
            question_id: currentQuestion.question_id,
            request_key: crypto.randomUUID(),
            answer_raw: answerRaw,
          };
      sessionStorage.setItem(requestStorage, JSON.stringify(request));
      const result = await serialize(() =>
        vocabularyService.submitLearningAnswer(sessionId, request),
      );
      if (!isMountedRef.current) return;
      revisionRef.current = result.revision;
      setError("");
      setAnsweredCards((cards) =>
        cards.some(
          (card) => card.question.question_id === currentQuestion.question_id,
        )
          ? cards
          : [
              ...cards,
              {
                question: currentQuestion,
                answer: request.answer_raw,
                feedback: result,
              },
            ],
      );

      setCorrectStreak((previous) => (result.is_correct ? previous + 1 : 0));
      if (currentQuestion.mode !== "FLASHCARD") {
        playLearningSoundEffect(result.is_correct ? "correct" : "incorrect");
      }

      if (result.progress) {
        setResolvedCount(result.progress.resolved);
        if (result.progress.is_relearning !== undefined) {
          setIsRelearning(Boolean(result.progress.is_relearning));
        }
      }

      if (currentQuestion.mode === "FLASHCARD" && autoAdvance) {
        shouldAutoAdvanceFlashcard = true;
      } else {
        setFeedback(result);
      }
    } catch (err: unknown) {
      setError(
        isVietnamese
          ? "Chưa nhận xác nhận. Nhấn trả lời để gửi lại cùng đáp án an toàn."
          : "Not confirmed. Submit again to retry the same answer safely.",
      );
      console.error("Lỗi khi nộp câu trả lời:", err);
    } finally {
      answerRequest.current = false;
      if (isMountedRef.current) setIsSubmitting(false);
    }

    if (shouldAutoAdvanceFlashcard && isMountedRef.current && sessionId) {
      void fetchNextQuestion(sessionId);
    }
  };

  useEffect(() => {
    let isMounted = true;
    async function checkSaved() {
      if (
        !currentQuestion?.lexical_item_id ||
        currentQuestion.lexical_item_id.startsWith("card:") ||
        !userId
      ) {
        setIsSaved(false);
        return;
      }
      try {
        const saved = await vocabularyService.checkVocabularySaved(
          currentQuestion.lexical_item_id,
          currentQuestion.meaning_index,
        );
        if (isMounted) {
          setIsSaved(Boolean(saved));
        }
      } catch {
        if (isMounted) setIsSaved(false);
      }
    }
    checkSaved();
    return () => {
      isMounted = false;
    };
  }, [
    currentQuestion?.lexical_item_id,
    currentQuestion?.meaning_index,
    userId,
  ]);

  const handleToggleSave = async () => {
    if (
      !currentQuestion?.lexical_item_id ||
      currentQuestion.lexical_item_id.startsWith("card:") ||
      !userId ||
      isSaving
    )
      return;
    setIsSaving(true);
    const wordText = currentQuestion.prompt.word || "";
    try {
      if (isSaved) {
        await vocabularyService.unsaveVocabulary(
          userId,
          currentQuestion.lexical_item_id,
          currentQuestion.meaning_index,
        );
        setIsSaved(false);
        onAction?.(
          isVietnamese
            ? `Đã bỏ lưu từ "${wordText}"`
            : `Removed "${wordText}" from notebook`,
        );
      } else {
        await vocabularyService.saveVocabulary(
          userId,
          currentQuestion.lexical_item_id,
          currentQuestion.meaning_index,
        );
        setIsSaved(true);
        onAction?.(
          isVietnamese
            ? `Đã lưu từ "${wordText}" vào kho từ vựng`
            : `Saved "${wordText}" to notebook`,
        );
      }
    } catch (err: unknown) {
      console.error("Lỗi khi cập nhật kho từ đã lưu:", err);
      onAction?.(
        isVietnamese
          ? "Không thể cập nhật sổ tay lúc này."
          : "Failed to update saved vocabulary.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleMarkMastered = () => {
    if (currentQuestion?.mode === "FLASHCARD")
      void handleSubmitAnswer("master");
  };

  const getModeLabel = (m: string) => {
    switch (m) {
      case "SMART_ADAPTIVE":
        return isVietnamese ? "Thích ứng thông minh" : "Smart Adaptive";
      case "FLASHCARD_ONLY":
      case "FLASHCARD":
        return isVietnamese ? "Flashcard" : "Flashcard";
      case "QUIZ_ONLY":
      case "MULTIPLE_CHOICE":
        return isVietnamese ? "Trắc nghiệm" : "Multiple Choice";
      case "TYPE_ONLY":
      case "TYPE_WORD":
        return isVietnamese ? "Gõ từ" : "Type Word";
      case "LISTEN_ONLY":
      case "LISTEN_TYPE":
        return isVietnamese ? "Nghe & Gõ" : "Listen & Type";
      case "CONTEXT_ONLY":
      case "CONTEXT":
        return isVietnamese ? "Điền ngữ cảnh" : "Context Cloze";
      case "REVERSE":
        return isVietnamese ? "Đảo chiều" : "Reverse MC";
      default:
        return m;
    }
  };

  const handleSelectMode = async (newMode: string) => {
    stopAudio();
    setSelectedMode(newMode);
    setShowModeMenu(false);

    if (sessionId && currentQuestion && !feedback) {
      await fetchNextQuestion(
        sessionId,
        newMode,
        currentQuestion.queue_item_id || currentQuestion.lexical_item_id,
      );
    }

    onAction?.(
      isVietnamese
        ? `Đã chuyển sang: ${getModeLabel(newMode)}`
        : `Switched to: ${getModeLabel(newMode)}`,
    );
  };

  const handleNext = () => {
    if (
      sessionId &&
      feedback &&
      !isLoading &&
      !isSubmitting &&
      !showExitConfirm &&
      !reviewingRef.current &&
      !pauseRequest.current
    ) {
      void fetchNextQuestion(sessionId);
    }
  };

  const previousReviewIndex =
    reviewIndex !== null
      ? reviewIndex - 1
      : answeredCards.length -
        1 -
        (answeredCards.at(-1)?.question.question_id ===
        currentQuestion?.question_id
          ? 1
          : 0);
  const navigationBlocked =
    isLoading || isSubmitting || isPausing || showExitConfirm || showModeMenu;
  const handleStudyPrevious = () => {
    if (navigationBlocked || previousReviewIndex < 0) return;
    audioRef.current?.pause();
    window.speechSynthesis?.cancel();
    reviewingRef.current = true;
    setReviewIndex(previousReviewIndex);
    setSwipeNotice("");
  };
  const handleStudyNext = () => {
    if (navigationBlocked) return;
    if (reviewIndex !== null) {
      const nextIndex = reviewIndex + 1;
      if (
        nextIndex >= answeredCards.length ||
        answeredCards[nextIndex]?.question.question_id ===
          currentQuestion?.question_id
      ) {
        reviewingRef.current = false;
        setReviewIndex(null);
      } else setReviewIndex(nextIndex);
      return;
    }
    if (feedback) handleNext();
    else
      setSwipeNotice(
        isVietnamese
          ? currentQuestion?.mode === "FLASHCARD"
            ? "Lật thẻ và chọn mức độ nhớ trước khi tiếp tục."
            : "Trả lời câu hỏi trước khi tiếp tục."
          : "Answer or rate this card before continuing.",
      );
  };
  const { isMobile, swipeHandlers } = useMobilePractice({
    root: sessionRoot,
    blocked: navigationBlocked,
    onPrevious: handleStudyPrevious,
    onNext: handleStudyNext,
  });

  const handlePlayAudio = (type: "us" | "uk" = "us") => {
    audioRef.current?.pause();
    setAudioNotice("");
    setIsPlayingAudio(type);
    const wordText = currentQuestion?.prompt?.word || "";
    const rawAudioUrl =
      type === "us"
        ? currentQuestion?.prompt?.audio_url_us ||
          currentQuestion?.prompt?.audio_url
        : currentQuestion?.prompt?.audio_url_uk ||
          (currentQuestion?.prompt?.audio_url?.includes("/uk/") ||
          currentQuestion?.prompt?.audio_url?.includes("en-UK")
            ? currentQuestion?.prompt?.audio_url
            : undefined);

    const fallbackAndAutoGenerate = () => {
      const lexicalItemId = currentQuestion?.lexical_item_id;
      if (!wordText && !lexicalItemId) {
        setIsPlayingAudio(null);
        setAudioNotice(
          isVietnamese
            ? "Không phát được audio. Hãy thử lại hoặc đổi chế độ học."
            : "Audio unavailable. Retry or switch mode.",
        );
        return;
      }
      if (wordText) {
        speakWord(wordText, 0.9, type === "uk" ? "en-GB" : "en-US");
      }

      const levelMatch = rawAudioUrl?.match(/\/(A1|A2|B1|B2|C1|C2)\//i);
      const cefrLevel = levelMatch
        ? levelMatch[1].toUpperCase()
        : (currentQuestion?.prompt as any)?.cefr_level || "B1";

      vocabularyService
        .autoGenerateAudio({
          lexical_item_id: lexicalItemId,
          word: wordText || undefined,
          accent: type,
          cefr_level: cefrLevel,
        })
        .then((res) => {
          if (res.success && currentQuestion?.prompt) {
            if (res.audio_url_us) {
              currentQuestion.prompt.audio_url_us = res.audio_url_us;
            }
            if (res.audio_url_uk) {
              currentQuestion.prompt.audio_url_uk = res.audio_url_uk;
            }
            const targetUrl =
              type === "us" ? res.audio_url_us : res.audio_url_uk;
            if (targetUrl) {
              if (type === "us") {
                currentQuestion.prompt.audio_url = res.audio_url_us;
              } else {
                currentQuestion.prompt.audio_url = res.audio_url_uk;
              }
              setIsPlayingAudio(type);
              const genAudio = new Audio(resolveAudioUrl(targetUrl));
              audioRef.current = genAudio;
              genAudio.onended = () => setIsPlayingAudio(null);
              genAudio.play().catch(() => {});
              return;
            }
          }
          if (!wordText) {
            setIsPlayingAudio(null);
            setAudioNotice(
              isVietnamese
                ? "Không phát được audio. Hãy thử lại hoặc đổi chế độ học."
                : "Audio unavailable. Retry or switch mode.",
            );
          }
        })
        .catch(() => {
          if (!wordText) {
            setIsPlayingAudio(null);
            setAudioNotice(
              isVietnamese
                ? "Không phát được audio. Hãy thử lại hoặc đổi chế độ học."
                : "Audio unavailable. Retry or switch mode.",
            );
          }
        });
    };

    if (rawAudioUrl) {
      const resolved = resolveAudioUrl(rawAudioUrl);
      if (resolved) {
        const audio = new Audio(resolved);
        audioRef.current = audio;
        let hasFailed = false;
        audio.onerror = () => {
          if (!hasFailed) {
            hasFailed = true;
            fallbackAndAutoGenerate();
          }
        };
        audio.play().catch((error: DOMException) => {
          if (error.name === "NotAllowedError") {
            setIsPlayingAudio(null);
            setAudioNotice(
              isVietnamese
                ? "Trình duyệt chặn tự phát. Nhấn nút loa để nghe."
                : "Autoplay is blocked. Press the speaker button.",
            );
            return;
          }
          if (!hasFailed) {
            hasFailed = true;
            fallbackAndAutoGenerate();
          }
        });
      } else {
        fallbackAndAutoGenerate();
      }
    } else {
      fallbackAndAutoGenerate();
    }

    setTimeout(() => setIsPlayingAudio(null), 1200);
  };

  const getInputFeedbackClass = () => {
    if (!feedback)
      return "border-border focus:border-primary text-text-primary";
    if (feedback.result === "CORRECT")
      return "border-indigo-500 bg-indigo-500/10 text-indigo-800 dark:text-indigo-200";
    if (feedback.result === "NEAR_CORRECT")
      return "border-amber-500 bg-amber-500/10 text-amber-800 dark:text-amber-200";
    return "border-rose-500 bg-rose-500/10 text-rose-800 dark:text-rose-200";
  };

  const displayCardNumber = Math.min(Math.max(1, currentIndex), totalCount);
  const progressPercent =
    totalCount > 0
      ? Math.min(100, Math.round((displayCardNumber / totalCount) * 100))
      : 0;

  useEffect(
    () => () => {
      audioRef.current?.pause();
      if (typeof window.speechSynthesis !== "undefined")
        window.speechSynthesis.cancel();
    },
    [currentQuestion?.question_id],
  );
  const lastAutoPlayedKeyRef = useRef<string | null>(null);
  useEffect(() => {
    const shouldAutoPlay =
      currentQuestion?.mode === "FLASHCARD" ||
      currentQuestion?.mode === "MULTIPLE_CHOICE" ||
      currentQuestion?.mode === "LISTEN_TYPE";
    if (
      !currentQuestion ||
      !shouldAutoPlay ||
      feedback ||
      reviewIndex !== null ||
      !preferences.autoPlayAudio ||
      (typeof document !== "undefined" && document.visibilityState !== "visible")
    )
      return;
    const autoPlayKey = `${currentQuestion.question_id || currentQuestion.lexical_item_id}:${currentQuestion.mode}`;
    if (lastAutoPlayedKeyRef.current === autoPlayKey) return;
    lastAutoPlayedKeyRef.current = autoPlayKey;
    const timer = setTimeout(() => handlePlayAudio("us"), 150);
    return () => clearTimeout(timer);
  }, [currentQuestion?.question_id, currentQuestion?.mode, preferences.autoPlayAudio, reviewIndex]);

  usePracticeControls({
    root: sessionRoot,
    questionId: currentQuestion?.question_id,
    mode: currentQuestion?.mode || "",
    flipped: isFlipped,
    feedback: !!feedback,
    result: feedback?.result,
    optionIds: (currentQuestion?.options || []).map((option) => option.id),
    busy: isLoading || isSubmitting || !sessionId || !currentQuestion,
    paused:
      showExitConfirm || isPausing || showModeMenu || reviewIndex !== null,
    autoAdvance,
    error: !!error,
    onNext: handleNext,
    onFlip: () => setIsFlipped((value) => !value),
    onAnswer: (answer) => {
      if (currentQuestion?.mode !== "FLASHCARD") setSelectedOptionId(answer);
      void handleSubmitAnswer(answer);
    },
  });

  useEffect(() => {
    if (
      isMobile ||
      reviewIndex !== null ||
      isLoading ||
      feedback ||
      showExitConfirm ||
      isPausing
    )
      return;
    const frame = requestAnimationFrame(() =>
      answerInput.current?.focus({ preventScroll: true }),
    );
    return () => cancelAnimationFrame(frame);
  }, [
    currentQuestion?.question_id,
    isLoading,
    feedback,
    showExitConfirm,
    isPausing,
    isMobile,
    reviewIndex,
  ]);

  useEffect(() => {
    if (!isMobile) return;
    const frame = requestAnimationFrame(() => {
      const root = sessionRoot.current;
      if (feedback && reviewIndex === null) {
        root
          ?.querySelector(".vocabulary-study-feedback")
          ?.scrollIntoView({ block: "nearest" });
      } else {
        root?.querySelector(".vocabulary-study-scroll")?.scrollTo({ top: 0 });
        root?.querySelector(".vocabulary-flip-back")?.scrollTo({ top: 0 });
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [isMobile, feedback, reviewIndex, currentQuestion?.question_id]);

  if (isLoading && !currentQuestion) {
    return (
      <div
        ref={sessionRoot}
        className="vocabulary-study-shell flex h-96 flex-col items-center justify-center gap-4 text-center px-4"
      >
        <div className="h-10 w-10 animate-spin rounded-full border-4 border-primary border-t-transparent" />
        <div className="space-y-1">
          <p className="text-[14px] font-semibold text-text-primary">
            {isVietnamese
              ? "Đang chuẩn bị câu hỏi thích ứng..."
              : "Preparing adaptive question..."}
          </p>
          {isSlowLoading && (
            <p className="text-[12px] text-text-tertiary max-w-sm">
              {isVietnamese
                ? "Quá trình tải đang mất nhiều thời gian hơn bình thường. Bạn có thể bắt đầu phiên học mới ngay."
                : "Loading is taking longer than usual. You can start a fresh session."}
            </p>
          )}
        </div>
        {isSlowLoading && (
          <div className="flex items-center gap-2 pt-1">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                sessionStorage.removeItem(pointerKey);
                sessionStorage.removeItem(`${pointerKey}:start-key`);
                updateUrlSessionId(null);
                setRetryInit((n) => n + 1);
              }}
              className="text-xs"
            >
              {isVietnamese ? "Bắt đầu phiên mới" : "Start Fresh Session"}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={onExit}
              className="text-xs"
            >
              {isVietnamese ? "Quay lại" : "Back"}
            </Button>
          </div>
        )}
      </div>
    );
  }

  if (!currentQuestion) {
    if (initErrorState?.isEmptySource) {
      const isPositiveEmpty =
        sourceType === "DUE_SRS" || sourceType === "WRONG_WORDS";
      return (
        <div
          ref={sessionRoot}
          className="vocabulary-study-shell flex min-h-[60vh] items-center justify-center px-4 py-10"
        >
          <div className="w-full max-w-md rounded-3xl border border-border/85 bg-card p-7 text-center shadow-sm space-y-4">
            <div
              className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl ${
                isPositiveEmpty
                  ? "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400"
                  : "bg-primary/10 text-primary"
              }`}
            >
              {isPositiveEmpty ? (
                <CheckCircle2 size={28} />
              ) : (
                <BookOpen size={28} />
              )}
            </div>
            <div className="space-y-1.5">
              <h2 className="text-lg font-black text-text-primary">
                {initErrorState.title}
              </h2>
              <p className="text-sm leading-relaxed text-text-secondary">
                {initErrorState.message}
              </p>
            </div>
            <Button
              onClick={onExit}
              className="w-full rounded-xl bg-primary font-bold text-white hover:bg-primary-hover"
            >
              {isVietnamese ? "Quay lại" : "Go Back"}
            </Button>
          </div>
        </div>
      );
    }

    if (initErrorState?.isQuotaError) {
      return (
        <div
          ref={sessionRoot}
          className="vocabulary-study-shell flex min-h-[60vh] items-center justify-center px-4 py-10"
        >
          <div className="w-full max-w-md rounded-3xl border border-amber-300/60 bg-card p-7 text-center shadow-sm space-y-4 dark:border-amber-500/30">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
              <Crown size={28} />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-lg font-black text-text-primary">
                {initErrorState.title}
              </h2>
              <p className="text-sm leading-relaxed text-text-secondary">
                {initErrorState.message}
              </p>
            </div>
            <div className="flex flex-col gap-2.5 pt-1 sm:flex-row">
              <Button
                variant="outline"
                onClick={onExit}
                className="flex-1 rounded-xl"
              >
                {isVietnamese ? "Quay lại" : "Go Back"}
              </Button>
              <Button
                onClick={() => setUpgradeModalOpen(true)}
                className="flex-1 gap-1.5 rounded-xl bg-zinc-900 font-bold text-amber-300 hover:bg-zinc-800 dark:bg-amber-500/20 dark:text-amber-300"
              >
                <Crown size={15} />
                <span>{isVietnamese ? "Nâng cấp VIP" : "Upgrade VIP"}</span>
              </Button>
            </div>
          </div>
          <UpgradeModal
            open={upgradeModalOpen}
            onOpenChange={setUpgradeModalOpen}
          />
        </div>
      );
    }

    return (
      <div
        ref={sessionRoot}
        role="alert"
        className="vocabulary-study-shell flex min-h-[55vh] items-center justify-center px-4 py-10"
      >
        <div className="w-full max-w-md rounded-3xl border border-border/85 bg-card p-7 text-center shadow-sm space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-500/12 text-rose-600 dark:text-rose-400">
            <AlertTriangle size={24} />
          </div>
          <div className="space-y-1.5">
            <h2 className="text-base font-extrabold text-text-primary">
              {initErrorState?.title ||
                (isVietnamese
                  ? "Chưa thể tải phiên học"
                  : "Unable to load session")}
            </h2>
            <p className="text-sm leading-relaxed text-text-secondary">
              {initErrorState?.message ||
                error ||
                (isVietnamese
                  ? "Chưa có câu hỏi để hiển thị."
                  : "No question available.")}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <Button onClick={() => setRetryInit((n) => n + 1)}>
              {isVietnamese ? "Thử lại" : "Retry"}
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                sessionStorage.removeItem(pointerKey);
                sessionStorage.removeItem(`${pointerKey}:start-key`);
                updateUrlSessionId(null);
                setRetryInit((n) => n + 1);
              }}
            >
              {isVietnamese ? "Bắt đầu phiên mới" : "Start Fresh Session"}
            </Button>
            <Button variant="outline" onClick={onExit}>
              {isVietnamese ? "Quay lại" : "Back"}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const { mode, prompt, options = [] } = currentQuestion;
  const posLabel =
    prompt.part_of_speech || (isVietnamese ? "Từ vựng" : "Vocabulary");
  const cleanPromptIpa = normalizeIpaPronunciation(prompt.ipa, prompt.word);
  const reviewCleanIpa = reviewCard
    ? normalizeIpaPronunciation(
        reviewCard.question.prompt.ipa,
        reviewCard.question.prompt.word,
      )
    : "";
  const canBookmarkCurrentWord =
    Boolean(currentQuestion.lexical_item_id) &&
    !currentQuestion.lexical_item_id.startsWith("card:") &&
    (Boolean(feedback) ||
      mode === "FLASHCARD" ||
      mode === "MULTIPLE_CHOICE");

  const answeredSummaries = answeredCards.map((card) => ({
    questionId: card.question.question_id,
    word: card.question.prompt.word || card.feedback.correct_answer,
    meaningVi: card.question.prompt.meaning_vi || card.feedback.meaning_vi,
    isCorrect: card.feedback.is_correct,
  }));

  const handleToggleAutoAdvance = (checked: boolean) => {
    setAutoAdvance(checked);
    try {
      localStorage.setItem(
        "lingosphere_vocabulary_auto_advance",
        String(checked),
      );
    } catch {
      return;
    }
  };

  const handleOpenReviewCard = (targetIndex: number) => {
    if (navigationBlocked) return;
    audioRef.current?.pause();
    window.speechSynthesis?.cancel();
    reviewingRef.current = true;
    setReviewIndex(targetIndex);
    setSwipeNotice("");
  };

  return (
    <div
      ref={sessionRoot}
      data-testid="vocabulary-session"
      aria-busy={isLoading || isSubmitting}
      className="vocabulary-study-shell w-full space-y-5 px-4 py-5 sm:px-6 lg:px-8"
    >
      <VocabularySessionHeader
        deckTitle={deck?.title}
        mode={mode}
        modeLabel={getModeLabel(mode)}
        selectedMode={selectedMode}
        showModeMenu={showModeMenu}
        displayCardNumber={displayCardNumber}
        totalCount={totalCount}
        resolvedCount={resolvedCount}
        progressPercent={progressPercent}
        isRelearning={isRelearning}
        initialElapsedSeconds={initialElapsedSeconds}
        isTimerRunning={Boolean(sessionId) && !showExitConfirm}
        autoAdvance={autoAdvance}
        isModeDisabled={reviewIndex !== null || isLoading || isSubmitting}
        isVietnamese={isVietnamese}
        error={error}
        audioNotice={audioNotice}
        questionNotice={currentQuestion.notice}
        onInitiateExit={handleInitiateExit}
        onToggleModeMenu={() => setShowModeMenu((prev) => !prev)}
        onCloseModeMenu={() => setShowModeMenu(false)}
        onSelectMode={(nextMode) => void handleSelectMode(nextMode)}
        onToggleAutoAdvance={handleToggleAutoAdvance}
        onRetryError={() => {
          if (feedback && sessionId) void fetchNextQuestion(sessionId);
          else setRetryInit((n) => n + 1);
        }}
      />

      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        <div
          className="vocabulary-study-scroll lg:col-span-8"
          {...swipeHandlers}
        >
        {isRelearning && !reviewCard && (
          <div className="vocabulary-study-recovery mb-5 rounded-2xl border border-amber-500/30 bg-gradient-to-r from-amber-500/15 via-amber-500/5 to-transparent p-4 sm:p-5 flex items-center justify-between shadow-sm animate-in fade-in slide-in-from-top-2 duration-300">
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-500 text-white font-black shadow-md shadow-amber-500/25">
                <RotateCcw size={20} className="animate-spin-slow" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-extrabold text-text-primary tracking-tight">
                    {isVietnamese
                      ? "Chặng Phục Hồi Lỗi Sai"
                      : "Mistake Recovery Round"}
                  </h3>
                  <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10px] font-black uppercase text-amber-700 dark:text-amber-300 tracking-wider">
                    {isVietnamese ? "Thử thách lại" : "Active Re-test"}
                  </span>
                </div>
                <p className="text-xs text-text-secondary mt-0.5">
                  {isVietnamese
                    ? "Vượt qua các câu hỏi để hoàn tất phiên và củng cố từ vựng"
                    : "Solve questions to master these words and complete the session"}
                </p>
              </div>
            </div>
            <div className="hidden sm:flex flex-col items-end">
              <span className="text-xs font-bold text-amber-700 dark:text-amber-300">
                {isVietnamese ? "Còn lại" : "Remaining"}:{" "}
                {currentQuestion?.progress?.unresolved_count ?? 1}{" "}
                {isVietnamese ? "từ" : "words"}
              </span>
              <span className="text-[11px] text-text-tertiary mt-0.5">
                {isVietnamese
                  ? "Cần đạt kết quả chính xác"
                  : "Accuracy required"}
              </span>
            </div>
          </div>
        )}

        {reviewCard ? (
          <section
            className="vocabulary-study-review space-y-5 rounded-[24px] border border-border/85 bg-card p-6 shadow-sm sm:p-7"
            aria-label={isVietnamese ? "Thẻ đã học" : "Previously studied card"}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center rounded-full border border-indigo-200/80 bg-indigo-50 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-indigo-700 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-300">
                {isVietnamese
                  ? "ĐANG XEM LẠI · ĐÃ LƯU KẾT QUẢ"
                  : "REVIEW · RESULT ALREADY SAVED"}
              </span>
              <button
                type="button"
                onClick={() => {
                  reviewingRef.current = false;
                  setReviewIndex(null);
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#232DC4] to-[#4f46e5] px-4 text-xs font-extrabold text-white shadow-sm hover:brightness-105 cursor-pointer"
              >
                {isVietnamese
                  ? "Trở về câu đang học"
                  : "Return to current question"}
              </button>
            </div>
            <div className="rounded-2xl border border-border/75 bg-surface-subtle/45 p-5 space-y-1.5">
              <h2 className="text-2xl font-black tracking-tight text-text-primary">
                {reviewCard.question.prompt.word ||
                  reviewCard.feedback.correct_answer}
              </h2>
              {reviewCleanIpa && (
                <p className="font-mono text-sm text-text-secondary">
                  /{reviewCleanIpa}/
                </p>
              )}
              <p className="text-base font-semibold text-primary">
                {reviewCard.question.prompt.meaning_vi ||
                  reviewCard.feedback.meaning_vi}
              </p>
            </div>
            {reviewCard.question.prompt.examples?.map((example, index) => (
              <blockquote
                key={index}
                className="rounded-2xl border border-border/70 bg-surface-subtle/35 p-4"
              >
                <p className="text-sm font-medium italic text-text-primary">
                  {example.e}
                </p>
                <p className="mt-1 text-xs text-text-secondary">{example.v}</p>
              </blockquote>
            ))}
            <p className="text-sm text-text-secondary">
              {isVietnamese ? "Bạn đã chọn: " : "Your answer: "}
              <strong className="text-text-primary">
                {reviewCard.question.options?.find(
                  (option) => option.id === reviewCard.answer,
                )?.text ||
                  (
                    {
                      again: isVietnamese ? "Học lại" : "Again",
                      hard: isVietnamese ? "Khó" : "Hard",
                      good: isVietnamese ? "Tốt" : "Good",
                      easy: isVietnamese ? "Dễ" : "Easy",
                      master: isVietnamese ? "Thành thạo" : "Mastered",
                    } as Record<string, string>
                  )[reviewCard.answer] ||
                  reviewCard.answer}
              </strong>
              {reviewCard.question.mode !== "FLASHCARD" && (
                <span>
                  {" "}
                  ·{" "}
                  {reviewCard.feedback.is_correct
                    ? isVietnamese
                      ? "Chính xác"
                      : "Correct"
                    : isVietnamese
                      ? "Cần ôn lại"
                      : "Needs review"}
                </span>
              )}
            </p>
          </section>
        ) : (
          <Card className="vocabulary-study-card dashboard-card overflow-hidden rounded-[26px] border border-border/85 bg-card shadow-md">
            <div className="h-1 w-full bg-gradient-to-r from-[#232DC4] via-[#4f46e5] to-[#7c3aed]" />
            <CardContent className="vocabulary-study-content p-6 sm:p-8">
              {mode === "FLASHCARD" && (
                <div className="vocabulary-flashcard flex flex-col items-center">
                  <div
                    key={currentQuestion.question_id}
                    className="vocabulary-flip-area relative mb-6 h-[260px] w-full cursor-pointer perspective-1000 sm:h-[300px]"
                    onClick={() => {
                      if (!feedback && !isSubmitting && !isLoading)
                        setIsFlipped(!isFlipped);
                    }}
                  >
                    <div
                      className={`relative h-full w-full transition-transform duration-500 ${
                        isFlipped ? "rotate-y-180" : ""
                      }`}
                      style={{
                        transformStyle: "preserve-3d",
                        transform: isFlipped
                          ? "rotateY(180deg)"
                          : "rotateY(0deg)",
                      }}
                    >
                      <div
                        className="vocabulary-flip-front absolute inset-0 flex flex-col items-center justify-center rounded-2xl border-2 border-primary/30 bg-gradient-to-br from-primary/5 to-primary/10 p-6 shadow-sm"
                        aria-hidden={isFlipped}
                        inert={isFlipped}
                        style={{ backfaceVisibility: "hidden" }}
                      >
                        <span className="mb-2.5 rounded-full bg-primary/15 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-primary">
                          {posLabel}
                        </span>
                        <h2 className="text-[36px] font-extrabold text-text-primary sm:text-[42px]">
                          {prompt.word}
                        </h2>
                        {preferences.showPhonetic && cleanPromptIpa && (
                          <p className="mt-2 font-mono text-[16px] text-text-secondary">
                            /{cleanPromptIpa}/
                          </p>
                        )}

                        <div className="mt-4 flex items-center gap-2.5 sm:gap-3">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handlePlayAudio("us");
                            }}
                            className={`flex items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-[13px] font-semibold transition active:scale-95 cursor-pointer ${
                              isPlayingAudio === "us"
                                ? "border-primary bg-primary text-white shadow-xs"
                                : "border-border bg-surface-subtle text-text-primary hover:bg-surface-hover hover:border-text-tertiary"
                            }`}
                            title={
                              isVietnamese
                                ? "Phát âm tiếng Anh - Mỹ (en-US)"
                                : "Play en-US pronunciation"
                            }
                          >
                            <Volume2
                              size={16}
                              className={
                                isPlayingAudio === "us" ? "animate-pulse" : ""
                              }
                            />
                            <span>en-US</span>
                          </button>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handlePlayAudio("uk");
                            }}
                            className={`flex items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-[13px] font-semibold transition active:scale-95 cursor-pointer ${
                              isPlayingAudio === "uk"
                                ? "border-primary bg-primary text-white shadow-xs"
                                : "border-border bg-surface-subtle text-text-primary hover:bg-surface-hover hover:border-text-tertiary"
                            }`}
                            title={
                              isVietnamese
                                ? "Phát âm tiếng Anh - Anh (en-UK)"
                                : "Play en-UK pronunciation"
                            }
                          >
                            <Volume2
                              size={16}
                              className={
                                isPlayingAudio === "uk" ? "animate-pulse" : ""
                              }
                            />
                            <span>en-UK</span>
                          </button>
                        </div>
                        <button
                          type="button"
                          disabled={isSubmitting || isLoading || !!feedback}
                          aria-keyshortcuts="Space Enter"
                          onClick={(event) => {
                            event.stopPropagation();
                            setIsFlipped((value) => !value);
                          }}
                          className="mt-5 rounded px-2 py-1 text-[11px] font-medium text-text-tertiary hover:text-primary focus-visible:outline-2 focus-visible:outline-primary"
                        >
                          {isMobile
                            ? isVietnamese
                              ? "Chạm để lật thẻ"
                              : "Tap to flip"
                            : isVietnamese
                              ? "Lật thẻ · Space / Enter"
                              : "Flip card · Space / Enter"}
                        </button>
                      </div>

                      <div
                        className="vocabulary-flip-back absolute inset-0 flex flex-col items-center justify-center rounded-2xl border-2 border-primary bg-surface p-6 shadow-sm"
                        aria-hidden={!isFlipped}
                        style={{
                          backfaceVisibility: "hidden",
                          transform: "rotateY(180deg)",
                        }}
                      >
                        <span className="mb-2.5 rounded-full bg-primary/15 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-primary">
                          {posLabel}
                        </span>
                        <h2 className="text-[26px] font-extrabold text-primary sm:text-[30px] text-center">
                          {prompt.meaning_vi}
                        </h2>
                        <div className="mt-2 flex flex-wrap items-center justify-center gap-2 text-sm text-text-secondary">
                          <span className="font-bold text-text-primary">
                            {prompt.word}
                          </span>
                          {preferences.showPhonetic && cleanPromptIpa && (
                            <span className="font-mono text-[13px] text-text-tertiary">
                              /{cleanPromptIpa}/
                            </span>
                          )}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handlePlayAudio("us");
                            }}
                            aria-label={
                              isVietnamese ? "Phát âm từ này" : "Play audio"
                            }
                            className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-primary/25 bg-primary/10 text-primary transition hover:bg-primary/20 cursor-pointer"
                          >
                            <Volume2
                              size={14}
                              className={
                                isPlayingAudio ? "animate-pulse" : ""
                              }
                            />
                          </button>
                        </div>
                        {prompt.examples && prompt.examples.length > 0 && (
                          <div className="mt-4 max-w-full text-center rounded-xl bg-surface-subtle p-3">
                            <p className="text-[13px] italic text-text-primary">
                              {prompt.examples[0].e}
                            </p>
                            <p className="mt-1 text-[12px] text-text-secondary">
                              {prompt.examples[0].v}
                            </p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {!feedback ? (
                    <div className="w-full flex flex-col gap-3.5">
                      <div className="grid w-full grid-cols-4 gap-2.5 sm:gap-3">
                        <button
                          type="button"
                          aria-keyshortcuts="1"
                          disabled={isSubmitting || isLoading}
                          onClick={() => handleSubmitAnswer("again")}
                          className="flex h-[68px] sm:h-[72px] flex-col items-center justify-center rounded-2xl border-2 border-rose-300 bg-rose-50/90 text-rose-800 shadow-xs transition hover:bg-rose-100 hover:border-rose-400 active:scale-95 disabled:opacity-50 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200 cursor-pointer"
                        >
                          <span className="text-[14px] sm:text-[15px] font-extrabold uppercase tracking-wide">
                            {isVietnamese ? "Học lại" : "Again"}{" "}
                            <kbd className="ml-1 text-[10px] opacity-70">1</kbd>
                          </span>
                          <span className="mt-0.5 text-[11px] sm:text-[12px] font-semibold text-rose-600/90 dark:text-rose-300/80">
                            {isVietnamese ? "10 phút" : "10 mins"}
                          </span>
                        </button>

                        <button
                          type="button"
                          aria-keyshortcuts="2"
                          disabled={isSubmitting || isLoading}
                          onClick={() => handleSubmitAnswer("hard")}
                          className="flex h-[68px] sm:h-[72px] flex-col items-center justify-center rounded-2xl border-2 border-amber-300 bg-amber-50/90 text-amber-800 shadow-xs transition hover:bg-amber-100 hover:border-amber-400 active:scale-95 disabled:opacity-50 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200 cursor-pointer"
                        >
                          <span className="text-[14px] sm:text-[15px] font-extrabold uppercase tracking-wide">
                            {isVietnamese ? "Khó" : "Hard"}{" "}
                            <kbd className="ml-1 text-[10px] opacity-70">2</kbd>
                          </span>
                          <span className="mt-0.5 text-[11px] sm:text-[12px] font-semibold text-amber-600/90 dark:text-amber-300/80">
                            {isVietnamese ? "1-3 ngày" : "1-3 days"}
                          </span>
                        </button>

                        <button
                          type="button"
                          aria-keyshortcuts="3"
                          disabled={isSubmitting || isLoading}
                          onClick={() => handleSubmitAnswer("good")}
                          className="flex h-[68px] sm:h-[72px] flex-col items-center justify-center rounded-2xl border-2 border-indigo-300 bg-indigo-50/90 text-indigo-800 shadow-xs transition hover:bg-indigo-100 hover:border-indigo-400 active:scale-95 disabled:opacity-50 dark:border-indigo-900/60 dark:bg-indigo-950/40 dark:text-indigo-200 cursor-pointer"
                        >
                          <span className="text-[14px] sm:text-[15px] font-extrabold uppercase tracking-wide">
                            {isVietnamese ? "Tốt" : "Good"}{" "}
                            <kbd className="ml-1 text-[10px] opacity-70">3</kbd>
                          </span>
                          <span className="mt-0.5 text-[11px] sm:text-[12px] font-semibold text-indigo-600/90 dark:text-indigo-300/80">
                            {isVietnamese ? "1-4 ngày" : "1-4 days"}
                          </span>
                        </button>

                        <button
                          type="button"
                          aria-keyshortcuts="4"
                          disabled={isSubmitting || isLoading}
                          onClick={() => handleSubmitAnswer("easy")}
                          className="flex h-[68px] sm:h-[72px] flex-col items-center justify-center rounded-2xl border-2 border-blue-300 bg-blue-50/90 text-blue-800 shadow-xs transition hover:bg-blue-100 hover:border-blue-400 active:scale-95 disabled:opacity-50 dark:border-blue-900/60 dark:bg-blue-950/40 dark:text-blue-200 cursor-pointer"
                        >
                          <span className="text-[14px] sm:text-[15px] font-extrabold uppercase tracking-wide">
                            {isVietnamese ? "Dễ" : "Easy"}{" "}
                            <kbd className="ml-1 text-[10px] opacity-70">4</kbd>
                          </span>
                          <span className="mt-0.5 text-[11px] sm:text-[12px] font-semibold text-blue-600/90 dark:text-blue-300/80">
                            {isVietnamese ? "1-7 ngày" : "1-7 days"}
                          </span>
                        </button>
                      </div>

                      <div className="flex items-center justify-center gap-3 sm:gap-5 pt-1">
                        <button
                          type="button"
                          aria-keyshortcuts="5"
                          disabled={isSubmitting || isLoading}
                          onClick={handleMarkMastered}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-violet-300/80 bg-violet-50 px-4 py-2 text-[14px] font-bold text-violet-700 shadow-xs transition hover:bg-violet-100 hover:border-violet-400 active:scale-95 disabled:opacity-50 dark:border-violet-800 dark:bg-violet-950/30 dark:text-violet-300 cursor-pointer"
                        >
                          <span>
                            {isVietnamese
                              ? "Thành thạo (Đã thuộc hẳn)"
                              : "Mastered"}
                          </span>
                          <kbd className="text-[10px] opacity-70">5</kbd>
                        </button>

                        <button
                          type="button"
                          disabled={
                            isSaving ||
                            currentQuestion.lexical_item_id.startsWith("card:")
                          }
                          onClick={handleToggleSave}
                          className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2 text-[14px] font-bold shadow-xs transition active:scale-95 disabled:opacity-50 cursor-pointer ${
                            isSaved
                              ? "border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-700 dark:bg-amber-950/30 dark:text-amber-300"
                              : "border-border bg-surface text-text-secondary hover:bg-surface-hover hover:text-text-primary"
                          }`}
                        >
                          <Bookmark
                            size={18}
                            className={
                              isSaved
                                ? "fill-amber-500 text-amber-500"
                                : "text-text-tertiary"
                            }
                          />
                          <span>
                            {isSaved
                              ? isVietnamese
                                ? "Đã lưu"
                                : "Saved"
                              : isVietnamese
                                ? "Lưu từ vựng"
                                : "Save word"}
                          </span>
                        </button>
                      </div>
                    </div>
                  ) : null}
                </div>
              )}

              {(mode === "MULTIPLE_CHOICE" || mode === "REVERSE") && (
                <div className="flex flex-col items-center space-y-6">
                  <div className="w-full rounded-2xl border border-border/75 bg-gradient-to-br from-indigo-50/45 via-surface-subtle/40 to-violet-50/35 px-5 py-7 text-center dark:from-indigo-950/25 dark:via-surface-subtle/25 dark:to-violet-950/20">
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      <span className="rounded-full border border-indigo-200/80 bg-card px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-indigo-700 shadow-2xs dark:border-indigo-800/60 dark:text-indigo-300">
                        {mode === "REVERSE"
                          ? isVietnamese
                            ? "Chọn từ tiếng Anh phù hợp"
                            : "Select matching English word"
                          : isVietnamese
                            ? "Chọn nghĩa tiếng Việt chính xác"
                            : "Select correct Vietnamese meaning"}
                      </span>
                      {isRelearning && (
                        <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/15 px-2.5 py-1 text-[11px] font-bold text-amber-700 dark:text-amber-300">
                          <RotateCcw size={11} className="stroke-[2.5]" />
                          <span>
                            {isVietnamese ? "Lượt phục hồi" : "Recovery"}
                          </span>
                        </span>
                      )}
                    </div>

                    <h2 className="mt-4 text-3xl font-black tracking-tight text-text-primary sm:text-[38px]">
                      {mode === "REVERSE" ? prompt.meaning_vi : prompt.word}
                    </h2>

                    {preferences.showPhonetic &&
                      cleanPromptIpa &&
                      mode !== "REVERSE" && (
                        <p className="mt-1.5 font-mono text-[15px] text-text-secondary">
                          /{cleanPromptIpa}/
                        </p>
                      )}

                    {mode !== "REVERSE" && (
                      <div className="mt-4 flex items-center justify-center gap-2.5">
                        <button
                          type="button"
                          onClick={() => handlePlayAudio("us")}
                          className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-xs font-bold shadow-2xs transition-all active:scale-95 cursor-pointer ${
                            isPlayingAudio === "us"
                              ? "border-indigo-600 bg-gradient-to-r from-[#232DC4] to-[#4f46e5] text-white shadow-sm"
                              : "border-border/90 bg-card text-text-primary hover:border-indigo-300 hover:text-indigo-700"
                          }`}
                          title={
                            isVietnamese
                              ? "Phát âm en-US"
                              : "Play en-US pronunciation"
                          }
                        >
                          <Volume2
                            size={14}
                            className={
                              isPlayingAudio === "us" ? "animate-pulse" : ""
                            }
                          />
                          <span>en-US</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handlePlayAudio("uk")}
                          className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-xs font-bold shadow-2xs transition-all active:scale-95 cursor-pointer ${
                            isPlayingAudio === "uk"
                              ? "border-indigo-600 bg-gradient-to-r from-[#232DC4] to-[#4f46e5] text-white shadow-sm"
                              : "border-border/90 bg-card text-text-primary hover:border-indigo-300 hover:text-indigo-700"
                          }`}
                          title={
                            isVietnamese
                              ? "Phát âm en-UK"
                              : "Play en-UK pronunciation"
                          }
                        >
                          <Volume2
                            size={14}
                            className={
                              isPlayingAudio === "uk" ? "animate-pulse" : ""
                            }
                          />
                          <span>en-UK</span>
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="grid w-full grid-cols-1 gap-3.5 sm:grid-cols-2">
                    {options.map((opt, optionIndex) => {
                      const isSelected = selectedOptionId === opt.id;
                      const isCorrectOption =
                        opt.id === currentQuestion.lexical_item_id;
                      const isWrongPick =
                        isSelected && feedback && !feedback.is_correct;

                      let buttonStyle =
                        "border-border/85 bg-card hover:-translate-y-0.5 hover:border-indigo-400/90 hover:bg-indigo-50/40 hover:shadow-sm text-text-primary";
                      if (feedback) {
                        if (isCorrectOption) {
                          buttonStyle =
                            "border-emerald-500 bg-emerald-50/80 text-emerald-800 dark:bg-emerald-950/45 dark:text-emerald-200 font-extrabold ring-2 ring-emerald-500/15";
                        } else if (isWrongPick) {
                          buttonStyle =
                            "border-rose-500 bg-rose-50/80 text-rose-800 dark:bg-rose-950/45 dark:text-rose-200 font-extrabold ring-2 ring-rose-500/15";
                        } else {
                          buttonStyle =
                            "border-border/60 bg-surface-subtle/50 text-text-tertiary opacity-45";
                        }
                      } else if (isSelected) {
                        buttonStyle =
                          "border-indigo-500 bg-indigo-50/75 text-indigo-700 ring-2 ring-indigo-500/15";
                      }

                      return (
                        <button
                          key={opt.id}
                          type="button"
                          aria-keyshortcuts={String(optionIndex + 1)}
                          onClick={() => {
                            if (!feedback && !isSubmitting) {
                              setSelectedOptionId(opt.id);
                              handleSubmitAnswer(opt.id);
                            }
                          }}
                          disabled={Boolean(feedback) || isSubmitting}
                          className={`group flex items-center justify-between gap-3 rounded-2xl border-2 p-4 text-left font-bold transition-all shadow-2xs cursor-pointer disabled:cursor-default sm:p-4.5 ${buttonStyle}`}
                        >
                          <span className="flex items-center gap-3 text-[15px] leading-snug">
                            <kbd
                              aria-hidden="true"
                              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border text-xs font-extrabold transition ${
                                feedback && isCorrectOption
                                  ? "border-emerald-500 bg-emerald-600 text-white"
                                  : feedback && isWrongPick
                                    ? "border-rose-500 bg-rose-600 text-white"
                                    : isSelected
                                      ? "border-indigo-600 bg-indigo-600 text-white"
                                      : "border-border/90 bg-surface-subtle text-text-secondary group-hover:border-indigo-300 group-hover:text-indigo-700"
                              }`}
                            >
                              {optionIndex + 1}
                            </kbd>
                            <span>{opt.text}</span>
                          </span>
                          {feedback && isCorrectOption && (
                            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-white">
                              <Check size={14} strokeWidth={3} />
                            </div>
                          )}
                          {feedback && isWrongPick && (
                            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-rose-600 text-white">
                              <X size={14} strokeWidth={3} />
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {mode === "TYPE_WORD" && (
                <div className="flex flex-col items-center">
                  <div className="mb-5 text-center">
                    <span className="rounded-full bg-primary/10 px-3 py-1 text-[11px] font-bold text-primary uppercase">
                      {isVietnamese
                        ? "Đánh từ tiếng Anh"
                        : "Type the English word"}
                    </span>
                    <h2 className="mt-3 text-[26px] font-extrabold text-text-primary">
                      {prompt.meaning_vi}
                    </h2>
                    <div className="mt-2 flex items-center justify-center gap-2 text-[12px] text-text-tertiary">
                      <span>
                        {isVietnamese ? "Từ loại:" : "POS:"}{" "}
                        {prompt.part_of_speech}
                      </span>
                      {prompt.first_letter_hint && (
                        <span>
                          • {isVietnamese ? "Bắt đầu bằng:" : "Starts with:"}{" "}
                          <strong>
                            {prompt.first_letter_hint.toUpperCase()}...
                          </strong>{" "}
                          ({prompt.word_length}{" "}
                          {isVietnamese ? "ký tự" : "chars"})
                        </span>
                      )}
                    </div>
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (userInput.trim() && !feedback) {
                        handleSubmitAnswer(userInput);
                      }
                    }}
                    className="w-full max-w-md"
                  >
                    <input
                      ref={answerInput}
                      type="text"
                      value={userInput}
                      onChange={(e) => setUserInput(e.target.value)}
                      disabled={Boolean(feedback) || isSubmitting}
                      autoFocus
                      placeholder={
                        isVietnamese
                          ? "Gõ từ tiếng Anh vào đây..."
                          : "Type English word here..."
                      }
                      className={`w-full rounded-2xl border-2 bg-surface p-4 text-center text-[22px] font-extrabold tracking-wider focus:outline-none transition shadow-inner ${getInputFeedbackClass()}`}
                    />

                    {!feedback && (
                      <Button
                        type="submit"
                        className="mt-4 w-full py-3 font-bold bg-primary hover:bg-primary-hover shadow-md rounded-xl"
                        disabled={!userInput.trim() || isSubmitting}
                      >
                        {isVietnamese ? "Kiểm tra" : "Check"}
                      </Button>
                    )}
                  </form>
                </div>
              )}

              {mode === "LISTEN_TYPE" && (
                <div className="flex flex-col items-center">
                  <div className="mb-6 text-center">
                    <span className="rounded-full bg-amber-500/10 px-3 py-1 text-[11px] font-bold text-amber-600 dark:text-amber-400 uppercase">
                      {isVietnamese ? "Nghe và chép chính tả" : "Listen & Type"}
                    </span>
                    <p className="mt-2 text-[13px] text-text-secondary">
                      {isVietnamese
                        ? "Nghe phát âm chuẩn và gõ lại từ bạn nghe được"
                        : "Listen carefully and type what you hear"}
                    </p>

                    <div className="mt-4 flex items-center justify-center gap-4">
                      <button
                        type="button"
                        onClick={() => handlePlayAudio("us")}
                        className={`flex flex-col items-center justify-center gap-1.5 h-16 w-24 rounded-2xl border transition transform active:scale-95 shadow-xs cursor-pointer ${
                          isPlayingAudio === "us"
                            ? "border-primary bg-primary text-white shadow-sm scale-105"
                            : "border-border bg-surface-subtle text-text-primary hover:bg-surface-hover hover:border-text-tertiary"
                        }`}
                        title={
                          isVietnamese
                            ? "Phát âm tiếng Anh - Mỹ (en-US)"
                            : "Play en-US pronunciation"
                        }
                      >
                        <Volume2
                          size={22}
                          className={
                            isPlayingAudio === "us" ? "animate-pulse" : ""
                          }
                        />
                        <span className="text-[12px] font-semibold">en-US</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handlePlayAudio("uk")}
                        className={`flex flex-col items-center justify-center gap-1.5 h-16 w-24 rounded-2xl border transition transform active:scale-95 shadow-xs cursor-pointer ${
                          isPlayingAudio === "uk"
                            ? "border-primary bg-primary text-white shadow-sm scale-105"
                            : "border-border bg-surface-subtle text-text-primary hover:bg-surface-hover hover:border-text-tertiary"
                        }`}
                        title={
                          isVietnamese
                            ? "Phát âm tiếng Anh - Anh (en-UK)"
                            : "Play en-UK pronunciation"
                        }
                      >
                        <Volume2
                          size={22}
                          className={
                            isPlayingAudio === "uk" ? "animate-pulse" : ""
                          }
                        />
                        <span className="text-[12px] font-semibold">en-UK</span>
                      </button>
                    </div>
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (userInput.trim() && !feedback) {
                        handleSubmitAnswer(userInput);
                      }
                    }}
                    className="w-full max-w-md"
                  >
                    <input
                      ref={answerInput}
                      type="text"
                      value={userInput}
                      onChange={(e) => setUserInput(e.target.value)}
                      disabled={Boolean(feedback) || isSubmitting}
                      autoFocus
                      placeholder={
                        isVietnamese
                          ? "Nhập từ nghe được..."
                          : "Type what you hear..."
                      }
                      className={`w-full rounded-2xl border-2 bg-surface p-4 text-center text-[22px] font-extrabold tracking-wider focus:outline-none transition shadow-inner ${getInputFeedbackClass()}`}
                    />

                    {!feedback && (
                      <Button
                        type="submit"
                        className="mt-4 w-full py-3 font-bold bg-primary hover:bg-primary-hover shadow-md rounded-xl"
                        disabled={!userInput.trim() || isSubmitting}
                      >
                        {isVietnamese ? "Kiểm tra" : "Check"}
                      </Button>
                    )}
                  </form>
                </div>
              )}

              {mode === "CONTEXT" && (
                <div className="flex flex-col items-center">
                  <div className="mb-6 text-center">
                    <span className="rounded-full bg-info/10 px-3 py-1 text-[11px] font-bold text-info uppercase">
                      {isVietnamese
                        ? "Điền từ vào ngữ cảnh câu"
                        : "Context Sentence Cloze"}
                    </span>

                    <div className="mt-4 rounded-2xl border border-border/80 bg-surface-subtle p-5 text-center">
                      <p className="text-[18px] font-semibold leading-relaxed text-text-primary">
                        {prompt.context_sentence_en}
                      </p>
                      {prompt.context_sentence_vi && (
                        <p className="mt-2 text-[13px] text-text-secondary">
                          {prompt.context_sentence_vi}
                        </p>
                      )}
                    </div>

                    <p className="mt-3 text-[12px] text-text-tertiary">
                      {isVietnamese ? "Gợi ý nghĩa:" : "Meaning clue:"}{" "}
                      <strong className="text-text-primary">
                        {prompt.meaning_vi}
                      </strong>
                    </p>
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (userInput.trim() && !feedback) {
                        handleSubmitAnswer(userInput);
                      }
                    }}
                    className="w-full max-w-md"
                  >
                    <input
                      ref={answerInput}
                      type="text"
                      value={userInput}
                      onChange={(e) => setUserInput(e.target.value)}
                      disabled={Boolean(feedback) || isSubmitting}
                      autoFocus
                      placeholder={
                        isVietnamese
                          ? "Điền từ thích hợp vào chỗ trống..."
                          : "Fill in the blank..."
                      }
                      className={`w-full rounded-2xl border-2 bg-surface p-4 text-center text-[20px] font-bold focus:outline-none transition shadow-inner ${getInputFeedbackClass()}`}
                    />

                    {!feedback && (
                      <Button
                        type="submit"
                        className="mt-4 w-full py-3 font-bold bg-primary hover:bg-primary-hover shadow-md rounded-xl"
                        disabled={!userInput.trim() || isSubmitting}
                      >
                        {isVietnamese ? "Kiểm tra" : "Check"}
                      </Button>
                    )}
                  </form>
                </div>
              )}

              {feedback && (
                <div
                  role="status"
                  aria-live="polite"
                  className={`vocabulary-study-feedback mt-4 rounded-xl p-3 sm:p-4 border ${
                    mode === "FLASHCARD"
                      ? feedback.is_correct
                        ? "border-indigo-500/40 bg-indigo-500/10 text-indigo-800 dark:text-indigo-200"
                        : "border-primary/40 bg-primary/10 text-primary dark:text-primary-foreground"
                      : feedback.result === "CORRECT"
                        ? "border-indigo-500/40 bg-indigo-500/10 text-indigo-800 dark:text-indigo-200"
                        : feedback.result === "NEAR_CORRECT"
                          ? "border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-200"
                          : "border-rose-500/40 bg-rose-500/10 text-rose-800 dark:text-rose-200"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    {mode !== "FLASHCARD" &&
                    feedback.result !== "CORRECT" &&
                    feedback.result !== "NEAR_CORRECT" ? (
                      <div>
                        <p className="text-[14px] font-semibold">
                          {isVietnamese
                            ? "Chưa chính xác, đáp án là: "
                            : "Incorrect, the answer is: "}
                          <strong className="font-black underline">
                            {feedback.correct_answer}
                          </strong>
                        </p>
                        {feedback.meaning_vi && (
                          <p className="mt-0.5 text-[12px] opacity-80">
                            {isVietnamese ? "Nghĩa:" : "Meaning:"}{" "}
                            {feedback.meaning_vi}
                          </p>
                        )}
                      </div>
                    ) : (
                      <div className="flex items-start gap-3">
                        <div
                          className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl font-bold ${
                            mode === "FLASHCARD"
                              ? feedback.is_correct
                                ? "bg-indigo-500 text-white"
                                : "bg-primary text-white"
                              : feedback.result === "CORRECT"
                                ? "bg-indigo-500 text-white"
                                : "bg-amber-500 text-white"
                          }`}
                        >
                          {mode === "FLASHCARD" ? (
                            feedback.is_correct ? (
                              <Check size={18} />
                            ) : (
                              <RotateCcw size={18} />
                            )
                          ) : feedback.result === "CORRECT" ? (
                            <Check size={18} />
                          ) : (
                            <AlertTriangle size={18} />
                          )}
                        </div>
                        <div>
                          <h4 className="text-[15px] font-bold">
                            {mode === "FLASHCARD"
                              ? feedback.is_correct
                                ? isVietnamese
                                  ? "Đã lưu đánh giá"
                                  : "Rating saved"
                                : isVietnamese
                                  ? "Sẽ ôn lại thẻ này ở cuối phiên! 🔁"
                                  : "Will review this card again!"
                              : feedback.result === "CORRECT"
                                ? feedback.is_recovered || isRelearning
                                  ? isVietnamese
                                    ? "Đã ôn lại chính xác"
                                    : "Reviewed correctly"
                                  : isVietnamese
                                    ? "Chính xác"
                                    : "Correct!"
                                : isVietnamese
                                  ? "Suýt đúng rồi!"
                                  : "Almost Correct!"}
                          </h4>
                          <p className="mt-1 text-[13px]">
                            {feedback.message ||
                              (mode !== "FLASHCARD" &&
                                feedback.result === "NEAR_CORRECT" && (
                                  <span>
                                    {isVietnamese
                                      ? "Đáp án đúng là:"
                                      : "Correct answer:"}{" "}
                                    <strong className="underline">
                                      {feedback.correct_answer}
                                    </strong>
                                  </span>
                                ))}
                          </p>
                          {feedback.meaning_vi && (
                            <p className="mt-0.5 text-[12px] opacity-80">
                              {isVietnamese ? "Nghĩa:" : "Meaning:"}{" "}
                              {feedback.meaning_vi}
                            </p>
                          )}
                          {getAutoAdvanceDelay(
                            mode,
                            feedback.result,
                            autoAdvance,
                          ) !== null &&
                            !error && (
                              <p className="mt-1 text-xs opacity-75">
                                {isVietnamese
                                  ? "Đang chuyển sang từ tiếp theo…"
                                  : "Moving to the next word…"}
                              </p>
                            )}
                        </div>
                      </div>
                    )}

                    <Button
                      onClick={handleNext}
                      aria-keyshortcuts="Enter Space"
                      disabled={isLoading || isSubmitting || isPausing}
                      className="shrink-0 gap-1.5 font-bold bg-primary hover:bg-primary-hover text-white rounded-xl px-5 py-2.5 shadow disabled:opacity-50"
                    >
                      <span>{isVietnamese ? "Tiếp tục" : "Next"}</span>
                      <kbd className="hidden text-[10px] opacity-75 sm:inline">
                        Enter
                      </kbd>
                      <ArrowRight size={15} />
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}
        </div>

        <VocabularySessionSidebar
          deckTitle={deck?.title}
          deckDescription={deck?.description}
          mode={mode}
          modeLabel={getModeLabel(mode)}
          displayCardNumber={displayCardNumber}
          totalCount={totalCount}
          resolvedCount={resolvedCount}
          correctStreak={correctStreak}
          isRelearning={isRelearning}
          answeredCards={answeredSummaries}
          reviewIndex={reviewIndex}
          canBookmarkCurrentWord={canBookmarkCurrentWord}
          isSaved={isSaved}
          isSaving={isSaving}
          isVietnamese={isVietnamese}
          onReviewCard={handleOpenReviewCard}
          onToggleSave={() => void handleToggleSave()}
        />
      </div>
      {(swipeNotice || (displayCardNumber === 1 && !reviewCard)) && (
        <p
          role="status"
          aria-live="polite"
          className="vocabulary-touch-hint pt-2"
        >
          {swipeNotice ||
            (reviewCard
              ? isVietnamese
                ? "Vuốt trái để về câu tiếp theo · Vuốt phải để xem thẻ trước"
                : "Swipe left to go forward · Swipe right to review"
              : feedback
                ? isVietnamese
                  ? "Vuốt trái để tiếp tục · Vuốt phải để xem lại"
                  : "Swipe left to continue · Swipe right to review"
                : isVietnamese
                  ? "Chạm để học · Vuốt phải để xem lại thẻ trước"
                  : "Tap to study · Swipe right to review the previous card")}
        </p>
      )}
      <PracticeExitConfirmModal
        isOpen={showExitConfirm}
        onClose={handleResume}
        onConfirmExit={handleConfirmExit}
        title={
          isVietnamese
            ? "Rời khỏi phiên học từ vựng?"
            : "Exit Vocabulary Session?"
        }
        description={
          isVietnamese
            ? "Bạn có chắc muốn rời khỏi phiên học này không?"
            : "Are you sure you want to leave this vocabulary session?"
        }
        savedNotice={
          isVietnamese
            ? "Các từ bạn đã trả lời trước đó đã được hệ thống lưu lại và cập nhật vào lịch ôn Spaced Repetition."
            : "Words you already practiced have been safely saved to your Spaced Repetition schedule."
        }
      />
    </div>
  );
}
