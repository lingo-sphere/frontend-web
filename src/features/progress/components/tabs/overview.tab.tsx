// Thành phần tổng quan tiến độ kỹ năng, thiết kế tối giản theo 1 bộ lọc thời gian giờ Việt Nam.
"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";
import { useLanguage } from "@/hooks/use.language";
import { Card } from "@/components/card";
import { Button } from "@/components/button";
import type { VocabStatsSummary } from "@/features/progress/hooks/use.progress.data";
import type {
  SkillStats,
  WeaknessAnalysis,
  PracticeDashboardData,
  TimePeriod,
} from "@/features/progress/services/progress.service";
import {
  formatSkillName,
  formatDimensionName,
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
  onNavigate: (path: string) => void;
  onSelectSkillTab: (tab: SkillTabType) => void;
}

function getVietnamTodayKey(): string {
  return new Date(Date.now() + 7 * 3600 * 1000).toISOString().slice(0, 10);
}

function formatVietnamDateTime(value?: string | Date): string {
  if (!value) return "--";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "--";
  return date.toLocaleString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function periodTitle(period: TimePeriod, isVi: boolean): string {
  if (period === "today") return isVi ? "Hôm nay" : "Today";
  if (period === "7d") return isVi ? "7 ngày qua" : "Past 7 days";
  if (period === "30d") return isVi ? "30 ngày qua" : "Past 30 days";
  if (period === "90d") return isVi ? "90 ngày qua" : "Past 90 days";
  return isVi ? "Toàn bộ thời gian" : "All time";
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
  onNavigate,
  onSelectSkillTab,
}: OverviewTabProps) {
  const { isVietnamese } = useLanguage();
  const isVi = isVietnamese;

  const rolling = dashboardData?.growth_analytics?.rolling_performance;
  const timeGrowth = dashboardData?.growth_analytics?.time_growth;
  const activity = dashboardData?.growth_analytics?.activity_overview;
  const topWeaknesses =
    dashboardData?.top_weaknesses && dashboardData.top_weaknesses.length > 0
      ? dashboardData.top_weaknesses
      : [];
  const isClassifiedContext = (id?: string | null, name?: string | null) => {
    const k = String(id || "").trim().toLowerCase();
    const n = String(name || "").trim().toLowerCase();
    return (
      Boolean(k) &&
      k !== "general" &&
      k !== "unknown" &&
      k !== "unclassified" &&
      !n.includes("chưa phân loại") &&
      n !== "unclassified"
    );
  };
  const contextPerf = (dashboardData?.growth_analytics?.context_performance || []).filter((c) =>
    isClassifiedContext(c.context_id, c.context_name),
  );
  const recentHistory = dashboardData?.recent_history || [];

  const [hoveredSparklineIndex, setHoveredSparklineIndex] = useState<number | null>(null);
  const [weaknessFilter, setWeaknessFilter] = useState<"all" | "grammar" | "reading" | "listening" | "writing" | "speaking" | "pronunciation">("all");

  const todayKey = getVietnamTodayKey();
  const dailyBreakdown = timeGrowth?.daily_breakdown_30d || timeGrowth?.daily_breakdown_7d || [];
  const todayBreakdown = dailyBreakdown.find((d: any) => d.date === todayKey);

  const studyTimeText =
    period === "today" && todayBreakdown?.time_spent_formatted
      ? todayBreakdown.time_spent_formatted
      : activity?.this_week_time_formatted || "0m";

  const exercisesCount =
    period === "today" && typeof todayBreakdown?.exercises_count === "number"
      ? todayBreakdown.exercises_count
      : activity?.this_week_exercises || 0;

  const totalAttempts =
    period === "today" && typeof todayBreakdown?.attempts === "number"
      ? todayBreakdown.attempts
      : timeGrowth?.this_week_total || activity?.this_week_questions || 0;

  const accuracyValue =
    period === "today" && typeof todayBreakdown?.accuracy === "number"
      ? todayBreakdown.accuracy
      : rolling?.lifetime_accuracy ?? rolling?.recent_accuracy;

  const deltaAccuracy =
    period === "all" || !timeGrowth?.has_accuracy_comparison
      ? null
      : timeGrowth?.overall_delta_accuracy ?? 0;

  const skillCards: Array<{
    key: SkillTabType;
    label: string;
    attempts: number;
    questions: number;
    metricLabel: string;
    metricValue: number | null;
    unit: string;
  }> = [
    {
      key: "reading",
      label: isVi ? "Đọc hiểu" : "Reading",
      attempts: readingStats?.total_attempts || 0,
      questions: readingStats?.total_questions || 0,
      metricLabel: isVi ? "Độ chính xác" : "Accuracy",
      metricValue: readingStats?.accuracy ?? null,
      unit: "%",
    },
    {
      key: "listening",
      label: isVi ? "Nghe hiểu" : "Listening",
      attempts: listeningStats?.total_attempts || 0,
      questions: listeningStats?.total_questions || 0,
      metricLabel: isVi ? "Độ chính xác" : "Accuracy",
      metricValue: listeningStats?.accuracy ?? null,
      unit: "%",
    },
    {
      key: "grammar",
      label: isVi ? "Ngữ pháp" : "Grammar",
      attempts: grammarStats?.total_attempts || 0,
      questions: grammarStats?.total_questions || 0,
      metricLabel: isVi ? "Độ chính xác" : "Accuracy",
      metricValue: grammarStats?.accuracy ?? null,
      unit: "%",
    },
    {
      key: "writing",
      label: isVi ? "Viết" : "Writing",
      attempts: writingStats?.total_attempts || 0,
      questions: writingStats?.total_questions || 0,
      metricLabel: isVi ? "Điểm trung bình" : "Avg score",
      metricValue: writingStats?.accuracy ?? null,
      unit: "/100",
    },
    {
      key: "speaking",
      label: isVi ? "Nói" : "Speaking",
      attempts: speakingStats?.total_attempts || 0,
      questions: speakingStats?.total_questions || 0,
      metricLabel: isVi ? "Điểm trung bình" : "Avg score",
      metricValue: speakingStats?.accuracy ?? null,
      unit: "/100",
    },
    {
      key: "pronunciation",
      label: isVi ? "Ngữ âm" : "Pronunciation",
      attempts: pronunciationStats?.total_attempts || 0,
      questions: pronunciationStats?.total_questions || 0,
      metricLabel: isVi ? "Độ chính xác" : "Accuracy",
      metricValue: pronunciationStats?.accuracy ?? null,
      unit: "%",
    },
  ];

  const rawWeaknessList = (topWeaknesses.length > 0 ? topWeaknesses : weaknesses) as any[];
  const filteredWeaknesses = [...rawWeaknessList]
    .filter((w) => {
      if (weaknessFilter === "all") return true;
      return String(w.skill || w.weakness_type || "").toLowerCase() === weaknessFilter;
    })
    .sort((a, b) => {
      const accA = a.accuracy_rate ?? a.accuracy ?? 100;
      const accB = b.accuracy_rate ?? b.accuracy ?? 100;
      const attA = a.total_attempts ?? a.questions ?? 0;
      const attB = b.total_attempts ?? b.questions ?? 0;
      const wrongA = a.total_mistakes ?? Math.round((attA * Math.max(0, 100 - accA)) / 100);
      const wrongB = b.total_mistakes ?? Math.round((attB * Math.max(0, 100 - accB)) / 100);
      if (wrongB !== wrongA) return wrongB - wrongA;
      return accA - accB;
    })
    .slice(0, 5);

  const sparkline = rolling?.recent_scores_sparkline || [];
  const sparklineCorrect = sparkline.filter((s: number) => s === 100).length;

  return (
    <div className="space-y-5">
      {/* 1. Chỉ số tổng quan trong kỳ đã chọn */}
      <Card className="p-5 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <h3 className="text-sm font-bold text-text-primary">
              {isVi ? "Tổng quan luyện tập" : "Practice Summary"} · {periodTitle(period, isVi)}
            </h3>
            <p className="text-xs text-text-tertiary mt-0.5">
              {period === "today"
                ? (isVi ? `Số liệu ngày ${todayKey}` : `Data for ${todayKey}`)
                : (isVi ? "Tổng hợp toàn bộ bài tập và lượt ôn luyện trong khoảng thời gian đã chọn" : "Aggregated across all exercises and reviews in the selected period")}
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onNavigate(period === "today" ? `/practice?date=${todayKey}` : "/practice")}
            className="text-xs h-8"
          >
            {period === "today"
              ? (isVi ? "Xem bài làm hôm nay" : "View today's practice")
              : (isVi ? "Vào trang luyện tập" : "Go to practice")}
            <ArrowRight size={13} className="ml-1.5" />
          </Button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-3.5 rounded-xl border border-border bg-surface-subtle/40">
            <span className="text-xs text-text-secondary block">
              {isVi ? "Thời gian học" : "Study time"}
            </span>
            <span className="text-2xl font-bold text-text-primary mt-1 block tabular-nums">
              {studyTimeText}
            </span>
            <span className="text-[11px] text-text-tertiary mt-1 block">
              {typeof activity?.time_growth_pct === "number" && activity.time_growth_pct > 0 && period !== "today"
                ? `+${activity.time_growth_pct}% ${isVi ? "so với kỳ trước" : "vs previous"}`
                : (isVi ? "Thời lượng tập trung" : "Active time")}
            </span>
          </div>

          <div className="p-3.5 rounded-xl border border-border bg-surface-subtle/40">
            <span className="text-xs text-text-secondary block">
              {isVi ? "Bài đã hoàn thành" : "Exercises done"}
            </span>
            <span className="text-2xl font-bold text-text-primary mt-1 block tabular-nums">
              {exercisesCount} {isVi ? "bài" : "units"}
            </span>
            <span className="text-[11px] text-text-tertiary mt-1 block">
              {isVi ? "Từ vựng đã học:" : "Words learned:"} {vocabStats?.learned_words || 0}
            </span>
          </div>

          <div className="p-3.5 rounded-xl border border-border bg-surface-subtle/40">
            <span className="text-xs text-text-secondary block">
              {isVi ? "Lượt trả lời" : "Attempts"}
            </span>
            <span className="text-2xl font-bold text-text-primary mt-1 block tabular-nums">
              {totalAttempts}
            </span>
            <span className="text-[11px] text-text-tertiary mt-1 block">
              {period === "today"
                ? (isVi ? "Câu hỏi & ôn lỗi hôm nay" : "Questions & reviews today")
                : `${timeGrowth?.study_velocity || 0} ${isVi ? "lượt / ngày" : "per day"}`}
            </span>
          </div>

          <div className="p-3.5 rounded-xl border border-border bg-surface-subtle/40">
            <span className="text-xs text-text-secondary block">
              {isVi ? "Độ chính xác" : "Accuracy"}
            </span>
            <span className="text-2xl font-bold text-text-primary mt-1 block tabular-nums">
              {typeof accuracyValue === "number" ? `${Math.round(accuracyValue)}%` : "--"}
            </span>
            <span
              className={`text-[11px] mt-1 block font-medium ${
                deltaAccuracy === null
                  ? "text-text-tertiary"
                  : deltaAccuracy > 0
                  ? "text-indigo-600"
                  : deltaAccuracy < 0
                  ? "text-rose-600"
                  : "text-text-tertiary"
              }`}
            >
              {deltaAccuracy === null
                ? (isVi ? "Chưa có kỳ đối chiếu" : "No comparison")
                : Math.round(deltaAccuracy) === 0
                ? (isVi ? "Ổn định so với kỳ trước" : "Same as previous")
                : `${Math.round(deltaAccuracy) > 0 ? `+${Math.round(deltaAccuracy)}%` : `${Math.round(deltaAccuracy)}%`} ${isVi ? "so với kỳ trước" : "vs previous"}`}
            </span>
          </div>
        </div>
      </Card>

      {/* 2. Phong độ gần đây */}
      <Card className="p-5 space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <h3 className="text-sm font-bold text-text-primary">
              {isVi ? "Phong độ gần đây" : "Recent Form"}
            </h3>
            <p className="text-xs text-text-tertiary">
              {isVi
                ? `Đối chiếu ${rolling?.window_size || 20} câu trả lời gần nhất với mức trung bình của kỳ`
                : `Comparing last ${rolling?.window_size || 20} answers with period average`}
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs">
            <span className="text-text-secondary">
              {isVi ? "Gần đây:" : "Recent:"}{" "}
              <strong className="text-text-primary">
                {rolling?.recent_accuracy !== undefined ? `${Math.round(rolling.recent_accuracy)}%` : "--"}
              </strong>
            </span>
            <span className="text-text-secondary">
              {isVi ? "Trung bình:" : "Average:"}{" "}
              <strong className="text-text-primary">
                {rolling?.lifetime_accuracy !== undefined ? `${Math.round(rolling.lifetime_accuracy)}%` : "--"}
              </strong>
            </span>
          </div>
        </div>

        {sparkline.length > 0 ? (
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between text-xs text-text-tertiary">
              <span>{isVi ? "Chuỗi câu gần nhất" : "Latest answers"}</span>
              <span className="font-medium text-text-secondary">
                {sparklineCorrect}/{sparkline.length} {isVi ? "đúng" : "correct"}
              </span>
            </div>
            <div className="flex items-center gap-1 h-4">
              {sparkline.map((val: number, idx: number) => (
                <div
                  key={idx}
                  onMouseEnter={() => setHoveredSparklineIndex(idx)}
                  onMouseLeave={() => setHoveredSparklineIndex(null)}
                  className={`flex-1 h-2.5 rounded-xs transition-transform cursor-pointer ${
                    hoveredSparklineIndex === idx ? "scale-y-150 ring-1 ring-primary" : ""
                  } ${val === 100 ? "bg-indigo-500" : "bg-rose-400"}`}
                  title={isVi ? `Câu ${idx + 1}: ${val === 100 ? "Đúng" : "Sai"}` : `Q${idx + 1}: ${val === 100 ? "Correct" : "Wrong"}`}
                />
              ))}
            </div>
            {hoveredSparklineIndex !== null && (
              <p className="text-[11px] text-text-secondary">
                {isVi ? `Câu ${hoveredSparklineIndex + 1}:` : `Q${hoveredSparklineIndex + 1}:`}{" "}
                <span className={sparkline[hoveredSparklineIndex] === 100 ? "text-indigo-600 font-semibold" : "text-rose-600 font-semibold"}>
                  {sparkline[hoveredSparklineIndex] === 100 ? (isVi ? "Đúng" : "Correct") : (isVi ? "Sai" : "Incorrect")}
                </span>
              </p>
            )}
          </div>
        ) : (
          <p className="text-xs text-text-tertiary py-2">
            {isVi ? "Chưa có đủ lượt làm bài để hiển thị chuỗi phong độ." : "Not enough attempts to show recent streak."}
          </p>
        )}
      </Card>

      {/* 3. Chi tiết 6 kỹ năng */}
      <Card className="p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-text-primary">
              {isVi ? "Kết quả theo từng kỹ năng" : "Performance by Skill"}
            </h3>
            <p className="text-xs text-text-tertiary">
              {isVi ? "Bấm vào một kỹ năng để xem phân tích chi tiết" : "Select a skill to inspect detailed diagnostics"}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {skillCards.map((item) => {
            const pct = typeof item.metricValue === "number" ? Math.min(100, Math.max(0, Math.round(item.metricValue))) : 0;
            const hasData = item.attempts > 0 || item.questions > 0 || (typeof item.metricValue === "number" && item.metricValue > 0);

            return (
              <button
                key={item.key}
                type="button"
                onClick={() => onSelectSkillTab(item.key)}
                className="text-left p-4 rounded-xl border border-border bg-surface hover:border-primary/40 hover:bg-surface-subtle/40 transition-colors cursor-pointer space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-text-primary">{item.label}</span>
                  <span className="text-sm font-bold text-primary tabular-nums">
                    {hasData && typeof item.metricValue === "number"
                      ? `${Math.round(item.metricValue)}${item.unit}`
                      : "--"}
                  </span>
                </div>

                <div className="w-full h-1.5 bg-border/50 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-primary rounded-full transition-all"
                    style={{ width: `${hasData ? pct : 0}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-[11px] text-text-tertiary">
                  <span>
                    {item.attempts} {isVi ? "lượt" : "attempts"}
                    {item.questions > 0 ? ` · ${item.questions} ${isVi ? "câu" : "qs"}` : ""}
                  </span>
                  <span>{item.metricLabel}</span>
                </div>
              </button>
            );
          })}
        </div>
      </Card>

      {/* 4. Chủ điểm cần ưu tiên & Lịch sử gần đây */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-5 space-y-3.5">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <h3 className="text-sm font-bold text-text-primary">
                {isVi ? "Chủ điểm cần ưu tiên" : "Focus Areas"}
              </h3>
              <p className="text-xs text-text-tertiary">
                {isVi ? "Các phần có tỷ lệ sai cao nhất" : "Topics with highest mistake rates"}
              </p>
            </div>
            <div className="flex items-center gap-1 flex-wrap">
              {(["all", "grammar", "reading", "listening", "writing", "speaking", "pronunciation"] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setWeaknessFilter(f)}
                  className={`px-2 py-1 text-[11px] rounded-md cursor-pointer transition-colors ${
                    weaknessFilter === f
                      ? "bg-primary/10 text-primary font-semibold"
                      : "text-text-tertiary hover:text-text-primary"
                  }`}
                >
                  {f === "all"
                    ? (isVi ? "Tất cả" : "All")
                    : f === "grammar"
                    ? (isVi ? "Ngữ pháp" : "Grammar")
                    : f === "reading"
                    ? (isVi ? "Đọc" : "Reading")
                    : f === "listening"
                    ? (isVi ? "Nghe" : "Listening")
                    : f === "writing"
                    ? (isVi ? "Viết" : "Writing")
                    : f === "speaking"
                    ? (isVi ? "Nói" : "Speaking")
                    : (isVi ? "Ngữ âm" : "Pronunciation")}
                </button>
              ))}
            </div>
          </div>

          {filteredWeaknesses.length === 0 ? (
            <p className="text-xs text-text-tertiary py-6 text-center border border-dashed border-border rounded-xl">
              {isVi ? "Chưa ghi nhận điểm yếu nào trong mục này." : "No weaknesses recorded in this filter."}
            </p>
          ) : (
            <div className="divide-y divide-border/60">
              {filteredWeaknesses.map((w, idx) => {
                const acc =
                  w.accuracy_rate !== undefined
                    ? `${w.accuracy_rate}%`
                    : w.accuracy !== undefined
                    ? `${Math.round(w.accuracy)}%`
                    : "--";
                const skillRaw = String(w.skill || w.weakness_type || "").toLowerCase();
                const targetPath =
                  skillRaw === "grammar"
                    ? "/grammar"
                    : skillRaw === "reading"
                    ? "/reading"
                    : skillRaw === "listening"
                    ? "/listening"
                    : skillRaw === "writing"
                    ? "/writing"
                    : skillRaw === "speaking"
                    ? "/speaking"
                    : skillRaw === "pronunciation"
                    ? "/ipa"
                    : "/practice/mistakes";

                return (
                  <div key={`${skillRaw}-${idx}`} className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-semibold text-text-primary truncate">
                          {formatDimensionName(w.topic_name || w.dimension_name || w.target_id || w.dimension_id, isVi)}
                        </span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-surface-subtle text-text-secondary border border-border/60">
                          {formatSkillName(w.skill || w.weakness_type, isVi)}
                        </span>
                      </div>
                      {w.root_cause && (
                        <p className="text-[11px] text-text-secondary line-clamp-2">
                          {w.root_cause}
                        </p>
                      )}
                    </div>
                    <div className="text-right shrink-0 space-y-1">
                      <span className="text-xs font-bold text-rose-600 block tabular-nums">{acc}</span>
                      <button
                        type="button"
                        onClick={() => onNavigate(targetPath)}
                        className="text-[11px] font-medium text-primary hover:underline cursor-pointer"
                      >
                        {isVi ? "Ôn ngay" : "Practice"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <Card className="p-5 space-y-3.5">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-text-primary">
                {isVi ? "Lịch sử gần đây" : "Recent Activity"}
              </h3>
              <p className="text-xs text-text-tertiary">
                {isVi ? "Các bài luyện tập vừa hoàn thành" : "Recently completed exercises"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate("/practice")}
              className="text-xs font-medium text-primary hover:underline cursor-pointer"
            >
              {isVi ? "Xem tất cả" : "View all"}
            </button>
          </div>

          {recentHistory.length === 0 ? (
            <p className="text-xs text-text-tertiary py-6 text-center border border-dashed border-border rounded-xl">
              {isVi ? "Chưa có lịch sử làm bài trong khoảng thời gian này." : "No recent practice history."}
            </p>
          ) : (
            <div className="divide-y divide-border/60">
              {recentHistory.slice(0, 6).map((item: any, idx: number) => (
                <div key={item.id || idx} className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-text-primary truncate">
                      {item.title || item.exercise_title || formatSkillName(item.skill, isVi)}
                    </p>
                    <p className="text-[11px] text-text-tertiary">
                      {formatSkillName(item.skill, isVi)} · {formatVietnamDateTime(item.completed_at || item.created_at)}
                    </p>
                  </div>
                  <span className="text-xs font-bold text-text-primary shrink-0 tabular-nums">
                    {typeof item.score === "number"
                      ? `${Math.round(item.score)}${item.skill === "writing" || item.skill === "speaking" ? "/100" : "%"}`
                      : typeof item.accuracy === "number"
                      ? `${Math.round(item.accuracy)}%`
                      : "--"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* 5. Chủ đề còn yếu (Tất cả kỹ năng) & điểm ngữ pháp hay sai trong từng chủ đề */}
      {(() => {
        const grammarByContextEntries = Object.entries(dashboardData?.analytics?.grammar_context?.by_context || {})
          .filter(([id, val]) => isClassifiedContext(id, val?.context_name))
          .map(([id, val]) => ({ id, ...val, wrongCount: Math.max(0, val.total - val.correct) }))
          .filter((v) => v.total > 0)
          .sort((a, b) => (b.wrongCount !== a.wrongCount ? b.wrongCount - a.wrongCount : a.accuracy - b.accuracy));
        if (contextPerf.length === 0 && grammarByContextEntries.length === 0) return null;
        return (
        <Card className="p-5 space-y-4">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <h3 className="text-sm font-bold text-text-primary">
                {isVi ? "Chủ đề còn yếu (Tất cả kỹ năng)" : "Weak Topics (All Skills)"}
              </h3>
              <p className="text-xs text-text-tertiary">
                {isVi
                  ? "Tổng hợp tỷ lệ sai theo chủ đề trên toàn bộ kỹ năng, xếp theo số câu sai thực tế giảm dần"
                  : "Aggregated topic accuracy across all skills, sorted by highest actual mistake count first"}
              </p>
            </div>
            <span className="text-xs text-text-tertiary">
              {contextPerf.length} {isVi ? "chủ đề" : "topics"}
            </span>
          </div>

          {contextPerf.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {[...contextPerf]
                .sort((a, b) => {
                  const wrongA = Math.max(0, a.total_questions - a.correct_count);
                  const wrongB = Math.max(0, b.total_questions - b.correct_count);
                  return wrongB !== wrongA ? wrongB - wrongA : a.accuracy - b.accuracy;
                })
                .slice(0, 6)
                .map((ctx) => {
                  const wrongCount = Math.max(0, ctx.total_questions - ctx.correct_count);
                  const errRate = Math.max(0, 100 - Math.round(ctx.accuracy));
                  return (
                    <div key={ctx.context_id} className="p-3 rounded-xl border border-border bg-surface-subtle/30 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-text-primary truncate" title={ctx.context_name}>
                          {ctx.context_name}
                        </span>
                        <span className={`text-xs font-bold tabular-nums ${errRate >= 40 ? "text-rose-600" : "text-text-primary"}`}>
                          {ctx.accuracy}%
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-border/50 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-primary rounded-full"
                          style={{ width: `${Math.min(ctx.accuracy, 100)}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-text-tertiary">
                        <span>{isVi ? "Đúng" : "Correct"} {ctx.correct_count}/{ctx.total_questions}</span>
                        <span>{isVi ? `Sai ${wrongCount} câu` : `${wrongCount} wrong`}</span>
                      </div>
                    </div>
                  );
                })}
            </div>
          )}

          {grammarByContextEntries.length > 0 && (
            <div className="pt-3 border-t border-border/60 space-y-2.5">
              <h4 className="text-xs font-bold text-text-secondary">
                {isVi ? "Điểm ngữ pháp hay sai trong từng chủ đề" : "Grammar Points Missed by Topic"}
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {grammarByContextEntries.slice(0, 4).map((gc) => {
                  const grammarLabel = gc.grammar_topics?.length
                    ? gc.grammar_topics.slice(0, 2).join(", ")
                    : (isVi ? "Tổng hợp ngữ pháp" : "General grammar");
                  return (
                    <div key={gc.id} className="p-3 rounded-xl border border-border/80 bg-surface flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-text-primary truncate" title={grammarLabel}>
                          {grammarLabel}
                        </p>
                        <p className="text-[11px] text-text-tertiary truncate" title={gc.context_name}>
                          {isVi ? `Chủ đề: ${gc.context_name}` : `Topic: ${gc.context_name}`}
                        </p>
                      </div>
                      <span className="text-xs font-bold text-rose-600 shrink-0 tabular-nums">
                        {isVi ? `Sai ${gc.wrongCount}/${gc.total} câu` : `${gc.wrongCount}/${gc.total} wrong`}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </Card>
        );
      })()}
    </div>
  );
}
