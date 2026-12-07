"use client";

import { useQuery } from "@tanstack/react-query";
import { Loader2 } from "lucide-react";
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
  resolveDimensionLabel,
  formatPeriodLabel,
  formatConfidenceLevel,
} from "@/features/progress/components/progress.helpers";

export interface ReadingDetailTabProps {
  stats?: SkillStats;
  period?: TimePeriod;
  userId?: string;
  dashboardData?: PracticeDashboardData | null;
  onNavigate: (path: string) => void;
}

export function ReadingDetailTab({
  stats,
  period = "7d",
  userId,
  dashboardData,
  onNavigate,
}: ReadingDetailTabProps) {
  const { isVietnamese } = useLanguage();
  const isVi = isVietnamese;

  const { data: cefrData, isLoading: loadingCefr } = useQuery({
    queryKey: ["reading-skill-cefr", userId, period],
    queryFn: () => progressService.getSkillCEFR(userId!, "reading", period),
    enabled: Boolean(userId),
    staleTime: 60_000,
  });

  const readingBehavior =
    dashboardData?.growth_analytics?.advanced_insights?.behavioral_metrics?.reading;
  const overallReading = Math.round(stats?.accuracy ?? 0);
  const totalPassages = stats?.total_attempts ?? 0;
  const totalQuestions = stats?.total_questions ?? 0;
  const rawReadingWpm = readingBehavior?.avg_reading_speed_wpm;
  const readingWpm =
    typeof rawReadingWpm === "number" && rawReadingWpm > 0
      ? Math.round(rawReadingWpm)
      : 0;
  const avgTimePerQuestion = Math.round(
    readingBehavior?.avg_time_per_question_seconds ?? 0
  );
  const totalReadingSeconds = Math.round(
    readingBehavior?.total_reading_time_seconds ?? 0
  );
  const totalReadingMinutes = Math.round(totalReadingSeconds / 60);
  const periodLabel = formatPeriodLabel(period, isVi);

  const estimatedCefr =
    cefrData?.confidence && cefrData.confidence !== "LOW"
      ? cefrData.estimated_level
      : isVi
      ? "Chưa đủ dữ liệu"
      : "Not enough data";

  // Sub-skills breakdown (comes from stats.by_dimension, not cefrData)
  const rawDimensions = Object.entries(stats?.by_dimension || {});
  const validDimensions = rawDimensions.filter(([key]) => {
    const normalized = key.trim().toLowerCase();
    return (
      normalized !== "general" &&
      normalized !== "unknown" &&
      normalized !== "unclassified"
    );
  });

  return (
    <div className="space-y-5">
      {/* 1. HEADER CARD & 4 KPI CARDS */}
      <Card className="dashboard-card p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-indigo-500/10 flex items-center justify-center text-xl shrink-0">
              📖
            </div>
            <div>
              <h3 className="text-base font-bold text-text-primary">
                {isVi
                  ? "Kỹ năng Đọc hiểu (Reading Comprehension)"
                  : "Reading Comprehension"}
              </h3>
              <p className="text-xs text-text-tertiary">
                {isVi
                  ? "Phân tích kỹ năng đọc hiểu theo từng loại câu hỏi & nhịp độ xử lý ngữ liệu"
                  : "Question-type sub-skill breakdown & reading pace analytics"}
              </p>
            </div>
          </div>
          <Button
            onClick={() => onNavigate("/reading")}
            className="text-xs bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs shrink-0"
          >
            {isVi ? "Vào Luyện Đọc" : "Practice Reading"}
          </Button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
          <div className="p-3 rounded-xl bg-surface-subtle/50 border border-border text-center">
            <span className="text-[10px] text-text-tertiary block font-medium">
              {isVi ? "Độ chính xác trung bình" : "Average Accuracy"}
            </span>
            <span className="text-lg font-black text-indigo-600 dark:text-indigo-400">
              {totalQuestions > 0 ? `${overallReading}%` : "--"}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-surface-subtle/50 border border-border text-center">
            <span className="text-[10px] text-text-tertiary block font-medium">
              {isVi ? "Bài đọc hoàn thành" : "Passages Completed"}
            </span>
            <span className="text-lg font-black text-text-primary">
              {totalPassages} {isVi ? "bài" : totalPassages === 1 ? "passage" : "passages"}
            </span>
            <span className="text-[10px] text-text-tertiary block">
              {isVi
                ? `${totalQuestions} câu hỏi đã làm`
                : `${totalQuestions} questions answered`}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-surface-subtle/50 border border-border text-center">
            <span className="text-[10px] text-text-tertiary block font-medium">
              {readingWpm > 0
                ? isVi
                  ? "Tốc độ đọc trung bình"
                  : "Avg Reading Speed"
                : isVi
                ? "Thời gian / câu hỏi"
                : "Avg Time / Question"}
            </span>
            <span className="text-lg font-black text-blue-600 dark:text-blue-400 tabular-nums">
              {readingWpm > 0
                ? `${readingWpm} WPM`
                : avgTimePerQuestion > 0
                ? `~${avgTimePerQuestion}s`
                : "--"}
            </span>
            <span className="text-[10px] text-text-tertiary block">
              {readingWpm > 0
                ? avgTimePerQuestion > 0
                  ? isVi
                    ? `~${avgTimePerQuestion}s / câu`
                    : `~${avgTimePerQuestion}s / question`
                  : periodLabel
                : avgTimePerQuestion > 0
                ? isVi
                  ? "Tốc độ WPM: --"
                  : "Reading WPM: --"
                : isVi
                ? "Chưa có dữ liệu"
                : "No data yet"}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-surface-subtle/50 border border-border text-center">
            <span className="text-[10px] text-text-tertiary block font-medium">
              {isVi ? "Ước tính CEFR" : "Estimated CEFR"}
            </span>
            <span className="text-lg font-black text-primary inline-flex items-center justify-center gap-1">
              {loadingCefr ? (
                <Loader2 size={14} className="animate-spin text-primary" />
              ) : (
                estimatedCefr
              )}
            </span>
            <span className="text-[10px] text-text-tertiary block">
              {cefrData?.confidence
                ? `${isVi ? "Độ tin cậy:" : "Confidence:"} ${formatConfidenceLevel(
                    cefrData.confidence,
                    isVi
                  )}`
                : formatTrendName(stats?.trend, isVi)}
            </span>
          </div>
        </div>
      </Card>

      {/* 4. BÓC TÁCH KỸ NĂNG ĐỌC HIỂU CHUYÊN SÂU (SUB-SKILLS BREAKDOWN) */}
      <Card className="dashboard-card p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-base">🎯</span>
            <div>
              <h4 className="text-sm font-bold text-text-primary">
                {isVi
                  ? "Bóc tách Chi tiết Kỹ năng Đọc hiểu (Reading Sub-skills)"
                  : "Reading Sub-skills Breakdown"}
              </h4>
              <p className="text-[11px] text-text-tertiary">
                {isVi
                  ? "Tỷ lệ chính xác chi tiết theo từng loại câu hỏi đọc hiểu"
                  : "Detailed accuracy by reading comprehension question type"}
              </p>
            </div>
          </div>
        </div>

        {validDimensions.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            {validDimensions.map(([key, value]) => {
              const acc = Math.round(value.accuracy);
              return (
                <div
                  key={key}
                  className="p-3 rounded-xl border border-border bg-surface-subtle/30 space-y-1.5"
                >
                  <div className="flex items-center justify-between text-xs gap-2">
                    <span className="font-semibold text-text-primary">
                      {resolveDimensionLabel(value.name, key, isVi)}
                    </span>
                    <span
                      className={`font-bold shrink-0 ${
                        acc >= 75
                          ? "text-indigo-600 dark:text-indigo-400"
                          : acc >= 60
                          ? "text-amber-600 dark:text-amber-400"
                          : "text-rose-600 dark:text-rose-400"
                      }`}
                    >
                      {acc}% ({value.correct}/{value.total}{" "}
                      {isVi ? "câu" : "qs"})
                    </span>
                  </div>
                  <div className="w-full h-2 bg-surface-subtle rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        acc >= 75
                          ? "bg-indigo-500"
                          : acc >= 60
                          ? "bg-amber-500"
                          : "bg-rose-500"
                      }`}
                      style={{ width: `${Math.min(acc, 100)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="p-4 rounded-xl bg-surface-subtle/30 border border-dashed border-border text-center space-y-1.5">
            <p className="text-xs text-text-secondary">
              {isVi
                ? "Chưa có đủ dữ liệu bóc tách câu hỏi đọc hiểu."
                : "Not enough reading sub-skill data yet."}
            </p>
            <p className="text-[11px] text-text-tertiary">
              {isVi
                ? "Hãy hoàn thành thêm các bài đọc Part 6 & Part 7 để hệ thống phân tích chi tiết từng kỹ năng phụ."
                : "Complete more Part 6 & Part 7 passages to unlock detailed sub-skill breakdowns."}
            </p>
            <Button
              size="sm"
              variant="outline"
              onClick={() => onNavigate("/reading")}
              className="mt-2 text-xs"
            >
              {isVi ? "Làm bài đọc ngay" : "Start Reading Practice"}
            </Button>
          </div>
        )}
      </Card>

      {/* 5. CHỈ SỐ NHỊP ĐỘ & TỐC ĐỘ ĐỌC (READING EFFICIENCY & BEHAVIORAL METRICS) */}
      <Card className="dashboard-card p-5 space-y-3">
        <div className="flex items-center gap-2">
          <span className="text-base">⚡</span>
          <div>
            <h4 className="text-xs font-bold text-text-primary">
              {isVi
                ? `Nhịp độ & Thời gian Đọc hiểu · ${periodLabel}`
                : `Reading Pace & Efficiency · ${periodLabel}`}
            </h4>
            <p className="text-[10px] text-text-tertiary">
              {isVi
                ? "Theo dõi tốc độ xử lý thông tin và thời gian giải quyết câu hỏi đọc hiểu"
                : "Track question-solving pace and active reading time"}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <div className="p-3.5 rounded-xl bg-surface-subtle/40 border border-border/60 text-center space-y-1">
            <span className="text-[11px] text-text-tertiary block font-medium">
              {isVi ? "Tốc độ đọc trung bình" : "Average Reading Speed"}
            </span>
            <span className="text-xl font-black text-indigo-600 dark:text-indigo-400 block tabular-nums">
              {readingWpm > 0 ? (
                <>
                  {readingWpm}{" "}
                  <span className="text-xs font-semibold text-text-tertiary">
                    WPM
                  </span>
                </>
              ) : (
                "--"
              )}
            </span>
            <span className="text-[10px] text-text-tertiary block">
              {readingWpm >= 180
                ? isVi
                  ? "Tốc độ nhanh, lưu loát tốt"
                  : "Fast and fluent pace"
                : readingWpm >= 130
                ? isVi
                  ? "Tốc độ trung bình chuẩn TOEIC"
                  : "Standard TOEIC reading pace"
                : readingWpm > 0
                ? isVi
                  ? "Đang đọc cẩn trọng"
                  : "Careful reading pace"
                : isVi
                ? "Chưa đo WPM theo số từ"
                : "WPM not measured yet"}
            </span>
          </div>

          <div className="p-3.5 rounded-xl bg-surface-subtle/40 border border-border/60 text-center space-y-1">
            <span className="text-[11px] text-text-tertiary block font-medium">
              {isVi ? "Thời gian xử lý mỗi câu" : "Avg Time per Question"}
            </span>
            <span className="text-xl font-black text-blue-600 dark:text-blue-400 block tabular-nums">
              {avgTimePerQuestion > 0 ? (
                <>
                  {avgTimePerQuestion}{" "}
                  <span className="text-xs font-semibold text-text-tertiary">
                    {isVi ? "giây" : "sec"}
                  </span>
                </>
              ) : (
                "--"
              )}
            </span>
            <span className="text-[10px] text-text-tertiary block">
              {isVi
                ? "Chuẩn phòng thi Part 7: 45 - 60s / câu"
                : "TOEIC Part 7 target: 45–60s / question"}
            </span>
          </div>

          <div className="p-3.5 rounded-xl bg-surface-subtle/40 border border-border/60 text-center space-y-1">
            <span className="text-[11px] text-text-tertiary block font-medium">
              {isVi ? "Tổng thời gian đọc" : "Total Reading Time"}
            </span>
            <span className="text-xl font-black text-purple-600 dark:text-purple-400 block tabular-nums">
              {totalReadingSeconds > 0 && totalReadingSeconds < 60 ? (
                `${totalReadingSeconds}s`
              ) : totalReadingSeconds >= 60 ? (
                <>
                  {totalReadingMinutes}{" "}
                  <span className="text-xs font-semibold text-text-tertiary">
                    {isVi ? "phút" : "min"}
                  </span>
                </>
              ) : (
                "--"
              )}
            </span>
            <span className="text-[10px] text-text-tertiary block">
              {isVi
                ? `Thời gian tiếp xúc ngữ liệu · ${periodLabel}`
                : `Active reading time · ${periodLabel}`}
            </span>
          </div>
        </div>
      </Card>
    </div>
  );
}

export default ReadingDetailTab;

