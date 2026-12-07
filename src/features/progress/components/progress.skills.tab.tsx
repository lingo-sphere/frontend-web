// Component phân tích kỹ năng TOEIC và tiến độ từ vựng sử dụng TanStack Query tối ưu hiệu năng hỗ trợ đa ngôn ngữ.
"use client";

import { useState, type ComponentType } from "react";
import {
  AudioLines,
  BookCheck,
  BookOpen,
  Headphones,
  Layers,
  LayoutGrid,
  Loader2,
  Mic,
  PenLine,
  RotateCcw,
} from "lucide-react";
import { useLanguage } from "@/hooks/use.language";
import { Button } from "@/components/button";
import { CardsGridSkeleton } from "@/components/skeletons/page.skeleton";
import { PronunciationDetailTab } from "@/features/progress/components/pronunciation.detail.tab";
import type { VocabStatsSummary } from "@/features/progress/hooks/use.progress.data";
import type { TimePeriod } from "@/features/progress/services/progress.service";
import {
  useAnalyzePracticeDashboardMutation,
  usePracticeDashboardQuery,
} from "@/features/progress/hooks/use.progress.query";
import {
  OverviewTab,
  ReadingDetailTab,
  ListeningDetailTab,
  GrammarDetailTab,
  WritingDetailTab,
  SpeakingDetailTab,
  VocabularyDetailTab,
  type SkillTabType,
} from "@/features/progress/components/tabs";

// Re-export helpers for backwards compatibility
export {
  SKILL_VN_MAP,
  TREND_VN_MAP,
  EXERCISE_AND_DIMENSION_MAP,
  formatSkillName,
  formatTrendName,
  formatDimensionName,
} from "@/features/progress/components/progress.helpers";

export type { SkillTabType };

export interface ProgressSkillsTabProps {
  listeningScore: number;
  readingScore: number;
  speakingScore?: number;
  writingScore?: number;
  selectedSkillsType?: string;
  vocabStats: VocabStatsSummary;
  onNavigate: (path: string) => void;
  userId?: string;
}

const SKILL_TABS: Array<{
  id: SkillTabType;
  labelVi: string;
  labelEn: string;
  icon: ComponentType<{ size?: number; strokeWidth?: number; className?: string }>;
  activeClass: string;
}> = [
  {
    id: "overview",
    labelVi: "Tổng quan",
    labelEn: "Overview",
    icon: LayoutGrid,
    activeClass: "bg-primary text-white shadow-xs",
  },
  {
    id: "reading",
    labelVi: "Đọc hiểu",
    labelEn: "Reading",
    icon: BookOpen,
    activeClass: "bg-blue-600 text-white shadow-xs",
  },
  {
    id: "listening",
    labelVi: "Nghe hiểu",
    labelEn: "Listening",
    icon: Headphones,
    activeClass: "bg-sky-600 text-white shadow-xs",
  },
  {
    id: "grammar",
    labelVi: "Ngữ pháp",
    labelEn: "Grammar",
    icon: BookCheck,
    activeClass: "bg-amber-600 text-white shadow-xs",
  },
  {
    id: "writing",
    labelVi: "Viết",
    labelEn: "Writing",
    icon: PenLine,
    activeClass: "bg-violet-600 text-white shadow-xs",
  },
  {
    id: "speaking",
    labelVi: "Nói",
    labelEn: "Speaking",
    icon: Mic,
    activeClass: "bg-rose-600 text-white shadow-xs",
  },
  {
    id: "vocabulary",
    labelVi: "Từ vựng",
    labelEn: "Vocabulary",
    icon: Layers,
    activeClass: "bg-purple-600 text-white shadow-xs",
  },
  {
    id: "pronunciation",
    labelVi: "Ngữ âm",
    labelEn: "Pronunciation",
    icon: AudioLines,
    activeClass: "bg-emerald-600 text-white shadow-xs",
  },
];

const PERIOD_OPTIONS: Array<{
  id: TimePeriod;
  labelVi: string;
  labelEn: string;
}> = [
  { id: "today", labelVi: "Hôm nay", labelEn: "Today" },
  { id: "7d", labelVi: "7 ngày", labelEn: "7d" },
  { id: "30d", labelVi: "30 ngày", labelEn: "30d" },
  { id: "90d", labelVi: "90 ngày", labelEn: "90d" },
  { id: "all", labelVi: "Tất cả", labelEn: "All" },
];

export function ProgressSkillsTab({
  listeningScore,
  readingScore,
  vocabStats,
  onNavigate,
  userId,
}: ProgressSkillsTabProps) {
  const { isVietnamese } = useLanguage();
  const isVi = isVietnamese;
  const [activeSkillTab, setActiveSkillTab] =
    useState<SkillTabType>("overview");
  const [selectedPeriod, setSelectedPeriod] = useState<TimePeriod>("7d");
  const {
    data: dashboardDataRes,
    isLoading: loadingDashboard,
    isFetching: fetchingDashboard,
    isPlaceholderData,
    isError: dashboardError,
    refetch: refetchDashboard,
  } = usePracticeDashboardQuery(userId, selectedPeriod, Boolean(userId));
  const analyzeMutation = useAnalyzePracticeDashboardMutation(
    userId,
    selectedPeriod,
  );
  const dashboardData = dashboardDataRes || null;
  const currentSummary = dashboardData?.analytics
    ? { skills: dashboardData.analytics.skills }
    : null;
  const allWeaknesses = dashboardData?.analytics?.weaknesses || [];
  const loadingWeaknesses = loadingDashboard;

  const readingStats = currentSummary?.skills?.reading;
  const listeningStats = currentSummary?.skills?.listening;
  const grammarStats = currentSummary?.skills?.grammar;
  const writingStats = currentSummary?.skills?.writing;
  const speakingStats = currentSummary?.skills?.speaking;
  const pronunciationStats = currentSummary?.skills?.pronunciation;

  if (!userId) {
    return <CardsGridSkeleton count={6} />;
  }

  const needsPracticeDashboard =
    activeSkillTab !== "vocabulary" && activeSkillTab !== "pronunciation";
  const isSwitchingPeriod =
    Boolean(dashboardData) && (isPlaceholderData || fetchingDashboard);

  const staleSnapshotLabel = dashboardData?.as_of
    ? new Date(dashboardData.as_of).toLocaleString(isVi ? "vi-VN" : "en-US", {
        timeZone: "Asia/Ho_Chi_Minh",
      })
    : isVi
      ? "trước đó"
      : "earlier";

  return (
    <div className="space-y-5">
      {/* Thanh điều khiển hợp nhất: Chọn kỹ năng + Bộ lọc thời gian (UTC+7) */}
      <div className="flex flex-col gap-2.5 xl:flex-row xl:items-center xl:justify-between rounded-2xl border border-border/80 bg-card p-2 shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-none">
        <div
          role="tablist"
          aria-label={isVi ? "Kỹ năng luyện tập" : "Practice skills"}
          className="flex items-center gap-1 overflow-x-auto scrollbar-none"
        >
          {SKILL_TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeSkillTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveSkillTab(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold whitespace-nowrap transition-colors duration-150 cursor-pointer active:scale-[0.96] ${
                  isActive
                    ? tab.activeClass
                    : "text-text-secondary hover:bg-surface-subtle hover:text-text-primary"
                }`}
              >
                <Icon size={14} strokeWidth={2} />
                <span>{isVi ? tab.labelVi : tab.labelEn}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-2 xl:justify-end shrink-0 border-t border-border/60 pt-2 xl:border-t-0 xl:pt-0">
          {needsPracticeDashboard && isSwitchingPeriod && (
            <Loader2
              aria-label={isVi ? "Đang cập nhật" : "Updating"}
              className="h-3.5 w-3.5 animate-spin text-primary shrink-0"
            />
          )}
          <div
            title={isVi ? "Thống kê theo giờ Việt Nam (UTC+7)" : "Calculated in Vietnam Time (UTC+7)"}
            className="inline-flex items-center gap-0.5 rounded-xl bg-surface-subtle/85 p-1"
          >
            {PERIOD_OPTIONS.map((period) => {
              const isSelected = selectedPeriod === period.id;
              return (
                <button
                  key={period.id}
                  type="button"
                  onClick={() => setSelectedPeriod(period.id)}
                  className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition-colors duration-150 cursor-pointer whitespace-nowrap ${
                    isSelected
                      ? "bg-card text-primary shadow-2xs ring-1 ring-border/70"
                      : "text-text-secondary hover:text-text-primary"
                  }`}
                >
                  {isVi ? period.labelVi : period.labelEn}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Nội dung theo Tab đang chọn */}
      {needsPracticeDashboard ? (
        loadingDashboard && !dashboardData ? (
          <CardsGridSkeleton count={6} />
        ) : !dashboardData ? (
          <div
            role="alert"
            className="flex flex-col items-start gap-3 rounded-2xl border border-border bg-card p-5 sm:flex-row sm:items-center sm:justify-between"
          >
            <p className="text-sm text-text-secondary">
              {isVi
                ? "Chưa tải được thống kê luyện tập. Vui lòng thử lại."
                : "Could not load practice statistics. Please try again."}
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void refetchDashboard()}
              className="gap-1.5 shrink-0"
            >
              <RotateCcw size={13} />
              <span>{isVi ? "Thử lại" : "Retry"}</span>
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {dashboardError && (
              <p
                role="alert"
                className="text-xs text-amber-700 dark:text-amber-400"
              >
                {isVi
                  ? `Chưa cập nhật được dữ liệu mới. Đang hiển thị bản lúc ${staleSnapshotLabel}.`
                  : `Could not refresh latest data. Showing snapshot from ${staleSnapshotLabel}.`}
              </p>
            )}
            <div
              className={
                isSwitchingPeriod
                  ? "opacity-60 transition-opacity duration-150"
                  : "transition-opacity duration-150"
              }
            >
              {activeSkillTab === "overview" && (
                <OverviewTab
                  period={selectedPeriod}
                  readingStats={readingStats}
                  listeningStats={listeningStats}
                  grammarStats={grammarStats}
                  writingStats={writingStats}
                  speakingStats={speakingStats}
                  pronunciationStats={pronunciationStats}
                  vocabStats={vocabStats}
                  listeningScore={listeningScore}
                  readingScore={readingScore}
                  weaknesses={allWeaknesses}
                  loadingWeaknesses={loadingWeaknesses}
                  dashboardData={dashboardData}
                  loadingDashboard={loadingDashboard}
                  onAnalyzeAI={() => analyzeMutation.mutate()}
                  isAnalyzingAI={analyzeMutation.isPending}
                  onNavigate={onNavigate}
                  onSelectSkillTab={(tab) => setActiveSkillTab(tab)}
                />
              )}

              {activeSkillTab === "reading" && (
                <ReadingDetailTab
                  stats={readingStats}
                  period={selectedPeriod}
                  userId={userId}
                  dashboardData={dashboardData}
                  onNavigate={onNavigate}
                />
              )}

              {activeSkillTab === "listening" && (
                <ListeningDetailTab
                  stats={listeningStats}
                  period={selectedPeriod}
                  userId={userId}
                  dashboardData={dashboardData}
                  onNavigate={onNavigate}
                />
              )}

              {activeSkillTab === "grammar" && (
                <GrammarDetailTab
                  stats={grammarStats}
                  period={selectedPeriod}
                  userId={userId}
                  dashboardData={dashboardData}
                  onNavigate={onNavigate}
                />
              )}

              {activeSkillTab === "writing" && (
                <WritingDetailTab
                  stats={writingStats}
                  period={selectedPeriod}
                  userId={userId}
                  dashboardData={dashboardData}
                  onNavigate={onNavigate}
                />
              )}

              {activeSkillTab === "speaking" && (
                <SpeakingDetailTab
                  stats={speakingStats}
                  period={selectedPeriod}
                  userId={userId}
                  dashboardData={dashboardData}
                  onNavigate={onNavigate}
                />
              )}
            </div>
          </div>
        )
      ) : null}

      {activeSkillTab === "vocabulary" && (
        <VocabularyDetailTab
          period={selectedPeriod}
          stats={vocabStats}
          onNavigate={onNavigate}
        />
      )}

      {activeSkillTab === "pronunciation" && (
        <PronunciationDetailTab
          userId={userId}
          period={selectedPeriod}
          onNavigate={onNavigate}
        />
      )}
    </div>
  );
}

export default ProgressSkillsTab;
