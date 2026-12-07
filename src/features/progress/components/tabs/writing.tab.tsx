"use client";

import { useQuery } from "@tanstack/react-query";
import { Card } from "@/components/card";
import { Button } from "@/components/button";
import { useLanguage } from "@/hooks/use.language";
import {
  progressService,
  type SkillStats,
  type PracticeDashboardData,
  type TimePeriod,
} from "@/features/progress/services/progress.service";
import {
  formatTrendName,
  formatDimensionName,
  formatPeriodLabel,
  formatConfidenceLevel,
} from "@/features/progress/components/progress.helpers";
import {
  SkillRadarChart,
  type RadarDataPoint,
} from "@/features/progress/components/skill-radar-chart";

type SkillStatsWithRadar = SkillStats & {
  radar_chart?: RadarDataPoint[];
};

export interface WritingDetailTabProps {
  stats?: SkillStats;
  period?: TimePeriod;
  userId?: string;
  dashboardData?: PracticeDashboardData | null;
  onNavigate: (path: string) => void;
}

export function WritingDetailTab({
  stats,
  period = "7d",
  userId,
  dashboardData,
  onNavigate,
}: WritingDetailTabProps) {
  const { isVietnamese } = useLanguage();
  const isVi = isVietnamese;

  const { data: cefrData } = useQuery({
    queryKey: ["writing-skill-cefr", userId, period],
    queryFn: () => progressService.getSkillCEFR(userId!, "writing", period),
    enabled: Boolean(userId),
    staleTime: 60_000,
  });

  const periodLabel = formatPeriodLabel(period, isVi);
  const estimatedCefr =
    cefrData?.confidence && cefrData.confidence !== "LOW"
      ? cefrData.estimated_level
      : isVi
      ? "Chưa đủ dữ liệu"
      : "Not enough data";

  const writingBehavior =
    dashboardData?.growth_analytics?.advanced_insights?.behavioral_metrics
      ?.writing;
  const overallWriting = Math.round(stats?.accuracy ?? 0);
  const totalSubmissions =
    stats?.total_attempts ?? writingBehavior?.total_submissions ?? 0;
  const gradedAttempts = stats?.graded_attempts ?? 0;
  const hasSubmissions = totalSubmissions > 0;

  const statsWithRadar = stats as SkillStatsWithRadar | undefined;
  const rawRadarChart: RadarDataPoint[] =
    statsWithRadar?.radar_chart ??
    (dashboardData?.skills?.writing?.radar_chart as RadarDataPoint[] | undefined) ??
    [];
  const radarData: RadarDataPoint[] = rawRadarChart.map((pt) => ({
    ...pt,
    axis: formatDimensionName(pt.key || pt.axis, isVi),
    value: Math.round((pt.value || 0) * 10) / 10,
    fullMark: pt.fullMark || 100,
  }));

  const avgWordCount = writingBehavior?.avg_word_count;
  const wordCountDisplay =
    hasSubmissions && typeof avgWordCount === "number" && avgWordCount > 0
      ? `${Math.round(avgWordCount)} ${isVi ? "từ" : "words"}`
      : "--";

  const rawWritingMinutes =
    writingBehavior?.avg_writing_time_minutes ??
    ((writingBehavior as { avg_time_spent_seconds?: number } | undefined)
      ?.avg_time_spent_seconds ?? 0) / 60;
  const writingTimeDisplay =
    hasSubmissions &&
    typeof rawWritingMinutes === "number" &&
    rawWritingMinutes > 0
      ? rawWritingMinutes < 1
        ? `${Math.round(rawWritingMinutes * 60)} ${isVi ? "giây" : "s"}`
        : `${Number(rawWritingMinutes.toFixed(1))} ${isVi ? "phút" : "min"}`
      : "--";

  const wordsPerMinute = writingBehavior?.words_per_minute;
  const wpmDisplay =
    hasSubmissions && typeof wordsPerMinute === "number" && wordsPerMinute > 0
      ? `${Math.round(wordsPerMinute)} WPM`
      : "--";

  return (
    <div className="space-y-4">
      <Card className="dashboard-card p-5 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-2.5">
            <span className="text-xl">✍️</span>
            <div>
              <h3 className="text-sm font-bold text-text-primary">
                {isVi
                  ? "Kỹ năng Viết (Writing Proficiency)"
                  : "Writing Proficiency"}
              </h3>
              <p className="text-xs text-text-tertiary">
                {isVi
                  ? "Đánh giá theo 6 tiêu chuẩn chấm điểm AI Rubric & khung CEFR"
                  : "Evaluated across 6 AI Rubric criteria aligned with CEFR"}
              </p>
            </div>
          </div>
          <Button
            onClick={() => onNavigate("/writing")}
            className="text-xs bg-purple-600 hover:bg-purple-700 text-white"
          >
            {isVi ? "Vào Luyện Viết" : "Practice Writing"}
          </Button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
          <div className="p-3 rounded-xl bg-surface-subtle/50 border border-border text-center">
            <span className="text-[10px] text-text-tertiary block">
              {isVi ? "Điểm trung bình AI" : "Avg AI Score"}
            </span>
            <span className="text-lg font-black text-purple-600 dark:text-purple-400">
              {gradedAttempts > 0 ? `${overallWriting}/100` : "--"}
            </span>
          </div>
          <div className="p-3 rounded-xl bg-surface-subtle/50 border border-border text-center">
            <span className="text-[10px] text-text-tertiary block">
              {isVi ? "Bài đã nộp" : "Submissions"}
            </span>
            <span className="text-lg font-black text-text-primary">
              {totalSubmissions}{" "}
              {isVi ? "bài" : totalSubmissions === 1 ? "essay" : "essays"}
            </span>
            <span className="text-[10px] text-text-tertiary block">
              {isVi
                ? `${gradedAttempts} bài có điểm`
                : `${gradedAttempts} AI-graded`}
            </span>
          </div>
          <div className="p-3 rounded-xl bg-surface-subtle/50 border border-border text-center">
            <span className="text-[10px] text-text-tertiary block">
              {isVi ? "Xu hướng" : "Trend"}
            </span>
            <span className="text-lg font-black text-indigo-600 dark:text-indigo-400">
              {formatTrendName(stats?.trend, isVi)}
            </span>
          </div>
          <div className="p-3 rounded-xl bg-surface-subtle/50 border border-border text-center">
            <span className="text-[10px] text-text-tertiary block">
              {isVi ? "Ước tính CEFR" : "Estimated CEFR"}
            </span>
            <span className="text-lg font-black text-primary">
              {estimatedCefr}
            </span>
            {cefrData?.confidence && (
              <span className="text-[9px] text-text-tertiary block">
                {isVi ? "Độ tin cậy:" : "Confidence:"}{" "}
                {formatConfidenceLevel(cefrData.confidence, isVi)}
              </span>
            )}
          </div>
        </div>
      </Card>

      {/* BIỂU ĐỒ RADAR 6 TIÊU CHÍ AI RUBRIC */}
      {radarData.length > 0 && (
        <Card className="dashboard-card p-5 space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <h4 className="text-xs font-bold text-text-primary">
                {isVi
                  ? "Phân tích 6 Tiêu chí AI Rubric (Writing Rubric)"
                  : "6-Criteria AI Rubric Breakdown"}
              </h4>
              <p className="text-[11px] text-text-tertiary">
                {isVi
                  ? `Điểm trung bình từng tiêu chí chấm viết · ${periodLabel}`
                  : `Average score per writing criterion · ${periodLabel}`}
              </p>
            </div>
            {gradedAttempts > 0 && (
              <span className="px-2.5 py-1 rounded-lg border text-xs font-black bg-violet-500/10 text-violet-600 dark:text-violet-400 border-violet-500/20">
                {isVi ? `Tổng thể: ${overallWriting}/100` : `Overall: ${overallWriting}/100`}
              </span>
            )}
          </div>
          <SkillRadarChart data={radarData} themeColor="violet" />
        </Card>
      )}

      {/* CHỈ SỐ HÀNH VI VIẾT (BEHAVIORAL METRICS) */}
      <Card className="dashboard-card p-5 space-y-3">
        <div className="flex items-center gap-2">
          <span className="text-base">⏱️</span>
          <h4 className="text-xs font-bold text-text-primary">
            {isVi
              ? `Chỉ số Hành vi Viết · ${periodLabel}`
              : `Writing Behavioral Metrics · ${periodLabel}`}
          </h4>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <div className="p-3 rounded-xl bg-surface-subtle/40 border border-border/50 text-center">
            <span className="text-[11px] text-text-tertiary block font-medium">
              {isVi ? "Số từ trung bình / bài" : "Avg Word Count / Essay"}
            </span>
            <span className="text-lg font-black text-purple-600 dark:text-purple-400 tabular-nums">
              {wordCountDisplay}
            </span>
            <span className="text-[10px] text-text-tertiary block">
              {isVi ? "Độ dài bài viết" : "Average submission length"}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-surface-subtle/40 border border-border/50 text-center">
            <span className="text-[11px] text-text-tertiary block font-medium">
              {isVi ? "Thời gian viết trung bình" : "Avg Writing Duration"}
            </span>
            <span className="text-lg font-black text-primary tabular-nums">
              {writingTimeDisplay}
            </span>
            <span className="text-[10px] text-text-tertiary block">
              {isVi ? "Tốc độ hoàn thành" : "Time spent per essay"}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-surface-subtle/40 border border-border/50 text-center">
            <span className="text-[11px] text-text-tertiary block font-medium">
              {isVi ? "Tốc độ viết" : "Writing Speed"}
            </span>
            <span className="text-lg font-black text-indigo-600 dark:text-indigo-400 tabular-nums">
              {wpmDisplay}
            </span>
            <span className="text-[10px] text-text-tertiary block">
              {isVi ? "Từ trên phút (Words per minute)" : "Words per minute"}
            </span>
          </div>
        </div>
      </Card>
    </div>
  );
}

export default WritingDetailTab;
