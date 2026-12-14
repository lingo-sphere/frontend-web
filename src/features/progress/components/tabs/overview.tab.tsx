// Thành phần tổng quan tiến độ kỹ năng — bố cục gọn gàng, không trùng lặp, màu sắc trực quan theo từng kỹ năng.
"use client";

import { useState, useMemo, type ComponentType } from "react";
import {
  Activity,
  ArrowRight,
  AudioLines,
  BookCheck,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock,
  Compass,
  Headphones,
  History,
  Layers,
  Mic,
  PenLine,
  Target,
  Zap,
} from "lucide-react";
import { useLanguage } from "@/hooks/use.language";
import { Button } from "@/components/button";
import { useVocabularyDashboard } from "@/features/vocabulary/hooks/use.vocabulary.dashboard";
import {
  AiDiagnosisPanel,
  type UnifiedWeaknessItem,
} from "@/features/progress/components/ai.diagnosis.panel";
import type { VocabStatsSummary } from "@/features/progress/hooks/use.progress.data";
import type {
  SkillStats,
  WeaknessAnalysis,
  PracticeDashboardData,
  RecentHistoryItem,
  TimePeriod,
} from "@/features/progress/services/progress.service";
import {
  formatDimensionName,
  formatSkillName,
  resolveDimensionLabel,
} from "@/features/progress/components/progress.helpers";

export type SkillTabType =
  | "overview"
  | "reading"
  | "listening"
  | "grammar"
  | "writing"
  | "speaking"
  | "vocabulary"
  | "pronunciation";

export interface OverviewTabProps {
  period?: TimePeriod;
  readingStats?: SkillStats;
  listeningStats?: SkillStats;
  grammarStats?: SkillStats;
  writingStats?: SkillStats;
  speakingStats?: SkillStats;
  pronunciationStats?: SkillStats;
  vocabStats: VocabStatsSummary;
  listeningScore: number;
  readingScore: number;
  weaknesses?: WeaknessAnalysis[];
  loadingWeaknesses?: boolean;
  dashboardData?: PracticeDashboardData | null;
  loadingDashboard?: boolean;
  onAnalyzeAI?: () => void;
  isAnalyzingAI?: boolean;
  onNavigate: (path: string) => void;
  onSelectSkillTab: (tab: SkillTabType) => void;
}

function getVietnamTodayKey(): string {
  return new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10);
}

function formatVietnamDateTime(
  value?: string | Date,
  isVi: boolean = true
): string {
  if (!value) return "--";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "--";
  return date.toLocaleString(isVi ? "vi-VN" : "en-US", {
    timeZone: "Asia/Ho_Chi_Minh",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const KNOWN_SKILLS = new Set([
  "grammar",
  "reading",
  "listening",
  "writing",
  "speaking",
  "pronunciation",
  "vocabulary",
]);

function resolveWeaknessSkill(w: Record<string, any>): string {
  const skillCandidate = String(w?.skill || w?.domain || "")
    .trim()
    .toLowerCase();
  if (KNOWN_SKILLS.has(skillCandidate)) return skillCandidate;
  const typeCandidate = String(w?.weakness_type || "")
    .trim()
    .toLowerCase();
  if (KNOWN_SKILLS.has(typeCandidate)) return typeCandidate;
  return skillCandidate || typeCandidate || "general";
}

function resolveWeaknessIdentityKey(w: Record<string, any>): string {
  const skill = resolveWeaknessSkill(w);
  const rawId = String(
    w?.dimension_id ||
      w?.target_id ||
      w?.topic_name ||
      w?.dimension_name ||
      ""
  )
    .trim()
    .toLowerCase();
  return `${skill}:${rawId}`;
}

function resolveWeaknessNameKey(w: Record<string, any>): string | null {
  const skill = resolveWeaknessSkill(w);
  const name = String(
    w?.display_topic || w?.topic_name || w?.dimension_name || ""
  )
    .trim()
    .toLowerCase();
  return name ? `${skill}:name:${name}` : null;
}

type SkillIconComponent = ComponentType<{
  size?: number;
  strokeWidth?: number;
  className?: string;
}>;

interface SkillTheme {
  icon: SkillIconComponent;
  iconBoxClass: string;
  barClass: string;
  hoverBorderClass: string;
}

function getSkillTheme(skill: string): SkillTheme {
  switch (skill.toLowerCase()) {
    case "reading":
      return {
        icon: BookOpen,
        iconBoxClass:
          "bg-blue-500/12 text-blue-600 ring-1 ring-blue-500/20 dark:bg-blue-500/15 dark:text-blue-400",
        barClass: "bg-gradient-to-r from-blue-500 to-indigo-500",
        hoverBorderClass: "hover:border-blue-400/60",
      };
    case "listening":
      return {
        icon: Headphones,
        iconBoxClass:
          "bg-sky-500/12 text-sky-600 ring-1 ring-sky-500/20 dark:bg-sky-500/15 dark:text-sky-400",
        barClass: "bg-gradient-to-r from-sky-500 to-cyan-500",
        hoverBorderClass: "hover:border-sky-400/60",
      };
    case "grammar":
      return {
        icon: BookCheck,
        iconBoxClass:
          "bg-amber-500/12 text-amber-600 ring-1 ring-amber-500/20 dark:bg-amber-500/15 dark:text-amber-400",
        barClass: "bg-gradient-to-r from-amber-500 to-orange-500",
        hoverBorderClass: "hover:border-amber-400/60",
      };
    case "writing":
      return {
        icon: PenLine,
        iconBoxClass:
          "bg-violet-500/12 text-violet-600 ring-1 ring-violet-500/20 dark:bg-violet-500/15 dark:text-violet-400",
        barClass: "bg-gradient-to-r from-violet-500 to-purple-500",
        hoverBorderClass: "hover:border-violet-400/60",
      };
    case "speaking":
      return {
        icon: Mic,
        iconBoxClass:
          "bg-rose-500/12 text-rose-600 ring-1 ring-rose-500/20 dark:bg-rose-500/15 dark:text-rose-400",
        barClass: "bg-gradient-to-r from-rose-500 to-pink-500",
        hoverBorderClass: "hover:border-rose-400/60",
      };
    case "pronunciation":
      return {
        icon: AudioLines,
        iconBoxClass:
          "bg-emerald-500/12 text-emerald-600 ring-1 ring-emerald-500/20 dark:bg-emerald-500/15 dark:text-emerald-400",
        barClass: "bg-gradient-to-r from-emerald-500 to-teal-500",
        hoverBorderClass: "hover:border-emerald-400/60",
      };
    case "vocabulary":
      return {
        icon: Layers,
        iconBoxClass:
          "bg-purple-500/12 text-purple-600 ring-1 ring-purple-500/20 dark:bg-purple-500/15 dark:text-purple-400",
        barClass: "bg-gradient-to-r from-purple-500 to-fuchsia-500",
        hoverBorderClass: "hover:border-purple-400/60",
      };
    default:
      return {
        icon: Activity,
        iconBoxClass:
          "bg-primary/12 text-primary ring-1 ring-primary/20",
        barClass: "bg-primary",
        hoverBorderClass: "hover:border-primary/50",
      };
  }
}

function getScoreBadgeClass(
  scorePct: number | null,
  isPassed?: boolean
): string {
  if (scorePct !== null) {
    if (scorePct >= 80) {
      return "bg-emerald-500/12 text-emerald-700 ring-emerald-500/20 dark:text-emerald-300";
    }
    if (scorePct >= 60) {
      return "bg-amber-500/12 text-amber-700 ring-amber-500/20 dark:text-amber-300";
    }
    return "bg-rose-500/12 text-rose-700 ring-rose-500/20 dark:text-rose-300";
  }
  if (isPassed === true) {
    return "bg-emerald-500/12 text-emerald-700 ring-emerald-500/20 dark:text-emerald-300";
  }
  return "bg-surface-subtle text-text-secondary ring-border/70";
}

function extractNumericPercent(
  scoreDisplay?: string,
  score?: number | null,
  accuracy?: number | null
): number | null {
  if (typeof accuracy === "number") return Math.round(accuracy);
  if (typeof score === "number") return Math.round(score);
  if (scoreDisplay) {
    const match = scoreDisplay.match(/(\d+(?:\.\d+)?)\s*(?:%|\/100)/);
    if (match) return Math.round(Number(match[1]));
  }
  return null;
}

export function OverviewTab({
  period = "7d",
  readingStats,
  listeningStats,
  grammarStats,
  writingStats,
  speakingStats,
  pronunciationStats,
  vocabStats,
  weaknesses = [],
  dashboardData,
  onAnalyzeAI,
  isAnalyzingAI = false,
  onNavigate,
  onSelectSkillTab,
}: OverviewTabProps) {
  const { isVietnamese } = useLanguage();
  const isVi = isVietnamese;
  const { data: vocabDashboard } = useVocabularyDashboard(period);

  const rolling = dashboardData?.growth_analytics?.rolling_performance;
  const timeGrowth = dashboardData?.growth_analytics?.time_growth;
  const activity = dashboardData?.growth_analytics?.activity_overview;

  const isClassifiedContext = (id?: string | null, name?: string | null) => {
    const k = String(id || "")
      .trim()
      .toLowerCase();
    const n = String(name || "")
      .trim()
      .toLowerCase();
    return (
      Boolean(k) &&
      k !== "general" &&
      k !== "unknown" &&
      k !== "unclassified" &&
      !n.includes("chưa phân loại") &&
      n !== "unclassified"
    );
  };

  const contextPerf = useMemo(
    () =>
      (dashboardData?.growth_analytics?.context_performance || [])
        .filter((c) => {
          if (!isClassifiedContext(c.context_id, c.context_name)) return false;
          const wrongCount = Math.max(0, c.total_questions - c.correct_count);
          return Math.round(c.accuracy) < 100 || wrongCount > 0;
        })
        .sort((a, b) => {
          const accDiff = Math.round(a.accuracy) - Math.round(b.accuracy);
          if (accDiff !== 0) return accDiff;
          const wrongA = Math.max(0, a.total_questions - a.correct_count);
          const wrongB = Math.max(0, b.total_questions - b.correct_count);
          return wrongB - wrongA;
        })
        .slice(0, 5),
    [dashboardData?.growth_analytics?.context_performance]
  );

  const recentHistory = dashboardData?.recent_history || [];
  const [hoveredSparklineIndex, setHoveredSparklineIndex] = useState<
    number | null
  >(null);

  const todayKey = getVietnamTodayKey();

  const studyTimeText = activity?.this_week_time_formatted || "0m";
  const exercisesCount = activity?.this_week_exercises ?? 0;
  const questionsCount = activity?.this_week_questions ?? 0;
  const studiedWordsCount =
    vocabDashboard?.summary?.total_words ?? vocabStats?.learned_words ?? 0;
  const studyVelocityText = Number(timeGrowth?.study_velocity ?? 0).toFixed(1);

  const hasQuestionAttempts = questionsCount > 0;
  const accuracyValue = hasQuestionAttempts
    ? (activity?.this_week_accuracy ??
      rolling?.lifetime_accuracy ??
      rolling?.recent_accuracy ??
      null)
    : null;
  const roundedOverallAccuracy =
    typeof accuracyValue === "number" ? Math.round(accuracyValue) : null;

  const deltaAccuracy =
    period === "all" || !timeGrowth?.has_accuracy_comparison
      ? null
      : (timeGrowth?.overall_delta_accuracy ?? 0);

  const listeningDictationWords = listeningStats?.dictation_words ?? 0;
  const listeningQuestions = listeningStats?.total_questions ?? 0;
  const listeningIsDictationOnly =
    listeningQuestions === 0 && listeningDictationWords > 0;
  const listeningHasData = Boolean(
    listeningStats?.has_data ||
      listeningQuestions > 0 ||
      listeningDictationWords > 0
  );
  const listeningAttempts = listeningStats?.total_attempts ?? 0;

  const writingGraded = writingStats?.graded_attempts ?? 0;
  const writingAttempts = writingStats?.total_attempts ?? 0;
  const writingHasData = Boolean(writingStats?.has_data || writingGraded > 0);

  const speakingGraded = speakingStats?.graded_attempts ?? 0;
  const speakingAttempts = speakingStats?.total_attempts ?? 0;
  const speakingHasData = Boolean(
    speakingStats?.has_data || speakingGraded > 0
  );

  const skillCards: Array<{
    key: SkillTabType;
    label: string;
    hasData: boolean;
    volumeText: string;
    metricValue: number | null;
    unit: string;
  }> = [
    {
      key: "reading",
      label: isVi ? "Đọc hiểu" : "Reading",
      hasData: Boolean(
        readingStats?.has_data || (readingStats?.total_questions ?? 0) > 0
      ),
      volumeText: `${readingStats?.total_attempts || 0} ${isVi ? "lượt" : "sessions"}${
        (readingStats?.total_questions ?? 0) > 0
          ? ` · ${readingStats?.total_questions} ${isVi ? "câu" : "qs"}`
          : ""
      }`,
      metricValue: readingStats?.accuracy ?? null,
      unit: "%",
    },
    {
      key: "listening",
      label: isVi ? "Nghe hiểu" : "Listening",
      hasData: listeningHasData,
      volumeText: listeningIsDictationOnly
        ? `${listeningAttempts} ${isVi ? "lượt" : "sessions"} · ${listeningDictationWords} ${isVi ? "ô chính tả" : "blanks"}`
        : `${listeningAttempts} ${isVi ? "lượt" : "sessions"}${
            listeningQuestions > 0
              ? ` · ${listeningQuestions} ${isVi ? "câu" : "qs"}`
              : ""
          }${
            listeningDictationWords > 0
              ? ` · ${listeningDictationWords} ${isVi ? "ô chính tả" : "blanks"}`
              : ""
          }`,
      metricValue: listeningIsDictationOnly
        ? (listeningStats?.dictation_accuracy ??
          listeningStats?.accuracy ??
          null)
        : (listeningStats?.accuracy ?? null),
      unit: "%",
    },
    {
      key: "grammar",
      label: isVi ? "Ngữ pháp" : "Grammar",
      hasData: Boolean(
        grammarStats?.has_data || (grammarStats?.total_questions ?? 0) > 0
      ),
      volumeText: `${grammarStats?.total_attempts || 0} ${isVi ? "lượt" : "sessions"}${
        (grammarStats?.total_questions ?? 0) > 0
          ? ` · ${grammarStats?.total_questions} ${isVi ? "câu" : "qs"}`
          : ""
      }`,
      metricValue: grammarStats?.accuracy ?? null,
      unit: "%",
    },
    {
      key: "writing",
      label: isVi ? "Viết" : "Writing",
      hasData: writingHasData,
      volumeText:
        writingAttempts > 0
          ? `${writingAttempts} ${isVi ? "lượt" : "sessions"} · ${writingGraded} ${isVi ? "bài chấm" : "graded"}`
          : isVi
            ? "Chưa có bài chấm"
            : "No graded essays",
      metricValue: writingHasData ? (writingStats?.accuracy ?? null) : null,
      unit: "/100",
    },
    {
      key: "speaking",
      label: isVi ? "Nói" : "Speaking",
      hasData: speakingHasData,
      volumeText:
        speakingAttempts > 0
          ? `${speakingAttempts} ${isVi ? "lượt" : "sessions"} · ${speakingGraded} ${isVi ? "bài chấm" : "graded"}`
          : isVi
            ? "Chưa có bài chấm"
            : "No graded talks",
      metricValue: speakingHasData ? (speakingStats?.accuracy ?? null) : null,
      unit: "/100",
    },
    {
      key: "pronunciation",
      label: isVi ? "Ngữ âm" : "Pronunciation",
      hasData: Boolean(
        pronunciationStats?.has_data ||
          (pronunciationStats?.total_questions ?? 0) > 0
      ),
      volumeText: `${pronunciationStats?.total_attempts || 0} ${isVi ? "lượt" : "sessions"}${
        (pronunciationStats?.total_questions ?? 0) > 0
          ? ` · ${pronunciationStats?.total_questions} ${isVi ? "câu" : "qs"}`
          : ""
      }`,
      metricValue: pronunciationStats?.accuracy ?? null,
      unit: "%",
    },
  ];

  // Hợp nhất điểm yếu từ top_weaknesses (AI) và analytics.weaknesses — loại bỏ trùng lặp tuyệt đối
  const unifiedWeaknesses = useMemo<UnifiedWeaknessItem[]>(() => {
    const aiTopList = (dashboardData?.top_weaknesses || []) as Array<
      Record<string, any>
    >;
    const analyticsList = (
      dashboardData?.analytics?.weaknesses?.length
        ? dashboardData.analytics.weaknesses
        : weaknesses
    ) as Array<Record<string, any>>;

    const merged: Array<Record<string, any>> = [];
    const indexByKey = new Map<string, number>();

    const registerItem = (item: Record<string, any>, isPrimary: boolean) => {
      const wt = String(item?.weakness_type || "")
        .trim()
        .toLowerCase();
      const sk = String(item?.skill || item?.domain || "")
        .trim()
        .toLowerCase();
      if (wt === "context" || sk === "context") return;

      const idKey = resolveWeaknessIdentityKey(item);
      const nameKey = resolveWeaknessNameKey(item);
      const aliases: string[] = Array.isArray(item.target_aliases)
        ? item.target_aliases.map(
            (a: unknown) =>
              `${resolveWeaknessSkill(item)}:${String(a).trim().toLowerCase()}`
          )
        : [];

      const existingIdx =
        indexByKey.get(idKey) ??
        (nameKey ? indexByKey.get(nameKey) : undefined) ??
        aliases.map((a) => indexByKey.get(a)).find((v) => v !== undefined);

      if (existingIdx !== undefined) {
        const current = merged[existingIdx];
        const currentSkill = resolveWeaknessSkill(current);
        const incomingSkill = resolveWeaknessSkill(item);
        merged[existingIdx] = isPrimary
          ? {
              ...current,
              ...item,
              skill: KNOWN_SKILLS.has(incomingSkill)
                ? incomingSkill
                : currentSkill,
              ai_insights: item.ai_insights || current.ai_insights,
              grammar_knowledge:
                item.grammar_knowledge || current.grammar_knowledge,
            }
          : {
              ...item,
              ...current,
              skill: KNOWN_SKILLS.has(currentSkill)
                ? currentSkill
                : incomingSkill,
              ai_insights: current.ai_insights || item.ai_insights,
              grammar_knowledge:
                current.grammar_knowledge || item.grammar_knowledge,
            };
        indexByKey.set(idKey, existingIdx);
        if (nameKey) indexByKey.set(nameKey, existingIdx);
        aliases.forEach((a) => indexByKey.set(a, existingIdx));
        return;
      }

      const nextIdx = merged.length;
      merged.push(item);
      indexByKey.set(idKey, nextIdx);
      if (nameKey) indexByKey.set(nameKey, nextIdx);
      aliases.forEach((a) => indexByKey.set(a, nextIdx));
    };

    aiTopList.forEach((w) => registerItem(w, true));
    analyticsList.forEach((w) => registerItem(w, false));
    return merged as UnifiedWeaknessItem[];
  }, [
    dashboardData?.top_weaknesses,
    dashboardData?.analytics?.weaknesses,
    weaknesses,
  ]);

  const sparkline = rolling?.recent_scores_sparkline || [];
  const sparklineDetails = rolling?.sparkline_details || [];
  const sparklineCorrect = sparkline.filter((s: number) => s === 100).length;

  const formatSparklineDetailSummary = (idx: number) => {
    const detail = sparklineDetails[idx];
    const isCorrect =
      typeof detail?.is_correct === "boolean"
        ? detail.is_correct
        : sparkline[idx] === 100;
    const skillKey = String(detail?.skill || "").toLowerCase();
    const skillLabel = skillKey ? formatSkillName(skillKey, isVi) : "";
    const rawTopic = isVi
      ? detail?.topic_vi || detail?.topic || ""
      : detail?.topic_en || detail?.topic || "";
    const formattedTopic = rawTopic ? formatDimensionName(rawTopic, isVi) : "";
    const isRedundantTopic =
      !formattedTopic ||
      formattedTopic.toLowerCase() === skillLabel.toLowerCase() ||
      formattedTopic.toLowerCase() === "general" ||
      formattedTopic.toLowerCase() === "luyện tập tổng hợp";
    const contextName =
      detail?.context_name &&
      isClassifiedContext(detail.context_name, detail.context_name)
        ? detail.context_name
        : "";
    const timeLabel = detail?.created_at
      ? formatVietnamDateTime(detail.created_at, isVi)
      : "";

    return {
      isCorrect,
      skillKey,
      skillLabel,
      topicLabel: isRedundantTopic ? "" : formattedTopic,
      contextName,
      cefrLevel: detail?.cefr_level || "",
      timeLabel,
    };
  };

  const accuracyAccent =
    roundedOverallAccuracy === null
      ? {
          iconBox:
            "bg-surface-subtle text-text-secondary ring-1 ring-border",
          text: "text-text-primary",
        }
      : roundedOverallAccuracy >= 80
        ? {
            iconBox:
              "bg-emerald-500/12 text-emerald-600 ring-1 ring-emerald-500/20 dark:bg-emerald-500/15 dark:text-emerald-400",
            text: "text-emerald-600 dark:text-emerald-400",
          }
        : roundedOverallAccuracy >= 60
          ? {
              iconBox:
                "bg-amber-500/12 text-amber-600 ring-1 ring-amber-500/20 dark:bg-amber-500/15 dark:text-amber-400",
              text: "text-amber-600 dark:text-amber-400",
            }
          : {
              iconBox:
                "bg-rose-500/12 text-rose-600 ring-1 ring-rose-500/20 dark:bg-rose-500/15 dark:text-rose-400",
              text: "text-rose-600 dark:text-rose-400",
            };

  return (
    <div className="space-y-6">
      {/* 1. Khối Tổng quan kỳ luyện tập + Dải phong độ gọn ngay chân thẻ */}
      <section className="rounded-2xl border border-border/80 bg-card shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_-12px_rgba(15,23,42,0.08)] dark:shadow-none">
        <div className="flex items-center justify-between flex-wrap gap-3 px-5 pt-5 pb-4">
          <h2 className="text-[15px] font-extrabold tracking-tight text-text-primary">
            {isVi ? "Hiệu suất luyện tập" : "Practice Performance"}
          </h2>

          <Button
            type="button"
            size="sm"
            onClick={() =>
              onNavigate(
                period === "today" ? `/practice?date=${todayKey}` : "/practice"
              )
            }
            className="h-8 rounded-xl px-3.5 text-xs font-bold gap-1.5 cursor-pointer"
          >
            <span>
              {period === "today"
                ? isVi
                  ? "Bài làm hôm nay"
                  : "Today's practice"
                : isVi
                  ? "Luyện tập ngay"
                  : "Start practice"}
            </span>
            <ArrowRight size={13} />
          </Button>
        </div>

        {/* 4 chỉ số cốt lõi trong kỳ */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 px-5 pb-5">
          {/* Thời gian học */}
          <div className="rounded-xl border border-border/70 bg-surface-subtle/45 p-3.5 flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-500/12 text-blue-600 ring-1 ring-blue-500/20 dark:bg-blue-500/15 dark:text-blue-400">
              <Clock size={18} strokeWidth={2} />
            </div>
            <div className="min-w-0">
              <span className="text-[11px] font-semibold text-text-secondary block truncate">
                {isVi ? "Thời gian học" : "Study time"}
              </span>
              <div className="mt-0.5 flex items-baseline gap-1.5 tabular-nums">
                <span className="text-xl font-black tracking-tight text-text-primary">
                  {studyTimeText}
                </span>
                {typeof activity?.time_growth_pct === "number" &&
                  activity.time_growth_pct > 0 &&
                  period !== "today" && (
                    <span className="text-[10px] font-extrabold text-emerald-600 dark:text-emerald-400">
                      +{activity.time_growth_pct}%
                    </span>
                  )}
              </div>
            </div>
          </div>

          {/* Bài hoàn thành */}
          <div className="rounded-xl border border-border/70 bg-surface-subtle/45 p-3.5 flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/12 text-emerald-600 ring-1 ring-emerald-500/20 dark:bg-emerald-500/15 dark:text-emerald-400">
              <CheckCircle2 size={18} strokeWidth={2} />
            </div>
            <div className="min-w-0">
              <span className="text-[11px] font-semibold text-text-secondary block truncate">
                {isVi ? "Bài hoàn thành" : "Completed"}
              </span>
              <div className="mt-0.5 flex items-baseline gap-1.5 tabular-nums">
                <span className="text-xl font-black tracking-tight text-text-primary">
                  {exercisesCount}
                </span>
                <span className="text-[11px] font-medium text-text-tertiary truncate">
                  · {studiedWordsCount} {isVi ? "từ" : "words"}
                </span>
              </div>
            </div>
          </div>

          {/* Câu đã làm */}
          <div className="rounded-xl border border-border/70 bg-surface-subtle/45 p-3.5 flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-violet-500/12 text-violet-600 ring-1 ring-violet-500/20 dark:bg-violet-500/15 dark:text-violet-400">
              <Zap size={18} strokeWidth={2} />
            </div>
            <div className="min-w-0">
              <span className="text-[11px] font-semibold text-text-secondary block truncate">
                {isVi ? "Câu đã làm" : "Questions"}
              </span>
              <div className="mt-0.5 flex items-baseline gap-1.5 tabular-nums">
                <span className="text-xl font-black tracking-tight text-text-primary">
                  {questionsCount}
                </span>
                {period !== "today" && (
                  <span className="text-[11px] font-medium text-text-tertiary truncate">
                    · {studyVelocityText}/{isVi ? "ngày" : "d"}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Độ chính xác */}
          <div className="rounded-xl border border-border/70 bg-surface-subtle/45 p-3.5 flex items-center gap-3">
            <div
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${accuracyAccent.iconBox}`}
            >
              <Target size={18} strokeWidth={2} />
            </div>
            <div className="min-w-0">
              <span className="text-[11px] font-semibold text-text-secondary block truncate">
                {isVi ? "Độ chính xác" : "Accuracy"}
              </span>
              <div className="mt-0.5 flex items-baseline gap-1.5 tabular-nums">
                <span
                  className={`text-xl font-black tracking-tight ${accuracyAccent.text}`}
                >
                  {roundedOverallAccuracy !== null
                    ? `${roundedOverallAccuracy}%`
                    : "--"}
                </span>
                {deltaAccuracy !== null && Math.round(deltaAccuracy) !== 0 && (
                  <span
                    className={`text-[10px] font-extrabold ${
                      deltaAccuracy > 0
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-rose-600 dark:text-rose-400"
                    }`}
                  >
                    {deltaAccuracy > 0
                      ? `+${Math.round(deltaAccuracy)}%`
                      : `${Math.round(deltaAccuracy)}%`}
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Dải phong độ gần nhất gộp gọn trong chân thẻ (không tốn thêm 1 card riêng) */}
        {sparkline.length > 0 && (
          <div className="rounded-b-2xl border-t border-border/70 bg-surface-subtle/30 px-5 py-3.5 space-y-2.5">
            <div className="flex items-center justify-between flex-wrap gap-2 text-xs">
              <div className="flex items-center flex-wrap gap-2 min-w-0">
                <span className="font-bold text-text-primary shrink-0">
                  {isVi
                    ? `Phong độ ${sparkline.length} câu gần nhất`
                    : `Last ${sparkline.length} answers`}
                </span>
                <span className="text-[11px] text-text-tertiary">
                  {isVi
                    ? "Rê vào từng vạch để xem chi tiết bài luyện tập"
                    : "Hover each bar for exercise details"}
                </span>
              </div>

              <div className="flex items-center gap-3 text-[11px] tabular-nums shrink-0">
                <span className="font-bold text-emerald-600 dark:text-emerald-400">
                  {sparklineCorrect}/{sparkline.length}{" "}
                  {isVi ? "đúng" : "correct"}
                </span>
                {typeof rolling?.recent_accuracy === "number" && (
                  <span className="text-text-secondary">
                    {isVi ? "Gần đây" : "Recent"}{" "}
                    <strong className="text-text-primary">
                      {Math.round(rolling.recent_accuracy)}%
                    </strong>
                  </span>
                )}
                {hasQuestionAttempts &&
                  typeof rolling?.lifetime_accuracy === "number" && (
                    <span className="text-text-tertiary">
                      {isVi ? "TB" : "Avg"}{" "}
                      <strong className="text-text-secondary">
                        {Math.round(rolling.lifetime_accuracy)}%
                      </strong>
                    </span>
                  )}
              </div>
            </div>

            <div className="relative flex items-center gap-1 h-4">
              {sparkline.map((val: number, idx: number) => {
                const detail = formatSparklineDetailSummary(idx);
                const isHovered = hoveredSparklineIndex === idx;
                const tooltipParts = [
                  isVi
                    ? `Câu ${idx + 1}: ${detail.isCorrect ? "Đúng" : "Sai"}`
                    : `Q${idx + 1}: ${detail.isCorrect ? "Correct" : "Wrong"}`,
                  detail.skillLabel,
                  detail.topicLabel,
                  detail.contextName,
                  detail.timeLabel,
                ].filter(Boolean);

                const clickableSkillTab = KNOWN_SKILLS.has(detail.skillKey)
                  ? (detail.skillKey as SkillTabType)
                  : null;
                const skillTheme = getSkillTheme(detail.skillKey);
                const SkillIcon = skillTheme.icon;

                const alignClass =
                  idx <= 3
                    ? "left-0"
                    : idx >= sparkline.length - 4
                      ? "right-0"
                      : "left-1/2 -translate-x-1/2";
                const arrowAlignClass =
                  idx <= 3
                    ? "left-3"
                    : idx >= sparkline.length - 4
                      ? "right-3"
                      : "left-1/2 -translate-x-1/2";

                return (
                  <div key={idx} className="relative flex-1 flex items-center h-full">
                    <button
                      type="button"
                      onMouseEnter={() => setHoveredSparklineIndex(idx)}
                      onMouseLeave={() => setHoveredSparklineIndex(null)}
                      onFocus={() => setHoveredSparklineIndex(idx)}
                      onBlur={() => setHoveredSparklineIndex(null)}
                      onClick={() => {
                        if (clickableSkillTab) onSelectSkillTab(clickableSkillTab);
                      }}
                      aria-label={tooltipParts.join(" · ")}
                      className={`w-full h-2.5 rounded-full transition-transform duration-150 focus:outline-none ${
                        clickableSkillTab ? "cursor-pointer" : "cursor-default"
                      } ${
                        isHovered
                          ? "scale-y-150 ring-2 ring-offset-1 ring-primary/45"
                          : ""
                      } ${
                        val === 100
                          ? "bg-emerald-500/90 dark:bg-emerald-400"
                          : "bg-rose-500/85 dark:bg-rose-400"
                      }`}
                    />

                    {/* Drop modal chi tiết thả xuống ngay dưới vạch đang chọn */}
                    {isHovered && (
                      <div
                        role="tooltip"
                        className={`pointer-events-none absolute top-full mt-2.5 z-40 w-64 sm:w-72 rounded-2xl border border-border/90 bg-card/98 backdrop-blur-md p-3.5 shadow-[0_12px_32px_-8px_rgba(15,23,42,0.18)] dark:shadow-[0_12px_32px_-8px_rgba(0,0,0,0.55)] space-y-2.5 text-left ${alignClass}`}
                      >
                        <div
                          aria-hidden="true"
                          className={`absolute -top-1.5 h-3 w-3 rotate-45 border-l border-t border-border/90 bg-card ${arrowAlignClass}`}
                        />

                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-extrabold text-text-primary tabular-nums">
                              {isVi ? `Câu #${idx + 1}` : `Question #${idx + 1}`}
                            </span>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                                detail.isCorrect
                                  ? "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300"
                                  : "bg-rose-500/12 text-rose-700 dark:text-rose-300"
                              }`}
                            >
                              {detail.isCorrect
                                ? isVi
                                  ? "Đúng"
                                  : "Correct"
                                : isVi
                                  ? "Sai"
                                  : "Wrong"}
                            </span>
                          </div>
                          {detail.timeLabel && (
                            <span className="text-[10px] font-medium text-text-tertiary tabular-nums">
                              {detail.timeLabel}
                            </span>
                          )}
                        </div>

                        {(detail.skillLabel || detail.cefrLevel) && (
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {detail.skillLabel && (
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-bold ${skillTheme.iconBoxClass}`}
                              >
                                <SkillIcon size={12} strokeWidth={2.2} />
                                <span>{detail.skillLabel}</span>
                              </span>
                            )}
                            {detail.cefrLevel && (
                              <span className="rounded-md bg-primary/10 px-1.5 py-0.5 text-[10px] font-extrabold text-primary">
                                {detail.cefrLevel}
                              </span>
                            )}
                          </div>
                        )}

                        {(detail.topicLabel || detail.contextName) && (
                          <div className="rounded-xl bg-surface-subtle/75 px-2.5 py-2 space-y-0.5">
                            {detail.topicLabel && (
                              <p className="text-xs font-bold text-text-primary leading-snug">
                                {detail.topicLabel}
                              </p>
                            )}
                            {detail.contextName && (
                              <p className="text-[11px] text-text-secondary leading-snug">
                                {isVi ? "Chủ đề:" : "Topic:"} {detail.contextName}
                              </p>
                            )}
                          </div>
                        )}

                        {clickableSkillTab && (
                          <div className="flex items-center justify-between pt-0.5 text-[10px] font-bold text-primary">
                            <span>
                              {isVi
                                ? `Bấm để mở tab ${detail.skillLabel}`
                                : `Click to open ${detail.skillLabel}`}
                            </span>
                            <ChevronRight size={12} />
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* 2. Lưới năng lực 6 kỹ năng (trực tiếp trên nền, sắc nét theo màu từng kỹ năng) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2 px-0.5">
          <h2 className="text-[15px] font-extrabold tracking-tight text-text-primary">
            {isVi ? "Năng lực 6 kỹ năng" : "6-Skill Mastery"}
          </h2>
          <span className="text-xs font-medium text-text-tertiary">
            {isVi
              ? "Chọn thẻ để xem phân tích sâu"
              : "Select a skill to drill down"}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {skillCards.map((item) => {
            const theme = getSkillTheme(item.key);
            const Icon = theme.icon;
            const pct =
              item.hasData && typeof item.metricValue === "number"
                ? Math.min(100, Math.max(0, Math.round(item.metricValue)))
                : 0;
            const hasScore =
              item.hasData && typeof item.metricValue === "number";

            const statusBadge = !hasScore
              ? {
                  label: isVi ? "Chưa luyện" : "No data",
                  className: "bg-surface-subtle text-text-tertiary",
                }
              : pct >= 80
                ? {
                    label: isVi ? "Tốt" : "Strong",
                    className:
                      "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
                  }
                : pct >= 60
                  ? {
                      label: isVi ? "Khá" : "Steady",
                      className:
                        "bg-amber-500/12 text-amber-700 dark:text-amber-300",
                    }
                  : {
                      label: isVi ? "Cần ôn" : "Focus",
                      className:
                        "bg-rose-500/12 text-rose-700 dark:text-rose-300",
                    };

            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onSelectSkillTab(item.key)}
                className={`group text-left rounded-2xl border border-border/80 bg-card p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_6px_18px_-10px_rgba(15,23,42,0.08)] dark:shadow-none transition-[border-color,transform] duration-150 hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer space-y-3.5 ${theme.hoverBorderClass}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${theme.iconBoxClass}`}
                    >
                      <Icon size={17} strokeWidth={2} />
                    </div>
                    <span className="text-sm font-bold text-text-primary truncate">
                      {item.label}
                    </span>
                  </div>
                  <ChevronRight
                    size={16}
                    className="text-text-tertiary transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-text-primary shrink-0"
                  />
                </div>

                <div className="flex items-baseline justify-between gap-2">
                  <div className="flex items-baseline gap-0.5 tabular-nums">
                    <span className="text-2xl font-black tracking-tight text-text-primary">
                      {hasScore ? pct : "--"}
                    </span>
                    {hasScore && (
                      <span className="text-xs font-bold text-text-tertiary">
                        {item.unit}
                      </span>
                    )}
                  </div>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${statusBadge.className}`}
                  >
                    {statusBadge.label}
                  </span>
                </div>

                <div className="space-y-1.5">
                  <div className="h-2 w-full overflow-hidden rounded-full bg-surface-subtle">
                    <div
                      className={`h-full rounded-full transition-[width] duration-500 ${theme.barClass}`}
                      style={{ width: `${hasScore ? pct : 0}%` }}
                    />
                  </div>
                  <p className="text-[11px] font-medium text-text-secondary truncate tabular-nums">
                    {item.volumeText}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. Không gian làm việc 2 cột cân đối (items-start chống khoảng trắng kéo giãn) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 items-start gap-5">
        {/* Cột trái (7/12): Chẩn đoán AI & Điểm yếu hợp nhất (không lặp lại) */}
        <div className="xl:col-span-7">
          <AiDiagnosisPanel
            summary={dashboardData?.ai_daily_summary}
            topWeaknesses={unifiedWeaknesses}
            weakTopicsCount={contextPerf.length}
            onAnalyzeAI={onAnalyzeAI}
            isAnalyzingAI={isAnalyzingAI}
            onNavigate={onNavigate}
          />
        </div>

        {/* Cột phải (5/12): Lịch sử gần đây + Hiệu quả theo chủ đề */}
        <div className="xl:col-span-5 space-y-5">
          {/* Lịch sử gần đây */}
          <section className="rounded-2xl border border-border/80 bg-card p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_-12px_rgba(15,23,42,0.08)] dark:shadow-none space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <History size={16} strokeWidth={2} />
                </div>
                <h3 className="text-[15px] font-extrabold tracking-tight text-text-primary">
                  {isVi ? "Hoạt động gần đây" : "Recent Activity"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => onNavigate("/practice")}
                className="inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline cursor-pointer"
              >
                <span>{isVi ? "Tất cả" : "All"}</span>
                <ArrowRight size={12} />
              </button>
            </div>

            {recentHistory.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border py-6 text-center text-xs text-text-tertiary">
                {isVi
                  ? "Chưa có lượt luyện tập nào trong kỳ này."
                  : "No practice sessions in this period."}
              </p>
            ) : (
              <div className="divide-y divide-border/60">
                {recentHistory.slice(0, 5).map((rawItem, idx: number) => {
                  const item = rawItem as RecentHistoryItem & {
                    completed_at?: string;
                    exercise_title?: string;
                    score?: number | null;
                    accuracy?: number | null;
                  };
                  const skillTheme = getSkillTheme(item.skill || "");
                  const SkillIcon = skillTheme.icon;
                  const skillLabel = formatSkillName(item.skill, isVi);
                  const rawTitle = String(
                    item.exercise_title || item.title || ""
                  ).trim();
                  const normTitle = rawTitle.toLowerCase();
                  const normBackendSkill = String(item.skill_label || "")
                    .trim()
                    .toLowerCase();
                  const isTitleSameAsSkill =
                    !normTitle ||
                    normTitle === skillLabel.toLowerCase() ||
                    (Boolean(normBackendSkill) &&
                      normTitle === normBackendSkill) ||
                    normTitle === formatSkillName(item.skill, true).toLowerCase() ||
                    normTitle === formatSkillName(item.skill, false).toLowerCase();

                  const displayTitle = isTitleSameAsSkill
                    ? skillLabel
                    : rawTitle;
                  const timeText = formatVietnamDateTime(
                    item.created_at || item.completed_at,
                    isVi
                  );
                  const subtitleParts = [
                    ...(isTitleSameAsSkill ? [] : [skillLabel]),
                    timeText,
                    ...(item.time_spent_formatted
                      ? [item.time_spent_formatted]
                      : []),
                  ];

                  const rawScoreDisplay =
                    typeof item.score_display === "string"
                      ? item.score_display.trim()
                      : "";
                  let scoreText = "--";
                  if (rawScoreDisplay) {
                    if (
                      !isVi &&
                      rawScoreDisplay === "Chưa đủ dữ liệu điểm"
                    ) {
                      scoreText = "Unscored";
                    } else if (!isVi && rawScoreDisplay.endsWith(" điểm")) {
                      scoreText = rawScoreDisplay.replace(/\s*điểm$/, " pts");
                    } else {
                      scoreText = rawScoreDisplay;
                    }
                  } else if (typeof item.score === "number") {
                    scoreText = `${Math.round(item.score)}${
                      item.skill === "writing" || item.skill === "speaking"
                        ? "/100"
                        : "%"
                    }`;
                  } else if (typeof item.accuracy === "number") {
                    scoreText = `${Math.round(item.accuracy)}%`;
                  }

                  const numericPct = extractNumericPercent(
                    rawScoreDisplay,
                    item.score,
                    item.accuracy
                  );
                  const scorePillClass = getScoreBadgeClass(
                    numericPct,
                    item.is_passed
                  );
                  const reviewUrl =
                    typeof item.review_url === "string"
                      ? item.review_url.trim()
                      : "";

                  const rowInner = (
                    <>
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${skillTheme.iconBoxClass}`}
                        >
                          <SkillIcon size={15} strokeWidth={2} />
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-text-primary truncate group-hover:text-primary transition-colors">
                            {displayTitle}
                          </p>
                          <p className="text-[11px] text-text-tertiary truncate tabular-nums">
                            {subtitleParts.join(" · ")}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <span
                          className={`rounded-lg px-2 py-1 text-[11px] font-bold ring-1 tabular-nums ${scorePillClass}`}
                        >
                          {scoreText}
                        </span>
                        {reviewUrl && (
                          <ChevronRight
                            size={14}
                            className="text-text-tertiary group-hover:text-primary transition-colors"
                          />
                        )}
                      </div>
                    </>
                  );

                  return reviewUrl ? (
                    <button
                      key={item.id || idx}
                      type="button"
                      onClick={() => onNavigate(reviewUrl)}
                      className="group flex w-full items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0 text-left hover:bg-surface-subtle/50 rounded-lg px-2 -mx-2 transition-colors cursor-pointer"
                    >
                      {rowInner}
                    </button>
                  ) : (
                    <div
                      key={item.id || idx}
                      className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                    >
                      {rowInner}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Top 5 chủ đề kém hiệu quả nhất — giúp người học biết rõ chủ đề yếu để luyện ngay */}
          {contextPerf.length > 0 && (
            <section className="rounded-2xl border border-border/80 bg-card p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_-12px_rgba(15,23,42,0.08)] dark:shadow-none space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-start gap-2.5 min-w-0">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-rose-500/12 text-rose-600 dark:text-rose-400 mt-0.5">
                    <Compass size={16} strokeWidth={2} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-[15px] font-extrabold tracking-tight text-text-primary">
                      {isVi ? "Chủ đề cần cải thiện" : "Topics to Improve"}
                    </h3>
                    <p className="text-[11px] text-text-tertiary mt-0.5">
                      {isVi
                        ? "Top chủ đề kém hiệu quả nhất — ưu tiên luyện tập"
                        : "Lowest-accuracy topics to practice first"}
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-rose-500/10 px-2 py-0.5 text-[11px] font-bold text-rose-700 dark:text-rose-300 tabular-nums shrink-0">
                  Top {contextPerf.length}
                </span>
              </div>

              <div className="space-y-3">
                {contextPerf.map((ctx, idx) => {
                  const wrongCount = Math.max(
                    0,
                    ctx.total_questions - ctx.correct_count
                  );
                  const roundedAccuracy = Math.min(
                    100,
                    Math.max(0, Math.round(ctx.accuracy))
                  );
                  const isRubricOnlyMatch =
                    wrongCount === 0 && roundedAccuracy < 100;

                  const barColor =
                    roundedAccuracy >= 80
                      ? "bg-emerald-500"
                      : roundedAccuracy >= 60
                        ? "bg-amber-500"
                        : "bg-rose-500";
                  const pctBadgeColor =
                    roundedAccuracy >= 80
                      ? "text-emerald-700 bg-emerald-500/12 dark:text-emerald-300"
                      : roundedAccuracy >= 60
                        ? "text-amber-700 bg-amber-500/12 dark:text-amber-300"
                        : "text-rose-700 bg-rose-500/12 dark:text-rose-300";

                  const detailText =
                    wrongCount > 0
                      ? isVi
                        ? `Đúng ${ctx.correct_count}/${ctx.total_questions} · Sai ${wrongCount} câu`
                        : `${ctx.correct_count}/${ctx.total_questions} correct · ${wrongCount} wrong`
                      : isRubricOnlyMatch
                        ? isVi
                          ? `${ctx.total_questions} lượt chấm điểm`
                          : `${ctx.total_questions} graded`
                        : isVi
                          ? `Đạt ${ctx.correct_count}/${ctx.total_questions}`
                          : `${ctx.correct_count}/${ctx.total_questions} correct`;

                  const domains = Array.isArray(ctx.domains)
                    ? ctx.domains.filter(Boolean)
                    : [];
                  const primaryDomain = domains[0]?.toLowerCase() || "";
                  const baseRoute =
                    primaryDomain === "grammar"
                      ? "/grammar"
                      : primaryDomain === "reading"
                        ? "/reading"
                        : primaryDomain === "listening"
                          ? "/listening"
                          : primaryDomain === "writing"
                            ? "/writing"
                            : primaryDomain === "speaking"
                              ? "/speaking"
                              : primaryDomain === "pronunciation"
                                ? "/ipa"
                                : "/practice/mistakes";
                  const contextLabel = resolveDimensionLabel(ctx.context_name, ctx.context_id, isVi);
                  const practiceRoute =
                    baseRoute === "/practice/mistakes"
                      ? `/practice/mistakes?topic=${encodeURIComponent(contextLabel)}`
                      : baseRoute === "/ipa"
                        ? "/ipa"
                        : `${baseRoute}?context_id=${encodeURIComponent(ctx.context_id)}&topic_name=${encodeURIComponent(contextLabel)}`;

                  return (
                    <button
                      key={ctx.context_id}
                      type="button"
                      onClick={() => onNavigate(practiceRoute)}
                      className="group w-full text-left rounded-xl p-2 -mx-2 hover:bg-surface-subtle/60 transition-colors cursor-pointer space-y-1.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2 min-w-0">
                          <span className="mt-0.5 inline-flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-md bg-surface-subtle text-[10px] font-black text-text-secondary tabular-nums">
                            {idx + 1}
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span
                                className="text-xs font-bold text-text-primary group-hover:text-primary transition-colors truncate"
                                title={contextLabel}
                              >
                                {contextLabel}
                              </span>
                              {domains.slice(0, 2).map((d) => (
                                <span
                                  key={d}
                                  className="rounded px-1.5 py-0.25 text-[10px] font-semibold bg-surface-subtle text-text-secondary"
                                >
                                  {formatSkillName(d, isVi)}
                                </span>
                              ))}
                            </div>
                            <span className="text-[11px] text-text-tertiary tabular-nums block mt-0.5">
                              {detailText}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <span
                            className={`rounded-lg px-2 py-0.5 text-xs font-black tabular-nums ${pctBadgeColor}`}
                          >
                            {roundedAccuracy}%
                          </span>
                          <ChevronRight
                            size={14}
                            className="text-text-tertiary group-hover:text-primary transition-colors"
                          />
                        </div>
                      </div>
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-subtle">
                        <div
                          className={`h-full rounded-full transition-[width] duration-500 ${barColor}`}
                          style={{ width: `${roundedAccuracy}%` }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
