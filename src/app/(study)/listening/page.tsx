// Trung tâm luyện nghe TOEIC Part 1-4 và Dictation với chế độ làm bài tương tác.

"use client";
import { PracticeDailyLimitNotice } from '@/features/practice/components/practice.daily.limit.notice'

import { useState, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslation } from "react-i18next";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/button";
import { Card, CardContent } from "@/components/card";
import { Icon } from "@/components/icon.map";
import { Pagination } from "@/components/pagination";
import { TabIndicator, TabPanelContent } from "@/components/motion/tab.transition";
import { Camera, MessageSquare, Users, Mic, Pencil } from "lucide-react";
import { AppSelect } from "@/components/select";
import { PracticeFilterBar } from "@/features/practice/components/practice.filter.bar";
import { PracticeModeCards, type PracticeModeItem } from "@/features/practice/components/practice.mode.cards";
import { LISTENING_SUBTYPES, readListeningCatalog, listeningCatalogParams, type ListeningCatalogState } from "@/features/practice/utils/listening.catalog";
import { ListeningPracticeWorkspace } from "@/features/practice/components/listening.practice.workspace";
import type { ListeningSetupPreview } from "@/features/practice/components/listening.setup.card";
import { ListeningHistory } from "@/features/practice/components/listening.history";
import { ListeningPart1Card } from "@/features/practice/components/listening.part1.card";
import { ListeningPracticeCard } from "@/features/practice/components/listening.practice.card";
import { useAuthStore } from "@/features/auth/store/auth.store";
import type { ListeningKind } from "@/features/practice/types/listening-lifecycle";
import { listeningPracticeService } from "@/features/practice/services/listening-practice.service";
import type {
  Part1Item,
  Part2Item,
  Part3Item,
  Part4Item,
  DictationItem,
  ListeningTabType,
} from "@/features/practice/types/listening-practice";

type TabId = ListeningTabType;

interface TabItem {
  id: TabId;
  labelEn: string;
  labelVi: string;
  badge: string;
  icon: string;
  descEn: string;
  descVi: string;
}

const TABS: TabItem[] = [
  {
    id: "PART_1",
    labelEn: "Part 1: Photographs",
    labelVi: "Part 1: Mô tả hình ảnh",
    badge: "TOEIC",
    icon: "camera",
    descEn: "Listen to 4 statements about a photograph and choose the best description.",
    descVi: "Nghe 4 câu mô tả bức tranh và chọn câu miêu tả chân thực, chính xác nhất.",
  },
  {
    id: "PART_2",
    labelEn: "Part 2: Question & Response",
    labelVi: "Part 2: Hỏi & Đáp",
    badge: "TOEIC",
    icon: "messageSquare",
    descEn: "Listen to a question or statement and pick the most appropriate of 3 responses.",
    descVi: "Nghe 1 câu hỏi hoặc phát biểu và chọn câu phản hồi hợp lý nhất trong 3 đáp án (A, B, C).",
  },
  {
    id: "PART_3",
    labelEn: "Part 3: Conversations",
    labelVi: "Part 3: Hội thoại ngắn",
    badge: "TOEIC",
    icon: "users",
    descEn: "Listen to short dialogue between 2-3 speakers and answer 3 comprehension questions.",
    descVi: "Nghe đoạn đối thoại giữa 2 hoặc 3 người và trả lời chùm 3 câu hỏi trắc nghiệm.",
  },
  {
    id: "PART_4",
    labelEn: "Part 4: Short Talks",
    labelVi: "Part 4: Bài nói ngắn",
    badge: "TOEIC",
    icon: "mic",
    descEn: "Listen to a short monologue (announcement, news, speech) and answer 3 questions.",
    descVi: "Nghe một bài nói đơn (thông báo, bản tin, bài diễn văn...) và trả lời 3 câu hỏi trắc nghiệm.",
  },
  {
    id: "DICTATION",
    labelEn: "Dictation Practice",
    labelVi: "Nghe chép chính tả",
    badge: "Skill",
    icon: "pencil",
    descEn: "Listen segment by segment, fill in blanks and train intensive listening precision.",
    descVi: "Luyện nghe chép chính tả phân đoạn, điền từ vào chỗ trống và tăng độ nhạy âm thanh.",
  },

];

const ITEMS_PER_PAGE = 9;

type ActiveWorkspace =
  | { type: "PART_1"; item?: Part1Item }
  | { type: "PART_2"; item?: Part2Item }
  | { type: "PART_3"; item?: Part3Item }
  | { type: "PART_4"; item?: Part4Item }
  | { type: "DICTATION"; item: DictationItem }
  | null;

export default function ListeningAppPage() {
  const { i18n } = useTranslation();
  const searchParams = useSearchParams();
  const historyView = searchParams.get('view') === 'history';
  const isVietnamese = i18n.language === "vi";

  const catalog = readListeningCatalog(new URLSearchParams(searchParams.toString()));
  const { tab: activeTab, contexts: selectedContextIds, grammarIds: selectedGrammarIds, page, difficulties: difficultyFilters, cefrs: cefrFilters, subtypes: subTypeFilters } = catalog;
  const [activeWorkspace, setActiveWorkspace] = useState<ActiveWorkspace>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const userId = useAuthStore(state => state.user?.user_id);
  const resumeId = searchParams.get('session_id') || undefined;
  const isSetup = searchParams.get('practice') === '1';
  const setupExerciseId = searchParams.get('exercise_id') || undefined;
  const navigateHistory = (patch: Record<string, string | null>) => {
    const params = new URLSearchParams(window.location.search);
    for (const [key, value] of Object.entries(patch)) {
      if (value === null) params.delete(key);
      else params.set(key, value);
    }
    window.history.pushState(null, '', `${window.location.pathname}?${params}`);
  };
  const openWorkspace = (workspace: NonNullable<ActiveWorkspace>) => {
    setActiveWorkspace(workspace);
    const params = new URLSearchParams(window.location.search);
    params.set('tab', workspace.type); params.set('practice', '1'); params.delete('session_id');
    if (workspace.item?._id) params.set('exercise_id', workspace.item._id); else params.delete('exercise_id');
    window.history.pushState(null, '', `${window.location.pathname}?${params}`);
  };



  const updateCatalog = (patch: Partial<ListeningCatalogState>) => {
    const next = listeningCatalogParams(new URLSearchParams(window.location.search), patch);
    window.history.pushState(null, "", `${window.location.pathname}?${next}${window.location.hash}`);
  };
  const setPage = (next: number) => updateCatalog({ page: next });
  const setGrammarFilters = (grammarIds: string[]) => updateCatalog({ grammarIds, page: 1 });
  const setDifficultyFilters = (difficulties: string[]) => updateCatalog({ difficulties, page: 1 });
  const setCefrFilters = (cefrs: string[]) => updateCatalog({ cefrs, page: 1 });
  const setSubTypeFilters = (subtypes: string[]) => updateCatalog({ subtypes, page: 1 });

  useEffect(() => {
    const params = new URLSearchParams(searchParams.toString());
    if (["part", "exercise_type", "topic_name"].some(key => params.has(key)) || params.get("tab")?.toUpperCase() === "TOPIC") {
      const canonical = listeningCatalogParams(params, {});
      window.history.replaceState(null, "", `${window.location.pathname}?${canonical}${window.location.hash}`);
    }
  }, [searchParams]);

  const handleTabChange = (tab: TabId) => updateCatalog({ tab, subtypes: [], page: 1 });
  const queryClient = useQueryClient();

  const prefetchTab = (tab: TabId) => {
    if (tab === activeTab) return;
    const baseParams = {
      page: 1,
      limit: ITEMS_PER_PAGE,
      ...(selectedContextIds.length > 0 ? { context_id: selectedContextIds.join(',') } : {}),
      ...(selectedGrammarIds.length > 0 ? { grammar_knowledge_id: selectedGrammarIds.join(',') } : {}),
      ...(difficultyFilters.length > 0 ? { difficulty: difficultyFilters.join(',') } : {}),
      ...(cefrFilters.length > 0 ? { cefr_level: cefrFilters.join(',') } : {}),
    };
    if (tab === "PART_1") {
      void queryClient.prefetchQuery({
        queryKey: ["listening-part1", baseParams],
        queryFn: () => listeningPracticeService.getPart1Questions(baseParams),
        staleTime: 60 * 1000,
      });
    } else if (tab === "PART_2") {
      void queryClient.prefetchQuery({
        queryKey: ["listening-part2", baseParams],
        queryFn: () => listeningPracticeService.getPart2Questions(baseParams),
        staleTime: 60 * 1000,
      });
    } else if (tab === "PART_3") {
      void queryClient.prefetchQuery({
        queryKey: ["listening-part3", baseParams],
        queryFn: () => listeningPracticeService.getPart3Conversations(baseParams),
        staleTime: 60 * 1000,
      });
    } else if (tab === "PART_4") {
      void queryClient.prefetchQuery({
        queryKey: ["listening-part4", baseParams],
        queryFn: () => listeningPracticeService.getPart4Talks(baseParams),
        staleTime: 60 * 1000,
      });
    } else if (tab === "DICTATION") {
      void queryClient.prefetchQuery({
        queryKey: ["listening-dictation", baseParams],
        queryFn: () => listeningPracticeService.getDictationExercises(baseParams),
        staleTime: 60 * 1000,
      });
    }
  };

  const subTypeCsv = subTypeFilters.join(',');
  const queryParams = {
    page,
    limit: ITEMS_PER_PAGE,
    ...(selectedContextIds.length > 0 ? { context_id: selectedContextIds.join(',') } : {}),
    ...(selectedGrammarIds.length > 0 ? { grammar_knowledge_id: selectedGrammarIds.join(',') } : {}),
    ...(difficultyFilters.length > 0 ? { difficulty: difficultyFilters.join(',') } : {}),
    ...(cefrFilters.length > 0 ? { cefr_level: cefrFilters.join(',') } : {}),
    ...(subTypeCsv
      ? activeTab === "PART_1"
        ? { picture_type: subTypeCsv }
        : activeTab === "PART_2"
        ? { question_type: subTypeCsv }
        : activeTab === "PART_3"
        ? { conversation_type: subTypeCsv }
        : activeTab === "PART_4"
        ? { talk_type: subTypeCsv }
        : {}
      : {}),
  };

  const {
    data: part1Data,
    isLoading: isPart1Loading,
    isError: isPart1Error,
    refetch: refetchPart1,
  } = useQuery({
    queryKey: ["listening-part1", queryParams],
    queryFn: () => listeningPracticeService.getPart1Questions(queryParams),
    enabled: activeTab === "PART_1" && !historyView,
    staleTime: 60 * 1000,
    placeholderData: keepPreviousData,
  });

  const {
    data: part2Data,
    isLoading: isPart2Loading,
    isError: isPart2Error,
    refetch: refetchPart2,
  } = useQuery({
    queryKey: ["listening-part2", queryParams],
    queryFn: () => listeningPracticeService.getPart2Questions(queryParams),
    enabled: activeTab === "PART_2" && !historyView,
    staleTime: 60 * 1000,
    placeholderData: keepPreviousData,
  });

  const {
    data: part3Data,
    isLoading: isPart3Loading,
    isError: isPart3Error,
    refetch: refetchPart3,
  } = useQuery({
    queryKey: ["listening-part3", queryParams],
    queryFn: () => listeningPracticeService.getPart3Conversations(queryParams),
    enabled: activeTab === "PART_3" && !historyView,
    staleTime: 60 * 1000,
    placeholderData: keepPreviousData,
  });

  const {
    data: part4Data,
    isLoading: isPart4Loading,
    isError: isPart4Error,
    refetch: refetchPart4,
  } = useQuery({
    queryKey: ["listening-part4", queryParams],
    queryFn: () => listeningPracticeService.getPart4Talks(queryParams),
    enabled: activeTab === "PART_4" && !historyView,
    staleTime: 60 * 1000,
    placeholderData: keepPreviousData,
  });

  const {
    data: dictationData,
    isLoading: isDictationLoading,
    isError: isDictationError,
    refetch: refetchDictation,
  } = useQuery({
    queryKey: ["listening-dictation", queryParams],
    queryFn: () => listeningPracticeService.getDictationExercises(queryParams),
    enabled: activeTab === "DICTATION" && !historyView,
    staleTime: 60 * 1000,
    placeholderData: keepPreviousData,
  });

  const currentLoading =
    activeTab === "PART_1"
      ? isPart1Loading
      : activeTab === "PART_2"
      ? isPart2Loading
      : activeTab === "PART_3"
      ? isPart3Loading
      : activeTab === "PART_4"
      ? isPart4Loading
      : activeTab === "DICTATION"
      ? isDictationLoading
      : false;

  const currentPagination =
    activeTab === "PART_1"
      ? part1Data?.pagination
      : activeTab === "PART_2"
      ? part2Data?.pagination
      : activeTab === "PART_3"
      ? part3Data?.pagination
      : activeTab === "PART_4"
      ? part4Data?.pagination
      : activeTab === "DICTATION"
      ? dictationData?.pagination
      : null;

  const currentError = activeTab === "PART_1" ? isPart1Error
    : activeTab === "PART_2" ? isPart2Error : activeTab === "PART_3" ? isPart3Error
    : activeTab === "PART_4" ? isPart4Error : isDictationError;
  const retryCurrent = () => {
    const retry = { PART_1: refetchPart1, PART_2: refetchPart2, PART_3: refetchPart3, PART_4: refetchPart4, DICTATION: refetchDictation };
    void retry[activeTab]();
  };
  const handleClearFilters = () => updateCatalog({ contexts: [], grammarIds: [], difficulties: [], cefrs: [], subtypes: [], page: 1 });
  const hasActiveFilters = difficultyFilters.length > 0 || cefrFilters.length > 0 || subTypeFilters.length > 0 || selectedContextIds.length > 0 || selectedGrammarIds.length > 0;

  const categoryName = (tab: TabId, value?: string) => {
    const item = LISTENING_SUBTYPES[tab].find(option => option.value === value);
    return item ? (isVietnamese ? item.vi : item.en) : (isVietnamese ? "Chưa phân loại" : "Uncategorized");
  };

  if (!historyView && (isSetup || resumeId)) {
    const tab = activeTab;
    const kind = tab === "DICTATION" ? "dictation" : tab.toLowerCase().replace('_', '') as ListeningKind;
    const catalogItems: Array<Part1Item | Part2Item | Part3Item | Part4Item | DictationItem> =
      tab === "PART_1"
        ? (part1Data?.items || [])
        : tab === "PART_2"
        ? (part2Data?.items || [])
        : tab === "PART_3"
        ? (part3Data?.items || [])
        : tab === "PART_4"
        ? (part4Data?.items || [])
        : (dictationData?.items || []);
    const item = !resumeId
      ? (activeWorkspace?.type === activeTab && activeWorkspace.item?._id === setupExerciseId
          ? activeWorkspace.item
          : setupExerciseId
          ? catalogItems.find((entry) => entry._id === setupExerciseId)
          : undefined)
      : undefined;

    const preview: ListeningSetupPreview | undefined = item
      ? {
          titleEn: item.title,
          difficulty: item.difficulty_level,
          cefrLevel: item.cefr_level,
          categoryLabel:
            tab === "PART_1" && "picture_type" in item && item.picture_type
              ? categoryName(tab, item.picture_type)
              : tab === "PART_2" && "question_type" in item && item.question_type
              ? categoryName(tab, item.question_type)
              : tab === "PART_3" && "conversation_type" in item && item.conversation_type
              ? categoryName(tab, item.conversation_type)
              : tab === "PART_4" && "talk_type" in item && item.talk_type
              ? categoryName(tab, item.talk_type)
              : undefined,
          durationSeconds:
            "audio_duration_seconds" in item
              ? item.audio_duration_seconds
              : "duration_seconds" in item
              ? item.duration_seconds
              : undefined,
          questionCount:
            "questions" in item && Array.isArray(item.questions)
              ? item.questions.length
              : undefined,
          totalSegments: "total_segments" in item ? item.total_segments : undefined,
          totalWords: "total_words" in item ? item.total_words : undefined,
        }
      : {
          difficulty: difficultyFilters.length === 1 ? difficultyFilters[0] : undefined,
          cefrLevel: cefrFilters.length === 1 ? cefrFilters[0] : undefined,
          categoryLabel: subTypeFilters.length === 1 ? categoryName(tab, subTypeFilters[0]) : undefined,
        };

    const close = () => {
      setActiveWorkspace(null);
      const params = new URLSearchParams(window.location.search); params.delete('session_id'); params.delete('practice'); params.delete('exercise_id');
      window.history.replaceState(null, '', `${window.location.pathname}?${params}`);
    };
    return <ListeningPracticeWorkspace
      key={`${userId || "guest"}:${kind}`}
      kind={kind}
      exerciseId={setupExerciseId}
      resumeId={resumeId}
      title={item ? (isVietnamese ? item.title_vi || item.title : item.title) : undefined}
      preview={preview}
      filters={{
        context_id: selectedContextIds.join(",") || undefined,
        grammar_knowledge_id: selectedGrammarIds.join(",") || undefined,
        difficulty: difficultyFilters.join(",") || undefined,
        cefr_level: cefrFilters.join(",") || undefined,
        subtype: subTypeFilters.join(",") || undefined,
      }}
      onStarted={id => { const params = new URLSearchParams(window.location.search); params.set('session_id', id); params.set('tab', tab); params.delete('practice'); params.delete('exercise_id'); window.history.replaceState(null, '', `${window.location.pathname}?${params}`); }}
      onBack={close}
    />;
  }

  const isViewingHistoryResult = historyView && Boolean(searchParams.get('result_id'));

  return (
    <main
      className={
        isViewingHistoryResult
          ? "w-full px-4 sm:px-6 lg:px-8 py-3 flex flex-col lg:h-[calc(100dvh-72px)] lg:overflow-hidden"
          : "w-full px-4 sm:px-6 lg:px-8 py-5 sm:py-7 space-y-6"
      }
    >
      {!isViewingHistoryResult && (
        <>
          <h1 className="text-3xl font-extrabold tracking-tight text-text-primary sm:text-4xl">
            {isVietnamese ? "Luyện nghe" : "Listening"}
          </h1>
      <PracticeDailyLimitNotice skill="LISTENING" />

          <nav role="tablist" aria-label={isVietnamese ? 'Điều hướng Listening' : 'Listening navigation'} className="inline-flex flex-wrap gap-1.5 rounded-2xl border border-border bg-surface p-1.5 shadow-2xs">
            <button
              type="button"
              role="tab"
              aria-selected={!historyView}
              onClick={() => navigateHistory({ view: null, result_id: null, result_kind: null })}
              className={`relative rounded-xl px-4 py-2 text-xs font-bold transition-colors duration-150 sm:text-sm cursor-pointer ${
                !historyView
                  ? 'text-white'
                  : 'text-text-secondary hover:bg-surface-subtle hover:text-text-primary'
              }`}
            >
              {!historyView && (
                <TabIndicator layoutId="listening-view-tab" className="bg-primary shadow-xs" />
              )}
              <span className="relative z-10">{isVietnamese ? 'Danh sách bài nghe' : 'Listening exercises'}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={historyView}
              onClick={() => navigateHistory({ view: 'history', result_id: null, result_kind: null })}
              className={`relative rounded-xl px-4 py-2 text-xs font-bold transition-colors duration-150 sm:text-sm cursor-pointer ${
                historyView
                  ? 'text-white'
                  : 'text-text-secondary hover:bg-surface-subtle hover:text-text-primary'
              }`}
            >
              {historyView && (
                <TabIndicator layoutId="listening-view-tab" className="bg-primary shadow-xs" />
              )}
              <span className="relative z-10">{isVietnamese ? 'Lịch sử làm bài' : 'Submission history'}</span>
            </button>
          </nav>
        </>
      )}
      {historyView ? <TabPanelContent activeKey="history"><ListeningHistory navigate={navigateHistory} /></TabPanelContent> : <>
      <PracticeModeCards<TabId>
        activeId={activeTab}
        isVi={isVietnamese}
        activeTotalCount={currentPagination?.total}
        ariaLabel={isVietnamese ? "Chế độ luyện nghe Listening" : "Listening practice modes"}
        onSelect={handleTabChange}
        items={[
          {
            id: "PART_1",
            label: "TOEIC Part 1",
            eyebrow: isVietnamese ? "Mô tả hình ảnh" : "Photographs",
            tag: "Part 1",
            description: isVietnamese
              ? "Nghe 4 câu mô tả bức tranh và chọn câu miêu tả chân thực, chính xác nhất."
              : "Listen to 4 statements about a photograph and choose the best description.",
            icon: Camera,
            tone: "indigo",
          },
          {
            id: "PART_2",
            label: "TOEIC Part 2",
            eyebrow: isVietnamese ? "Hỏi & Đáp" : "Q&A",
            tag: "Part 2",
            description: isVietnamese
              ? "Nghe 1 câu hỏi hoặc phát biểu và chọn câu phản hồi hợp lý nhất trong 3 đáp án."
              : "Listen to a question or statement and pick the most appropriate of 3 responses.",
            icon: MessageSquare,
            tone: "emerald",
          },
          {
            id: "PART_3",
            label: "TOEIC Part 3",
            eyebrow: isVietnamese ? "Hội thoại ngắn" : "Conversations",
            tag: "Part 3",
            description: isVietnamese
              ? "Nghe đoạn đối thoại giữa 2–3 người và trả lời chùm 3 câu hỏi trắc nghiệm."
              : "Listen to a short dialogue between 2–3 speakers and answer 3 questions.",
            icon: Users,
            tone: "teal",
          },
          {
            id: "PART_4",
            label: "TOEIC Part 4",
            eyebrow: isVietnamese ? "Bài nói ngắn" : "Short Talks",
            tag: "Part 4",
            description: isVietnamese
              ? "Nghe bài nói đơn (thông báo, bản tin, diễn văn...) và trả lời 3 câu hỏi."
              : "Listen to a short monologue and answer 3 comprehension questions.",
            icon: Mic,
            tone: "amber",
          },
          {
            id: "DICTATION",
            label: isVietnamese ? "Nghe chép chính tả" : "Dictation",
            eyebrow: isVietnamese ? "Luyện kỹ năng" : "Skill Drill",
            tag: "Skill",
            description: isVietnamese
              ? "Nghe chép chính tả từng đoạn, điền từ vào chỗ trống và tăng độ nhạy âm thanh."
              : "Listen segment by segment, fill in blanks and train intensive listening.",
            icon: Pencil,
            tone: "violet",
          },
        ] satisfies PracticeModeItem<TabId>[]}
      />

        <div className="space-y-4">
          <PracticeFilterBar
            isVietnamese={isVietnamese}
            searchValue={searchQuery}
            onSearchChange={setSearchQuery}
            searchPlaceholder={isVietnamese ? "Tìm kiếm bài nghe..." : "Search listening exercises..."}
            contextIds={selectedContextIds}
            onContextIdsChange={(contexts) => updateCatalog({ contexts, page: 1 })}
            contextDomain="LISTENING"
            grammarIds={selectedGrammarIds}
            onGrammarIdsChange={setGrammarFilters}
            difficulty={{
              values: difficultyFilters,
              onValuesChange: setDifficultyFilters,
            }}
            cefr={{
              values: cefrFilters,
              onValuesChange: setCefrFilters,
            }}
            extraFilters={
              LISTENING_SUBTYPES[activeTab].length > 0 ? (
                <div className="flex items-center gap-1.5 text-xs text-text-secondary">
                  <span className="font-medium">{isVietnamese ? "Phân loại:" : "Category:"}</span>
                  <AppSelect
                    multiple
                    allowClear
                    values={subTypeFilters}
                    onValuesChange={setSubTypeFilters}
                    placeholder={isVietnamese ? "Phân loại" : "Category"}
                    options={LISTENING_SUBTYPES[activeTab].map((item) => ({
                      value: item.value,
                      label: isVietnamese ? item.vi : item.en,
                    }))}
                    size="sm"
                    ariaLabel={isVietnamese ? "Phân loại" : "Category"}
                  />
                </div>
              ) : null
            }
            hasActiveFilters={Boolean(hasActiveFilters || searchQuery.trim())}
            onClearFilters={() => {
              setSearchQuery("");
              handleClearFilters();
            }}
            rightAction={
              activeTab !== "DICTATION" ? (
                <Button
                  size="sm"
                  disabled={currentLoading || currentError || !currentPagination?.total}
                  onClick={() => openWorkspace({ type: activeTab as "PART_1" | "PART_2" | "PART_3" | "PART_4" })}
                >
                  {isVietnamese ? `Luyện ngẫu nhiên ${activeTab.replace("PART_", "Part ")}` : `Random ${activeTab.replace("PART_", "Part ")} practice`}
                </Button>
              ) : null
            }
          />

          {(() => {
            const q = searchQuery.trim().toLowerCase();
            const matchSearch = (item: Record<string, unknown>) =>
              !q ||
              `${item.title || ""} ${item.title_vi || ""} ${item.topic_name || ""} ${item.picture_type || ""} ${item.question_type || ""} ${item.conversation_type || ""} ${item.talk_type || ""}`
                .toLowerCase()
                .includes(q);
            const p1Items = (part1Data?.items || []).filter((it) => matchSearch(it as unknown as Record<string, unknown>));
            const p2Items = (part2Data?.items || []).filter((it) => matchSearch(it as unknown as Record<string, unknown>));
            const p3Items = (part3Data?.items || []).filter((it) => matchSearch(it as unknown as Record<string, unknown>));
            const p4Items = (part4Data?.items || []).filter((it) => matchSearch(it as unknown as Record<string, unknown>));
            const dictItems = (dictationData?.items || []).filter((it) => matchSearch(it as unknown as Record<string, unknown>));
            const resetAll = () => {
              setSearchQuery("");
              handleClearFilters();
            };
            const visibleCount =
              activeTab === "PART_1" ? p1Items.length :
              activeTab === "PART_2" ? p2Items.length :
              activeTab === "PART_3" ? p3Items.length :
              activeTab === "PART_4" ? p4Items.length :
              dictItems.length;
            const totalCount = q ? visibleCount : (currentPagination?.total ?? 0);

            return (
              <>
                {currentPagination && (
                  <p className="text-[13px] font-medium text-text-secondary">
                    {isVietnamese
                      ? `Tổng cộng: ${totalCount} bài tập`
                      : `Total: ${totalCount} exercises`}
                  </p>
                )}

                {currentError ? (
                  <div role="alert" className="rounded-2xl border border-border bg-card p-8 text-center space-y-3">
                    <p className="text-text-secondary">{isVietnamese ? "Không tải được bài tập. Bộ lọc của bạn vẫn được giữ." : "Could not load exercises. Your filters have been kept."}</p>
                    <Button variant="outline" onClick={retryCurrent}>{isVietnamese ? "Thử lại" : "Retry"}</Button>
                  </div>
                ) : currentLoading ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {Array.from({ length: 6 }).map((_, idx) => (
                      <Card key={idx} className="dashboard-card animate-pulse">
                        <div className="h-44 bg-surface-subtle rounded-t-xl" />
                        <CardContent className="p-5 space-y-3">
                          <div className="h-4 bg-surface-subtle rounded w-3/4" />
                          <div className="h-3 bg-surface-subtle rounded w-1/2" />
                          <div className="h-8 bg-surface-subtle rounded w-full mt-4" />
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <TabPanelContent activeKey={activeTab}>
                    {activeTab === "PART_1" && (
                      !p1Items.length ? (
                        <EmptyState isVietnamese={isVietnamese} onReset={resetAll} />
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                          {p1Items.map((item) => (
                            <ListeningPart1Card
                              key={item._id}
                              item={item}
                              isVietnamese={isVietnamese}
                              categoryName={categoryName("PART_1", item.picture_type)}
                              onStartPractice={(selected) =>
                                openWorkspace({ type: "PART_1", item: selected })
                              }
                            />
                          ))}
                        </div>
                      )
                    )}

                    {activeTab === "PART_2" && (
                      !p2Items.length ? (
                        <EmptyState isVietnamese={isVietnamese} onReset={resetAll} />
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                          {p2Items.map((item) => (
                            <ListeningPracticeCard
                              key={item._id}
                              type="PART_2"
                              item={item}
                              categoryName={categoryName("PART_2", item.question_type)}
                              isVietnamese={isVietnamese}
                              onStartPractice={() => openWorkspace({ type: "PART_2", item })}
                            />
                          ))}
                        </div>
                      )
                    )}

                    {activeTab === "PART_3" && (
                      !p3Items.length ? (
                        <EmptyState isVietnamese={isVietnamese} onReset={resetAll} />
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                          {p3Items.map((item) => (
                            <ListeningPracticeCard
                              key={item._id}
                              type="PART_3"
                              item={item}
                              categoryName={categoryName("PART_3", item.conversation_type)}
                              isVietnamese={isVietnamese}
                              onStartPractice={() => openWorkspace({ type: "PART_3", item })}
                            />
                          ))}
                        </div>
                      )
                    )}

                    {activeTab === "PART_4" && (
                      !p4Items.length ? (
                        <EmptyState isVietnamese={isVietnamese} onReset={resetAll} />
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                          {p4Items.map((item) => (
                            <ListeningPracticeCard
                              key={item._id}
                              type="PART_4"
                              item={item}
                              categoryName={categoryName("PART_4", item.talk_type)}
                              isVietnamese={isVietnamese}
                              onStartPractice={() => openWorkspace({ type: "PART_4", item })}
                            />
                          ))}
                        </div>
                      )
                    )}

                    {activeTab === "DICTATION" && (
                      !dictItems.length ? (
                        <EmptyState isVietnamese={isVietnamese} onReset={resetAll} />
                      ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                          {dictItems.map((item) => (
                            <ListeningPracticeCard
                              key={item._id}
                              type="DICTATION"
                              item={item}
                              categoryName={isVietnamese ? "Nghe chép chính tả" : "Dictation"}
                              isVietnamese={isVietnamese}
                              onStartPractice={() => openWorkspace({ type: "DICTATION", item })}
                            />
                          ))}
                        </div>
                      )
                    )}
                  </TabPanelContent>
                )}
              </>
            );
          })()}

              
          {!currentLoading && !currentError && currentPagination && currentPagination.totalPages > 1 && (
            <div className="mt-8 flex justify-center">
              <Pagination
                currentPage={page}
                totalPages={currentPagination.totalPages}
                itemsPerPage={ITEMS_PER_PAGE}
                totalItems={currentPagination.total}
                itemLabel={isVietnamese ? "bài tập" : "exercises"}
                onPageChange={(newPage) => {
                  setPage(newPage);
                  window.scrollTo({ top: 120, behavior: "smooth" });
                }}
              />
            </div>
          )}
        </div>
      </>}
    </main>
  );
}

function EmptyState({
  isVietnamese,
  onReset,
}: {
  isVietnamese: boolean;
  onReset: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border p-12 text-center bg-card">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-surface-subtle text-text-tertiary mb-4">
        <Icon name="search" size={26} />
      </div>
      <h3 className="text-base font-bold text-text-primary">
        {isVietnamese ? "Chưa tìm thấy bài tập nào" : "No exercises found"}
      </h3>
      <p className="mt-1 text-xs text-text-secondary max-w-sm">
        {isVietnamese
          ? "Hiện chưa có bài tập nào phù hợp với bộ lọc đã chọn. Hãy thử điều chỉnh hoặc xóa bộ lọc."
          : "There are no exercises matching your selected filter criteria. Try resetting your filters."}
      </p>
      <Button variant="outline" size="sm" onClick={onReset} className="mt-4 gap-2">
        <Icon name="refreshCw" size={14} />
        {isVietnamese ? "Xóa bộ lọc tìm kiếm" : "Reset Filters"}
      </Button>
    </div>
  );
}

