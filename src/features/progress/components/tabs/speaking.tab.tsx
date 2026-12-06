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

export interface SpeakingDetailTabProps {
  stats?: SkillStats;
  period?: TimePeriod;
  userId?: string;
  dashboardData?: PracticeDashboardData | null;
  onNavigate: (path: string) => void;
}

export function SpeakingDetailTab({
  stats,
  period = "7d",
  userId,
  dashboardData,
  onNavigate,
}: SpeakingDetailTabProps) {
  const { isVietnamese } = useLanguage();
  const isVi = isVietnamese;

  const { data: cefrData } = useQuery({
    queryKey: ["speaking-skill-cefr", userId, period],
    queryFn: () => progressService.getSkillCEFR(userId!, "speaking", period),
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

  const speakingBehavior =
    dashboardData?.growth_analytics?.advanced_insights?.behavioral_metrics
      ?.speaking;
  const overallSpeaking = Math.round(stats?.accuracy ?? 0);
  const totalRecordings =
    speakingBehavior?.total_recordings ?? stats?.total_attempts ?? 0;
  const gradedAttempts = stats?.graded_attempts ?? 0;

  const statsWithRadar = stats as SkillStatsWithRadar | undefined;
  const rawRadarChart: RadarDataPoint[] =
    statsWithRadar?.radar_chart ??
    (dashboardData?.skills?.speaking?.radar_chart as RadarDataPoint[] | undefined) ??
    [];
  const radarData: RadarDataPoint[] = rawRadarChart.map((pt) => ({
    ...pt,
    axis: formatDimensionName(pt.key || pt.axis, isVi),
    value: Math.round((pt.value || 0) * 10) / 10,
    fullMark: pt.fullMark || 100,
  }));

  const avgSpeakingSeconds = speakingBehavior?.avg_speaking_time_seconds ?? 0;
  const speakingDurationDisplay =
    totalRecordings > 0 && avgSpeakingSeconds > 0
      ? avgSpeakingSeconds >= 60
        ? `${Number((avgSpeakingSeconds / 60).toFixed(1))} ${
            isVi ? "phút" : "min"
          }`
        : `${Math.round(avgSpeakingSeconds)} ${isVi ? "giây" : "s"}`
      : "--";

  return (
    <div className="space-y-4">
      <Card className="dashboard-card p-5 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-2.5">
            <span className="text-xl">🎤</span>
            <div>
              <h3 className="text-sm font-bold text-text-primary">
                {isVi
                  ? "Kỹ năng Nói (Speaking Proficiency)"
                  : "Speaking Proficiency"}
              </h3>
              <p className="text-xs text-text-tertiary">
                {isVi
                  ? "Đánh giá phát âm, độ lưu loát, từ vựng và ngữ pháp qua 6 tiêu chí AI Rubric"
                  : "Pronunciation, fluency, vocabulary, and grammar evaluated across 6 AI Rubric criteria"}
              </p>
            </div>
          </div>
          <Button
            onClick={() => onNavigate("/speaking")}
            className="text-xs bg-pink-600 hover:bg-pink-700 text-white"
          >
            {isVi ? "Vào Luyện Nói" : "Practice Speaking"}
          </Button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
          <div className="p-3 rounded-xl bg-surface-subtle/50 border border-border text-center">
            <span className="text-[10px] text-text-tertiary block">
              {isVi ? "Điểm trung bình AI" : "Avg AI Score"}
            </span>
            <span className="text-lg font-black text-pink-600 dark:text-pink-400">
              {gradedAttempts > 0 ? `${overallSpeaking}/100` : "--"}
            </span>
          </div>
          <div className="p-3 rounded-xl bg-surface-subtle/50 border border-border text-center">
            <span className="text-[10px] text-text-tertiary block">
              {isVi ? "Lượt thu âm" : "Recordings"}
            </span>
            <span className="text-lg font-black text-text-primary">
              {stats?.total_attempts ?? totalRecordings}{" "}
              {isVi
                ? "bài"
                : (stats?.total_attempts ?? totalRecordings) === 1
                ? "recording"
                : "recordings"}
            </span>
            <span className="text-[10px] text-text-tertiary block">
              {isVi
                ? `${gradedAttempts} bài có điểm AI`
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

      {/* BIỂU ĐỒ RADAR 6 TIÊU CHÍ CHẤM ĐIỂM NÓI */}
      {radarData.length > 0 && (
        <Card className="dashboard-card p-5 space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <h4 className="text-xs font-bold text-text-primary">
                {isVi
                  ? "Phân tích 6 Tiêu chí Chấm điểm Nói (Speaking Rubric)"
                  : "6-Criteria Speaking Rubric Breakdown"}
              </h4>
              <p className="text-[11px] text-text-tertiary">
                {isVi
                  ? `Điểm chuẩn hóa theo từng tiêu chí nói · ${periodLabel}`
                  : `Calibrated average score per speaking criterion · ${periodLabel}`}
              </p>
            </div>
            {gradedAttempts > 0 && (
              <span className="px-2.5 py-1 rounded-lg border text-xs font-black bg-pink-500/10 text-pink-600 dark:text-pink-400 border-pink-500/20">
                {isVi ? `Tổng thể: ${overallSpeaking}/100` : `Overall: ${overallSpeaking}/100`}
              </span>
            )}
          </div>
          <SkillRadarChart data={radarData} themeColor="pink" />
        </Card>
      )}

      {/* CHỈ SỐ HÀNH VI NÓI (BEHAVIORAL METRICS) */}
      <Card className="dashboard-card p-5 space-y-3">
        <div className="flex items-center gap-2">
          <span className="text-base">🎙️</span>
          <h4 className="text-xs font-bold text-text-primary">
            {isVi
              ? `Thời lượng & Nhịp độ Nói · ${periodLabel}`
              : `Speaking Duration & Pace · ${periodLabel}`}
          </h4>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <div className="p-3 rounded-xl bg-surface-subtle/40 border border-border/50 text-center">
            <span className="text-[11px] text-text-tertiary block font-medium">
              {isVi ? "Thời lượng bài nói trung bình" : "Avg Speaking Duration"}
            </span>
            <span className="text-lg font-black text-pink-600 dark:text-pink-400 tabular-nums">
              {speakingDurationDisplay}
            </span>
            <span className="text-[10px] text-text-tertiary block">
              {isVi ? "Độ dài ghi âm mỗi lượt" : "Average recording length"}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-surface-subtle/40 border border-border/50 text-center">
            <span className="text-[11px] text-text-tertiary block font-medium">
              {isVi
                ? "Tổng lượt thu âm hoàn thành"
                : "Completed Recordings"}
            </span>
            <span className="text-lg font-black text-text-primary tabular-nums">
              {totalRecordings}{" "}
              {isVi
                ? "bài"
                : totalRecordings === 1
                ? "recording"
                : "recordings"}
            </span>
            <span className="text-[10px] text-text-tertiary block">
              {isVi
                ? `${gradedAttempts} bài đã chấm điểm AI · ${periodLabel}`
                : `${gradedAttempts} AI-graded · ${periodLabel}`}
            </span>
          </div>
        </div>
      </Card>
    </div>
  );
}

export default SpeakingDetailTab;

