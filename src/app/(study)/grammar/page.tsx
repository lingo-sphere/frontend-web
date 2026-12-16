// Trang Luyện tập Ngữ Pháp theo cấp độ CEFR (A1 - C1) & Tra cứu lý thuyết ngữ pháp
"use client";
import { PracticeDailyLimitNotice } from '@/features/practice/components/practice.daily.limit.notice'

import { useState, useRef, useCallback, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { GrammarTopicCard } from "@/features/practice/components/grammar.topic.card";
import { GrammarLevelCards } from "@/features/practice/components/grammar.level.cards";
import { PracticeFilterBar } from "@/features/practice/components/practice.filter.bar";
import { Button } from "@/components/button";
import { Icon } from "@/components/icon.map";
import { toast } from "@/store/toast.store";
import { useAuthStore } from "@/features/auth/store/auth.store";
import { grammarPracticeService } from "@/features/practice/services/grammar-practice.service";
import { GrammarHistory } from "@/features/practice/components/grammar.history";
import { GrammarWorkspace } from "@/features/practice/components/grammar.workspace";
import { useSearchParams, useNavigate } from "@/lib/navigation";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { TabIndicator, TabPanelContent } from "@/components/motion/tab.transition";
import { CardsGridSkeleton } from "@/components/skeletons/page.skeleton";
import type { GrammarTopicItem } from "@/features/practice/types/grammar-practice";
import {
  getGrammarTopicAvailability,
  resolveTargetGrammarTopic,
} from "@/features/practice/lib/grammar.helpers";

import { GrammarHandbook } from "@/features/vocabulary/components/grammar.handbook";
import { handbookReturnUrl } from "@/features/vocabulary/lib/grammar-handbook";
import { SpeakingGrammarSourceBanner } from "@/features/practice/components/speaking.grammar.source";
import { speakingGrammarService } from "@/features/practice/services/speaking-grammar.service";

export default function GrammarAppPage() {
  const { i18n } = useTranslation();
  const isVietnamese = i18n.language === "vi";

  const user = useAuthStore((s) => s.user);
  const userId = user?.user_id;

  const searchParams = useSearchParams();
  const navigate = useNavigate(),
    queryClient = useQueryClient();
  const sessionId = searchParams.get("session");
  const rawTheorySlug = searchParams.get("theory");
  const theorySlug = rawTheorySlug && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(rawTheorySlug) ? rawTheorySlug : null;
  const theoryTargets = useQuery({
    queryKey: ["grammar-theory-targets", theorySlug, userId],
    queryFn: () => grammarPracticeService.getTheoryTargets(theorySlug!),
    enabled: Boolean(theorySlug && sessionId && userId),
    staleTime: 30_000,
    retry: 1,
  });
  const urlSearch = searchParams.get("search");
  const targetGrammarId = searchParams.get("grammar_knowledge_id");
  const targetTopicCode = searchParams.get("topic") || searchParams.get("topic_code");
  const targetTopicName = searchParams.get("topic_name");
  const targetContextId = searchParams.get("context_id");
  const hasTargetedLookup = Boolean(
    targetGrammarId || targetTopicCode || targetTopicName
  );
  const urlLevel = searchParams.get("level") as
    | "A1"
    | "A2"
    | "B1"
    | "B2"
    | "C1"
    | null;

  const view = searchParams.get("view");
  const activeTab = view === "history" ? "history"
    : view === "handbook" ? "handbook" : view === "practice" ? "practice"
    : urlSearch ? "handbook" : "practice";
  const navigateView = useCallback((patch: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(patch)) {
      if (value === null) next.delete(key); else next.set(key, value);
    }
    navigate("/grammar?" + next.toString());
  }, [searchParams, navigate]);
  const selectedLevel = urlLevel && ["A1", "A2", "B1", "B2", "C1"].includes(urlLevel) ? urlLevel : "A1";
  const setSelectedLevel = (level: string) => navigateView({ level });
  const [startingSessionTopicId, setStartingSessionTopicId] = useState<
    string | null
  >(null);
  const [searchQuery, setSearchQuery] = useState("");
  const startingRef = useRef(false);
  const startKey = useRef<{ topic: string; value: string } | null>(null);
  const levelsQuery = useQuery({
    queryKey: ["grammar-levels", userId, "authenticated-progress"],
    queryFn: () => grammarPracticeService.getLevels(userId),
    enabled: activeTab === "practice" && !sessionId,
  });
  const topicsQuery = useQuery({
    queryKey: ["grammar-topics", userId, selectedLevel, targetContextId || "", "authenticated-progress"],
    queryFn: () => grammarPracticeService.getTopics(selectedLevel, userId, targetContextId || undefined),
    enabled: activeTab === "practice" && !sessionId,
    staleTime: 60_000,
    placeholderData: keepPreviousData,
  });
  const targetedTopicsQuery = useQuery({
    queryKey: ["grammar-topics-all", userId, targetContextId || "", "authenticated-progress"],
    queryFn: () => grammarPracticeService.getTopics(undefined, userId, targetContextId || undefined),
    enabled: activeTab === "practice" && !sessionId && (hasTargetedLookup || Boolean(targetContextId) || Boolean(searchQuery.trim())),
    staleTime: 60_000,
  });
  const sessionQuery = useQuery({
    queryKey: ["grammar-session", userId, sessionId],
    queryFn: () => grammarPracticeService.getSession(sessionId!),
    enabled: Boolean(userId && sessionId),
    staleTime: 0,
    refetchOnWindowFocus: false,
    retry: false,
  });
  const levels = levelsQuery.data || [],
    topics = topicsQuery.data || [],
    isLoadingTopics = topicsQuery.isPending;
  const recommendedGrammarTopic = hasTargetedLookup
    ? resolveTargetGrammarTopic(topics, {
        grammarKnowledgeId: targetGrammarId,
        topicCode: targetTopicCode,
        topicName: targetTopicName,
      }) ||
      resolveTargetGrammarTopic(targetedTopicsQuery.data || [], {
        grammarKnowledgeId: targetGrammarId,
        topicCode: targetTopicCode,
        topicName: targetTopicName,
      })
    : undefined;
  const recommendedAvailability = recommendedGrammarTopic
    ? getGrammarTopicAvailability(recommendedGrammarTopic, isVietnamese)
    : null;
  const syncedTargetRef = useRef<string | null>(null);
  useEffect(() => {
    if (!hasTargetedLookup) {
      syncedTargetRef.current = null;
      return;
    }
    const targetKey = `${targetGrammarId || ""}|${targetTopicCode || ""}|${targetTopicName || ""}`;
    const targetLevel = recommendedGrammarTopic?.cefr_level;
    if (
      targetLevel &&
      ["A1", "A2", "B1", "B2", "C1"].includes(targetLevel) &&
      syncedTargetRef.current !== targetKey
    ) {
      syncedTargetRef.current = targetKey;
      if (selectedLevel !== targetLevel) {
        navigateView({ level: targetLevel });
      }
    }
  }, [
    hasTargetedLookup,
    targetGrammarId,
    targetTopicCode,
    targetTopicName,
    recommendedGrammarTopic?.cefr_level,
    selectedLevel,
    navigateView,
  ]);
  const activeSession = sessionQuery.data;
  const matchingTheory = theorySlug && activeSession && theoryTargets.data?.links.some(link => link.topic?._id === activeSession.grammar_knowledge_id);
  const theoryReturnUrl = matchingTheory
    ? `/grammar/handbook/${encodeURIComponent(theorySlug!)}?${handbookReturnUrl(new URLSearchParams(searchParams)).split('?')[1]}`
    : null;
  const navigateSession = (id: string | null) => {
    const next = new URLSearchParams(searchParams.toString());
    if (id) next.set("session", id);
    else next.delete("session");
    navigate("/grammar?" + next.toString());
  };
  const login = () =>
    window.dispatchEvent(new CustomEvent("lingosphere:open-auth-modal"));
  const closeSession = () => {
    for (const key of ["grammar-levels", "grammar-topics", "grammar-sessions"])
      void queryClient.invalidateQueries({ queryKey: [key] });
    if (activeSession?.speaking_grammar_source) navigate(`/${activeSession.speaking_grammar_source.source_kind === 'WRITING' ? 'writing' : 'speaking'}/result/${encodeURIComponent(activeSession.speaking_grammar_source.attempt_id)}`);
    else if (theoryReturnUrl) navigate(theoryReturnUrl);
    else navigateSession(null);
  };

  const handleStartPractice = async (topic: GrammarTopicItem) => {
    if (!userId) {
      login();
      return;
    }
    if (typeof topic.total_questions === "number") {
      const availability = getGrammarTopicAvailability(topic, isVietnamese);
      if (!availability.canStart) {
        toast.error(
          availability.reason ||
            (isVietnamese
              ? "Chủ điểm này hiện chưa thể luyện tập."
              : "This topic is currently unavailable.")
        );
        return;
      }
    }
    if (startingRef.current) return;
    startingRef.current = true;
    setStartingSessionTopicId(topic._id);
    startKey.current ??= { topic: topic._id, value: crypto.randomUUID() };
    if (startKey.current.topic !== topic._id)
      startKey.current = { topic: topic._id, value: crypto.randomUUID() };
    try {
      const source = activeSession?.speaking_grammar_source;
      const session = source && topic._id === activeSession?.grammar_knowledge_id
        ? await speakingGrammarService.start(source.attempt_id, source.issue_id, startKey.current.value, source.source_kind)
        : await grammarPracticeService.createSession({
        grammar_knowledge_id: topic._id,
        context_id: targetContextId || undefined,
        cefr_level: topic.cefr_level,
        question_count: 10,
        session_key: startKey.current.value,
      });
      queryClient.setQueryData(
        ["grammar-session", userId, session.session_id],
        session
      );
      navigateSession(session.session_id);
      startKey.current = null;
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : isVietnamese
            ? "Không tạo được phiên luyện tập"
            : "Could not create practice session"
      );
    } finally {
      startingRef.current = false;
      setStartingSessionTopicId(null);
    }
  };

  const currentLevelSummary = levels.find((l) => l.level === selectedLevel);

  if (sessionId) {
    if (!userId)
      return (
        <main className="p-6">
          <Button onClick={login}>
            {isVietnamese ? "Đăng nhập để mở phiên Grammar" : "Sign in to open Grammar session"}
          </Button>
        </main>
      );
    if (sessionQuery.isPending || sessionQuery.isFetching)
      return (
        <p role="status" className="p-6">
          {isVietnamese ? "Đang mở phiên Grammar…" : "Opening Grammar session…"}
        </p>
      );
    if (sessionQuery.error || !activeSession)
      return (
        <div role="alert" className="p-6">
          {isVietnamese ? "Không mở được phiên:" : "Could not open session:"} {sessionQuery.error?.message}
          <Button onClick={() => void sessionQuery.refetch()}>
            {isVietnamese ? "Thử lại" : "Retry"}
          </Button>
          <Button onClick={closeSession}>
            {isVietnamese ? "Quay lại" : "Back"}
          </Button>
        </div>
      );
    return (
      <main className="w-full px-4 py-5 sm:px-6 sm:py-7 lg:px-8">
        {activeSession.speaking_grammar_source && <SpeakingGrammarSourceBanner source={activeSession.speaking_grammar_source} />}
        <GrammarWorkspace
          key={activeSession.session_id}
          session={activeSession}
          userId={userId}
          onClose={closeSession}
          backLabel={activeSession.speaking_grammar_source ? (isVietnamese ? `Về kết quả ${activeSession.speaking_grammar_source.source_kind === 'WRITING' ? 'Writing' : 'Speaking'}` : `Back to ${activeSession.speaking_grammar_source.source_kind === 'WRITING' ? 'Writing' : 'Speaking'} result`) : theoryReturnUrl ? (isVietnamese ? 'Quay lại lý thuyết' : 'Back to theory') : activeTab === 'history' ? (isVietnamese ? 'Về lịch sử làm bài' : 'Back to history') : undefined}
          onRetry={() => {
            void handleStartPractice({
              _id: activeSession.grammar_knowledge_id || "",
              cefr_level: activeSession.cefr_level,
            } as GrammarTopicItem);
          }}
        />
      </main>
    );
  }

  return (
    <main className="w-full space-y-6 px-4 py-5 sm:px-6 sm:py-7 lg:px-8">
      <h1 className="text-3xl font-extrabold tracking-tight text-text-primary sm:text-4xl">
        {isVietnamese ? "Ngữ pháp" : "Grammar"}
      </h1>
      <PracticeDailyLimitNotice skill="GRAMMAR" />
      <nav role="tablist" aria-label={isVietnamese ? "Điều hướng Ngữ pháp" : "Grammar navigation"} className="inline-flex flex-wrap gap-1.5 rounded-2xl border border-border bg-surface p-1.5 shadow-2xs">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "practice"}
          onClick={() => navigateView({ view: "practice" })}
          className={`relative rounded-xl px-4 py-2 text-xs font-bold transition-colors duration-150 sm:text-sm cursor-pointer ${
            activeTab === "practice"
              ? "text-white"
              : "text-text-secondary hover:bg-surface-subtle hover:text-text-primary"
          }`}
        >
          {activeTab === "practice" && (
            <TabIndicator layoutId="grammar-view-tab" className="bg-primary shadow-xs" />
          )}
          <span className="relative z-10">{isVietnamese ? "Danh sách bài ngữ pháp" : "Grammar exercises"}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "history"}
          onClick={() => navigateView({ view: "history" })}
          className={`relative rounded-xl px-4 py-2 text-xs font-bold transition-colors duration-150 sm:text-sm cursor-pointer ${
            activeTab === "history"
              ? "text-white"
              : "text-text-secondary hover:bg-surface-subtle hover:text-text-primary"
          }`}
        >
          {activeTab === "history" && (
            <TabIndicator layoutId="grammar-view-tab" className="bg-primary shadow-xs" />
          )}
          <span className="relative z-10">{isVietnamese ? "Lịch sử làm bài" : "Submission history"}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === "handbook"}
          onClick={() => navigateView({ view: "handbook" })}
          className={`relative rounded-xl px-4 py-2 text-xs font-bold transition-colors duration-150 sm:text-sm cursor-pointer ${
            activeTab === "handbook"
              ? "text-white"
              : "text-text-secondary hover:bg-surface-subtle hover:text-text-primary"
          }`}
        >
          {activeTab === "handbook" && (
            <TabIndicator layoutId="grammar-view-tab" className="bg-primary shadow-xs" />
          )}
          <span className="relative z-10">{isVietnamese ? "Tra cứu lý thuyết" : "Grammar handbook"}</span>
        </button>
      </nav>
      <TabPanelContent activeKey={activeTab}>
      {activeTab === "history" && <GrammarHistory navigate={navigateView} onOpenSession={navigateSession} />}

      {activeTab === "practice" && (
        <div className="space-y-6">
          {(hasTargetedLookup || targetContextId) && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-primary/30 bg-primary/5 p-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-primary">
                  {isVietnamese ? "Gợi ý luyện tập từ câu sai" : "Recommended from your mistake"}
                </p>
                <p className="mt-1 text-sm font-semibold text-text-primary">
                  {recommendedGrammarTopic
                    ? `${isVietnamese ? recommendedGrammarTopic.name_vi : recommendedGrammarTopic.name_en || recommendedGrammarTopic.name_vi} (${recommendedGrammarTopic.cefr_level})`
                    : targetTopicName
                      ? targetTopicName
                      : isVietnamese
                        ? "Chọn chủ điểm ngữ pháp bên dưới để củng cố kiến thức vừa sai."
                        : "Select a grammar topic below to reinforce this skill."}
                </p>
                {recommendedAvailability && !recommendedAvailability.canStart && recommendedAvailability.reason && (
                  <p className="mt-1 text-xs font-medium text-amber-700 dark:text-amber-400">
                    {recommendedAvailability.reason}
                  </p>
                )}
              </div>
              <div className="flex items-center gap-2">
                {recommendedGrammarTopic && (
                  <Button
                    size="sm"
                    disabled={
                      startingSessionTopicId === recommendedGrammarTopic._id ||
                      Boolean(recommendedAvailability && !recommendedAvailability.canStart)
                    }
                    title={recommendedAvailability?.reason || undefined}
                    onClick={() => void handleStartPractice(recommendedGrammarTopic)}
                  >
                    {recommendedAvailability && !recommendedAvailability.isUnlocked
                      ? isVietnamese
                        ? "Chưa mở khóa"
                        : "Locked"
                      : recommendedAvailability && !recommendedAvailability.hasEnoughQuestions
                        ? isVietnamese
                          ? "Chưa đủ câu hỏi"
                          : "Not enough questions"
                        : isVietnamese
                          ? "Luyện chủ điểm này ngay"
                          : "Practice this topic now"}
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    navigateView({
                      grammar_knowledge_id: null,
                      topic: null,
                      topic_code: null,
                      context_id: null,
                      topic_name: null,
                      exercise_type: null,
                    })
                  }
                >
                  {isVietnamese ? "Bỏ lọc" : "Clear"}
                </Button>
              </div>
            </div>
          )}
          {levelsQuery.error && (
            <div role="alert">
              {isVietnamese ? "Không tải được tiến độ cấp độ." : "Could not load level progress."}{" "}
              <Button onClick={() => void levelsQuery.refetch()}>
                {isVietnamese ? "Thử lại" : "Retry"}
              </Button>
            </div>
          )}
          <GrammarLevelCards
            selectedLevel={selectedLevel}
            levels={levels}
            isLoading={levelsQuery.isPending}
            hasError={Boolean(levelsQuery.error)}
            isVietnamese={isVietnamese}
            onSelectLevel={setSelectedLevel}
          />

          {currentLevelSummary && (
            <div className="flex flex-col gap-4 rounded-xl border border-primary/20 bg-primary/5 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded bg-primary px-2 py-0.5 text-xs font-bold text-white">
                    Level {currentLevelSummary.level}
                  </span>
                  <h3 className="text-base font-bold text-text-primary">
                    {currentLevelSummary.display_name} —{" "}
                    {currentLevelSummary.meaning}
                  </h3>
                </div>
                <p className="mt-1 text-xs text-text-secondary">
                  {isVietnamese
                    ? "Hoàn thành 80% chủ điểm và đạt 80% độ chính xác để tự động mở khóa level kế tiếp."
                    : "Complete 80% of topics with at least 80% accuracy to automatically unlock the next level."}
                </p>
              </div>

              <div className="flex items-center gap-4 text-xs font-medium text-text-secondary">
                <div className="flex items-center gap-1.5">
                  <Icon name="bookCheck" size={15} className="text-primary" />
                  <span>
                    {topics.length} {isVietnamese ? "chủ đề" : "topics"}
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Icon name="award" size={15} className="text-success" />
                  <span>
                    {currentLevelSummary.total_attempts === 0
                      ? (isVietnamese ? 'Chưa có dữ liệu độ chính xác' : 'No accuracy data yet')
                      : `${currentLevelSummary.accuracy_rate}% ${isVietnamese ? 'độ chính xác' : 'accuracy'}`}
                  </span>
                </div>
              </div>
            </div>
          )}

          <PracticeFilterBar
            isVietnamese={isVietnamese}
            searchValue={searchQuery}
            onSearchChange={setSearchQuery}
            searchPlaceholder={isVietnamese ? "Tìm kiếm chủ điểm ngữ pháp..." : "Search grammar topics..."}
            contextId={targetContextId || ""}
            onContextChange={(id) => navigateView({ context_id: id || null })}
            contextDomain="GRAMMAR"
            grammarId={targetGrammarId || recommendedGrammarTopic?._id || ""}
            onGrammarChange={(id) =>
              navigateView({
                grammar_knowledge_id: id || null,
                topic: null,
                topic_code: null,
                topic_name: null,
              })
            }
            hasActiveFilters={Boolean(targetContextId || hasTargetedLookup || searchQuery.trim())}
            onClearFilters={() => {
              setSearchQuery("");
              navigateView({
                grammar_knowledge_id: null,
                topic: null,
                topic_code: null,
                context_id: null,
                topic_name: null,
                exercise_type: null,
              });
            }}
          />

          {(() => {
            const normalize = (v: string) =>
              v
                .toLowerCase()
                .normalize("NFD")
                .replace(/[\u0300-\u036f]/g, "")
                .replace(/đ/g, "d");
            const q = normalize(searchQuery.trim());
            const isSearching = Boolean(q);
            const isFilteringAcrossLevels = isSearching || hasTargetedLookup || Boolean(targetContextId);
            const sourceTopics =
              isFilteringAcrossLevels && targetedTopicsQuery.data
                ? targetedTopicsQuery.data
                : topics;

            const matchedTopics = sourceTopics.filter((topic) => {
              if (hasTargetedLookup) {
                if (recommendedGrammarTopic) {
                  if (topic._id !== recommendedGrammarTopic._id) return false;
                } else if (targetGrammarId) {
                  if (topic._id !== targetGrammarId) return false;
                } else if (targetTopicCode) {
                  if (normalize(topic.code || "") !== normalize(targetTopicCode)) return false;
                } else if (targetTopicName) {
                  const hayName = normalize(`${topic.name_vi || ""} ${topic.name_en || ""} ${topic.code || ""}`);
                  if (!hayName.includes(normalize(targetTopicName))) return false;
                }
              }
              if (q) {
                const hay = normalize(
                  `${topic.name_vi || ""} ${topic.name_en || ""} ${topic.code || ""} ${topic.description_vi || ""}`,
                );
                if (!hay.includes(q)) return false;
              }
              return true;
            });

            const unlockedTopics = isFilteringAcrossLevels
              ? matchedTopics.filter((topic) => getGrammarTopicAvailability(topic, isVietnamese).isUnlocked)
              : matchedTopics;
            const lockedMatches = isFilteringAcrossLevels
              ? matchedTopics.filter((topic) => !getGrammarTopicAvailability(topic, isVietnamese).isUnlocked)
              : [];

            return topicsQuery.error ? (
              <div role="alert">
                {isVietnamese ? "Không tải được chủ điểm." : "Could not load topics."}{" "}
                <Button onClick={() => void topicsQuery.refetch()}>
                  {isVietnamese ? "Thử lại" : "Retry"}
                </Button>
              </div>
            ) : (isFilteringAcrossLevels ? targetedTopicsQuery.isPending : isLoadingTopics) ? (
              <CardsGridSkeleton count={6} />
            ) : (
              <>
                {lockedMatches.length > 0 && (
                  <div
                    role="status"
                    className="rounded-2xl border border-amber-300/80 bg-amber-50/90 p-4 text-sm text-amber-950 dark:border-amber-700/60 dark:bg-amber-950/40 dark:text-amber-100"
                  >
                    <div className="flex items-start gap-2.5">
                      <Icon name="lock" size={18} className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-400" />
                      <div className="space-y-1">
                        <p className="font-bold">
                          {isVietnamese
                            ? lockedMatches.length === 1
                              ? `Chủ điểm "${lockedMatches[0].name_vi || lockedMatches[0].name_en}" (${lockedMatches[0].cefr_level}) chưa được mở khóa.`
                              : `Có ${lockedMatches.length} chủ điểm khớp tìm kiếm nhưng chưa được mở khóa: ${lockedMatches
                                  .slice(0, 3)
                                  .map((t) => `"${t.name_vi || t.name_en}" (${t.cefr_level})`)
                                  .join(", ")}${lockedMatches.length > 3 ? "…" : ""}.`
                            : lockedMatches.length === 1
                              ? `Topic "${lockedMatches[0].name_en || lockedMatches[0].name_vi}" (${lockedMatches[0].cefr_level}) is currently locked.`
                              : `${lockedMatches.length} matching topics are currently locked: ${lockedMatches
                                  .slice(0, 3)
                                  .map((t) => `"${t.name_en || t.name_vi}" (${t.cefr_level})`)
                                  .join(", ")}${lockedMatches.length > 3 ? "…" : ""}.`}
                        </p>
                        <p className="text-xs leading-relaxed text-amber-800 dark:text-amber-200/90">
                          {isVietnamese
                            ? "Cách mở khóa: Hoàn thành ít nhất 80% bài tập và đạt tối thiểu 80% độ chính xác tổng ở cấp độ trước đó để tự động mở khóa."
                            : "How to unlock: Complete at least 80% of exercises and achieve at least 80% overall accuracy in the previous level to unlock automatically."}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {unlockedTopics.length === 0 ? (
                  lockedMatches.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-border p-12 text-center">
                      <Icon
                        name="bookOpen"
                        size={36}
                        className="mx-auto mb-2 text-text-tertiary opacity-40"
                      />
                      <p className="text-sm text-text-secondary">
                        {isFilteringAcrossLevels
                          ? isVietnamese
                            ? "Không tìm thấy chủ điểm ngữ pháp phù hợp với bộ lọc."
                            : "No matching grammar topics found for the selected filters."
                          : isVietnamese
                            ? "Chưa có bài tập cho cấp độ này."
                            : "No exercises available for this level."}
                      </p>
                    </div>
                  ) : null
                ) : (
                  <>
                    <p className="text-[13px] font-medium text-text-secondary">
                      {isVietnamese
                        ? `Tổng cộng: ${unlockedTopics.length} bài tập`
                        : `Total: ${unlockedTopics.length} exercises`}
                    </p>
                    <TabPanelContent
                      activeKey={selectedLevel}
                      className={`grid gap-5 grid-cols-1 md:grid-cols-2 lg:grid-cols-3 transition-opacity duration-150 ${
                        topicsQuery.isPlaceholderData ? "opacity-65" : "opacity-100"
                      }`}
                    >
                      {unlockedTopics.map((topic) => (
                        <GrammarTopicCard
                          key={topic._id}
                          topic={topic}
                          isStarting={startingSessionTopicId === topic._id}
                          onStartPractice={handleStartPractice}
                        />
                      ))}
                    </TabPanelContent>
                  </>
                )}
              </>
            );
          })()}
        </div>
      )}

      {activeTab === "handbook" && <GrammarHandbook vi={isVietnamese} />}
      </TabPanelContent>
    </main>
  );
}
