"use client";

import { useState, useEffect } from "react";
import {
  CheckCircle,
  Clock,
  AlertTriangle,
  Lightbulb,
  Loader2,
  Calendar,
  Sparkles,
  Repeat,
} from "lucide-react";
import { Card } from "@/components/card";
import { Button } from "@/components/button";
import { useLanguage } from "@/hooks/use.language";
import type {
  SkillStats,
  PracticeDashboardData,
  WeaknessAnalysis,
  TimePeriod,
} from "@/features/progress/services/progress.service";
import { progressService } from "@/features/progress/services/progress.service";
import {
  formatTrendName,
  formatDimensionName,
  resolveDimensionLabel,
  getListeningPracticeHref,
  formatPeriodLabel,
  formatConfidenceLevel,
  formatVietnamDateTime,
} from "@/features/progress/components/progress.helpers";
import { EvidenceBadge } from "@/features/progress/components/shared";

export interface ListeningDetailTabProps {
  period?: TimePeriod;
  stats?: SkillStats;
  userId?: string;
  dashboardData?: PracticeDashboardData | null;
  onNavigate: (path: string) => void;
}

export function ListeningDetailTab({
  stats,
  period = "7d",
  userId,
  dashboardData,
  onNavigate,
}: ListeningDetailTabProps) {
  const { isVietnamese } = useLanguage();
  const isVi = isVietnamese;

  const [cefrData, setCefrData] = useState<{
    estimated_level: string;
    confidence: string;
    recommendation?: string;
  } | null>(null);
  const [weaknesses, setWeaknesses] = useState<WeaknessAnalysis[]>([]);
  const [sessions, setSessions] = useState<
    NonNullable<Awaited<ReturnType<typeof progressService.getListeningSessions>>>["items"]
  >([]);
  const [loadingExtras, setLoadingExtras] = useState(false);

  useEffect(() => {
    if (!userId) return;
    let isMounted = true;
    setLoadingExtras(true);
    Promise.all([
      progressService.getSkillCEFR(userId, "listening", period),
      progressService.getSkillWeaknesses(userId, "listening", period),
      progressService.getListeningSessions(userId, 5),
    ])
      .then(([cefr, weakList, sessionsRes]) => {
        if (!isMounted) return;
        setCefrData(cefr);
        setWeaknesses(weakList || []);
        setSessions(sessionsRes?.items || []);
      })
      .catch(() => {})
      .finally(() => {
        if (isMounted) setLoadingExtras(false);
      });

    return () => {
      isMounted = false;
    };
  }, [userId, period]);

  const isDictationOnly =
    (stats?.total_questions ?? 0) === 0 && (stats?.dictation_words ?? 0) > 0;
  const overallListening = stats
    ? Math.round(
        (isDictationOnly
          ? (stats.dictation_accuracy ?? stats.accuracy)
          : stats.accuracy) ?? 0,
      )
    : 0;
  const periodLabel = formatPeriodLabel(period, isVi);

  const weeklyListening = dashboardData?.weekly_comparison?.this_week?.listening;
  const lastWeekListening = dashboardData?.weekly_comparison?.last_week?.listening;
  const rawListeningImprovement =
    dashboardData?.weekly_comparison?.listening_improvement ?? 0;
  const listeningImprovement = Math.round(rawListeningImprovement * 10) / 10;
  const hasThisWeekListening =
    (weeklyListening?.attempts ?? 0) > 0 ||
    (weeklyListening?.dictation_words ?? 0) > 0;
  const hasLastWeekListening =
    (lastWeekListening?.attempts ?? 0) > 0 ||
    (lastWeekListening?.dictation_words ?? 0) > 0;

  const listeningBehavior =
    dashboardData?.growth_analytics?.advanced_insights?.behavioral_metrics?.listening;
  const hasAvgReplays =
    typeof listeningBehavior?.avg_replays === "number" &&
    !Number.isNaN(listeningBehavior.avg_replays);

  const rawDimensions = Object.entries(stats?.by_dimension || {});
  const nonGeneralDimensions = rawDimensions.filter(([key]) => {
    const normalized = key.trim().toLowerCase();
    return (
      normalized !== "general" &&
      normalized !== "unknown" &&
      normalized !== "unclassified"
    );
  });
  const displayedDimensions =
    nonGeneralDimensions.length > 0 ? nonGeneralDimensions : rawDimensions;

  return (
    <div className="space-y-4">
      {/* 1. STATS HEADER CARD */}
      <Card className="dashboard-card p-5 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/10 flex items-center justify-center text-indigo-600 dark:text-indigo-400 text-xl font-bold">
              🎧
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-text-primary">
                  {isVi
                    ? "Kỹ năng Nghe (Listening Proficiency)"
                    : "Listening Proficiency"}
                </h3>
                <EvidenceBadge level={stats?.evidence?.level} />
              </div>
              <p className="text-xs text-text-tertiary">
                {isVi
                  ? "Phân tích độ nhạy phản xạ âm thanh, Part 1–4 & Chép chính tả theo khung CEFR"
                  : "Audio comprehension analysis across Part 1–4 & Dictation on the CEFR scale"}
              </p>
            </div>
          </div>
          <Button
            onClick={() => onNavigate("/listening")}
            className="text-xs bg-indigo-600 hover:bg-indigo-700 text-white font-bold"
          >
            {isVi ? "Vào Luyện Nghe Ngay" : "Practice Listening"}
          </Button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
          <div className="p-3 rounded-xl bg-surface-subtle/50 border border-border text-center">
            <span className="text-[10px] text-text-tertiary block font-medium">
              {isDictationOnly
                ? isVi
                  ? "Độ chính xác chính tả"
                  : "Dictation Accuracy"
                : isVi
                ? "Độ chính xác câu hỏi"
                : "Question Accuracy"}
            </span>
            <span className="text-lg font-black text-indigo-600 dark:text-indigo-400">
              {(stats?.total_questions || 0) > 0 || (stats?.dictation_words || 0) > 0
                ? `${overallListening}%`
                : "--"}
            </span>
            {!!stats?.dictation_words && (
              <p className="text-[10px] text-text-tertiary">
                {isVi ? "Ô chính tả:" : "Dictation:"} {Math.round(stats.dictation_accuracy ?? 0)}%
              </p>
            )}
          </div>

          <div className="p-3 rounded-xl bg-surface-subtle/50 border border-border text-center">
            <span className="text-[10px] text-text-tertiary block font-medium">
              {isVi ? "Số câu đã luyện" : "Questions Practiced"}
            </span>
            <span className="text-lg font-black text-text-primary">
              {stats?.total_questions ?? 0} {isVi ? "câu" : "qs"}
            </span>
            <span className="text-[10px] text-text-tertiary block">
              {isVi
                ? `${stats?.dictation_words || 0} ô chép chính tả · ${stats?.total_attempts || 0} bài làm`
                : `${stats?.dictation_words || 0} dictation blanks · ${stats?.total_attempts || 0} sessions`}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-surface-subtle/50 border border-border text-center">
            <span className="text-[10px] text-text-tertiary block font-medium">
              {isVi ? "Xu hướng phong độ" : "Performance Trend"}
            </span>
            <span className="text-lg font-black text-indigo-600 dark:text-indigo-400">
              {formatTrendName(stats?.trend, isVi)}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-surface-subtle/50 border border-border text-center">
            <span className="text-[10px] text-text-tertiary block font-medium">
              {isVi ? "Ước tính CEFR" : "Estimated CEFR"}
            </span>
            <span className="text-lg font-black text-primary">
              {cefrData?.confidence && cefrData.confidence !== "LOW"
                ? cefrData.estimated_level
                : isVi
                ? "Chưa đủ dữ liệu"
                : "Not enough data"}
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

      {/* 3. SO SÁNH 7 NGÀY GẦN NHẤT VS 7 NGÀY TRƯỚC (WEEKLY VELOCITY) */}
      {weeklyListening && (
        <Card className="dashboard-card p-5 space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <Calendar size={16} className="text-indigo-500" />
              <h4 className="text-xs font-bold text-text-primary">
                {isVi
                  ? "So sánh Theo Tuần (7 ngày gần nhất vs 7 ngày trước)"
                  : "Weekly Comparison (Last 7 Days vs Previous 7 Days)"}
              </h4>
            </div>
            {listeningImprovement !== 0 &&
              hasThisWeekListening &&
              hasLastWeekListening && (
                <span
                  className={`text-xs font-black px-2 py-0.5 rounded-lg border ${
                    listeningImprovement > 0
                      ? "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/30"
                      : "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30"
                  }`}
                >
                  {listeningImprovement > 0
                    ? `↑ +${listeningImprovement}pp`
                    : `↓ ${listeningImprovement}pp`}
                </span>
              )}
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <div className="p-3 rounded-xl bg-surface-subtle/40 border border-border/50">
              <span className="text-[11px] text-text-tertiary block font-medium">
                {isVi ? "7 ngày gần nhất" : "Last 7 days"}
              </span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-base font-black text-indigo-600 dark:text-indigo-400">
                  {hasThisWeekListening
                    ? `${Math.round((weeklyListening.accuracy ?? 0) * 10) / 10}%`
                    : "--"}
                </span>
                <span className="text-[11px] text-text-secondary">
                  {(weeklyListening.attempts ?? 0) > 0
                    ? isVi
                      ? `(${weeklyListening.correct ?? 0}/${weeklyListening.attempts ?? 0} câu đúng)`
                      : `(${weeklyListening.correct ?? 0}/${weeklyListening.attempts ?? 0} correct)`
                    : (weeklyListening.dictation_words ?? 0) > 0
                    ? isVi
                      ? `(${weeklyListening.dictation_correct ?? 0}/${weeklyListening.dictation_words ?? 0} ô đúng)`
                      : `(${weeklyListening.dictation_correct ?? 0}/${weeklyListening.dictation_words ?? 0} blanks correct)`
                    : isVi
                    ? "(0/0 câu đúng)"
                    : "(0/0 correct)"}
                </span>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-surface-subtle/40 border border-border/50">
              <span className="text-[11px] text-text-tertiary block font-medium">
                {isVi ? "7 ngày trước đó" : "Previous 7 days"}
              </span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-base font-black text-text-primary">
                  {hasLastWeekListening
                    ? `${Math.round((lastWeekListening?.accuracy ?? 0) * 10) / 10}%`
                    : "--"}
                </span>
                <span className="text-[11px] text-text-secondary">
                  {(lastWeekListening?.attempts ?? 0) > 0
                    ? isVi
                      ? `(${lastWeekListening?.correct ?? 0}/${lastWeekListening?.attempts ?? 0} câu đúng)`
                      : `(${lastWeekListening?.correct ?? 0}/${lastWeekListening?.attempts ?? 0} correct)`
                    : (lastWeekListening?.dictation_words ?? 0) > 0
                    ? isVi
                      ? `(${lastWeekListening?.dictation_correct ?? 0}/${lastWeekListening?.dictation_words ?? 0} ô đúng)`
                      : `(${lastWeekListening?.dictation_correct ?? 0}/${lastWeekListening?.dictation_words ?? 0} blanks correct)`
                    : isVi
                    ? "(0/0 câu đúng)"
                    : "(0/0 correct)"}
                </span>
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* 4. CHỈ SỐ HÀNH VI LUYỆN NGHE (BEHAVIORAL METRICS) */}
      <Card className="dashboard-card p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Repeat size={16} className="text-indigo-500" />
          <h4 className="text-xs font-bold text-text-primary">
            {isVi
              ? `Hành Vi & Thói Quen Luyện Nghe · ${periodLabel}`
              : `Listening Behavior · ${periodLabel}`}
          </h4>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <div className="p-3 rounded-xl bg-surface-subtle/40 border border-border/50 text-center">
            <span className="text-[11px] text-text-tertiary block font-medium">
              {isVi ? "Số lần nghe lại trung bình" : "Average Audio Replays"}
            </span>
            <span className="text-lg font-black text-indigo-600 dark:text-indigo-400 tabular-nums">
              {hasAvgReplays
                ? `${Number(listeningBehavior!.avg_replays).toFixed(1)} ${
                    isVi ? "lần" : "replays"
                  }`
                : "--"}
            </span>
            <span className="text-[10px] text-text-tertiary block">
              {hasAvgReplays
                ? isVi
                  ? "Mức độ phụ thuộc âm thanh"
                  : "Audio replay dependency"
                : isVi
                ? "Chưa có dữ liệu"
                : "No data"}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-surface-subtle/40 border border-border/50 text-center">
            <span className="text-[11px] text-text-tertiary block font-medium">
              {isVi ? "Thời gian trung bình mỗi bài" : "Avg Time per Session"}
            </span>
            <span className="text-lg font-black text-primary tabular-nums">
              {listeningBehavior?.avg_time_seconds
                ? `${Math.round(listeningBehavior.avg_time_seconds)} ${
                    isVi ? "giây" : "s"
                  }`
                : "--"}
            </span>
            <span className="text-[10px] text-text-tertiary block">
              {isVi ? "Tốc độ phản xạ nhận thức" : "Comprehension response speed"}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-surface-subtle/40 border border-border/50 text-center">
            <span className="text-[11px] text-text-tertiary block font-medium">
              {isVi ? "Tổng lượt nghe hoàn thành" : "Completed Listening Sessions"}
            </span>
            <span className="text-lg font-black text-indigo-600 dark:text-indigo-400 tabular-nums">
              {stats?.total_attempts ?? 0} {isVi ? "bài" : "sessions"}
            </span>
            <span className="text-[10px] text-text-tertiary block">
              {periodLabel}
            </span>
          </div>
        </div>
      </Card>

      {/* 5. PHÂN TÍCH ĐIỂM YẾU CỐT LÕI (CORE WEAKNESSES) */}
      <Card className="dashboard-card p-5 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <AlertTriangle size={16} className="text-rose-500" />
            <h4 className="text-xs font-bold text-text-primary">
              {isVi
                ? "Điểm Yếu Nghe Hiểu Trọng Tâm (Listening Weaknesses)"
                : "Core Listening Weaknesses"}
            </h4>
          </div>
          <span className="text-[11px] text-text-tertiary">
            {isVi ? "Dạng bài cần cải thiện phản xạ" : "Areas needing extra practice"}
          </span>
        </div>

        {loadingExtras ? (
          <div className="py-6 flex items-center justify-center gap-2 text-text-tertiary text-xs">
            <Loader2 size={16} className="animate-spin text-primary" />
            {isVi
              ? "Đang phân tích điểm yếu nghe hiểu..."
              : "Analyzing listening weaknesses..."}
          </div>
        ) : weaknesses.length > 0 ? (
          <div className="space-y-2.5">
            {weaknesses.slice(0, 4).map((w, idx) => {
              const displayName = resolveDimensionLabel(
                w.dimension_name,
                w.dimension_id,
                isVi
              );
              return (
                <div
                  key={w.dimension_id || idx}
                  className="p-3 rounded-xl border border-rose-500/20 bg-rose-500/5 space-y-2"
                >
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-rose-500/20 text-rose-600 dark:text-rose-400 flex items-center justify-center text-[10px] font-black">
                        {idx + 1}
                      </span>
                      <span className="font-bold text-xs text-text-primary">
                        {displayName}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-black text-rose-600 dark:text-rose-400">
                        {w.accuracy.toFixed(0)}% {isVi ? "đúng" : "accuracy"}
                      </span>
                      <Button
                        size="sm"
                        onClick={() =>
                          onNavigate(getListeningPracticeHref(w.dimension_id))
                        }
                        className="text-[10px] h-6 px-2.5 bg-rose-600 hover:bg-rose-700 text-white font-bold"
                      >
                        {isVi ? "Luyện ngay" : "Practice now"}
                      </Button>
                    </div>
                  </div>

                  {(w.ai_insights?.root_cause ||
                    w.ai_insights?.exam_trap ||
                    w.ai_insights?.context_hint ||
                    w.ai_insights?.suggested_fix) && (
                    <div className="text-xs text-text-secondary space-y-1.5 rounded-lg border border-indigo-200/60 dark:border-indigo-500/25 bg-indigo-500/[0.04] p-2.5">
                      {w.ai_insights.root_cause && (
                        <p>
                          <strong className="text-rose-600 dark:text-rose-400">
                            {isVi ? "Nguyên nhân AI:" : "Root Cause:"}
                          </strong>{" "}
                          {w.ai_insights.root_cause}
                        </p>
                      )}
                      {w.ai_insights.exam_trap && (
                        <p>
                          <strong className="text-amber-600 dark:text-amber-400">
                            {isVi ? "Bẫy đề thi:" : "Exam Trap:"}
                          </strong>{" "}
                          {w.ai_insights.exam_trap}
                        </p>
                      )}
                      {w.ai_insights.context_hint && (
                        <p>
                          <strong className="text-sky-600 dark:text-sky-400">
                            {isVi ? "Gợi ý ngữ cảnh:" : "Context Hint:"}
                          </strong>{" "}
                          {w.ai_insights.context_hint}
                        </p>
                      )}
                      {w.ai_insights.suggested_fix && (
                        <p>
                          <strong className="text-emerald-600 dark:text-emerald-400">
                            {isVi ? "Cách khắc phục:" : "Suggested Fix:"}
                          </strong>{" "}
                          {w.ai_insights.suggested_fix}
                        </p>
                      )}
                    </div>
                  )}

                  {w.recommended_actions && w.recommended_actions.length > 0 && (
                    <div className="text-[11px] text-text-secondary flex items-start gap-1.5 pt-1 border-t border-rose-500/10">
                      <Lightbulb size={13} className="text-amber-500 shrink-0 mt-0.5" />
                      <span>{w.recommended_actions[0]}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="p-4 rounded-xl bg-surface-subtle/30 border border-border text-center text-xs text-text-tertiary">
            <CheckCircle size={20} className="text-indigo-500 mx-auto mb-1" />
            {isVi
              ? "Tuyệt vời! Không phát hiện lỗ hổng nghiêm trọng trong kỹ năng nghe."
              : "Great job! No critical listening gaps detected in this period."}
          </div>
        )}
      </Card>

      {/* 6. HIỆU QUẢ THEO NGỮ CẢNH THỰC TẾ (BY CONTEXT) */}
      {(() => {
        const classifiedContexts = Object.entries(stats?.by_context || {}).filter(
          ([ctxKey, ctxVal]) => {
            const k = String(ctxKey || "").trim().toLowerCase();
            const n = String(ctxVal?.context_name || "").trim().toLowerCase();
            return (
              Boolean(k) &&
              k !== "general" &&
              k !== "unknown" &&
              k !== "unclassified" &&
              !n.includes("chưa phân loại") &&
              n !== "unclassified"
            );
          }
        );
        if (classifiedContexts.length === 0) return null;
        return (
          <Card className="dashboard-card p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Sparkles size={16} className="text-indigo-500" />
              <h4 className="text-xs font-bold text-text-primary">
                {isVi
                  ? "Độ Chính Xác Nghe Hiểu Theo Ngữ Cảnh (Contextual Listening)"
                  : "Contextual Listening Accuracy"}
              </h4>
            </div>
            <p className="text-[11px] text-text-tertiary">
              {isVi
                ? "Khả năng bắt từ khóa và xử lý thông tin âm thanh trong các môi trường giao tiếp"
                : "Keyword recognition and audio comprehension across real-world scenarios"}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
              {classifiedContexts.map(([ctxKey, ctxVal]) => (
                <div
                  key={ctxKey}
                  className="p-3 rounded-xl border border-border bg-surface-subtle/30 space-y-1.5"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-text-primary">
                      {resolveDimensionLabel(ctxVal.context_name, ctxKey, isVi)}
                    </span>
                    <span
                      className={`font-black ${
                        (ctxVal.accuracy ?? 0) >= 75
                          ? "text-indigo-600 dark:text-indigo-400"
                          : (ctxVal.accuracy ?? 0) >= 55
                          ? "text-amber-600 dark:text-amber-400"
                          : "text-rose-600 dark:text-rose-400"
                      }`}
                    >
                      {(ctxVal.accuracy ?? 0).toFixed(0)}%
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-surface-subtle rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        (ctxVal.accuracy ?? 0) >= 75
                          ? "bg-indigo-500"
                          : (ctxVal.accuracy ?? 0) >= 55
                          ? "bg-amber-500"
                          : "bg-rose-500"
                      }`}
                      style={{ width: `${Math.min(ctxVal.accuracy ?? 0, 100)}%` }}
                    />
                  </div>
                  <div className="text-[10px] text-text-tertiary">
                    {ctxVal.correct}/{ctxVal.total}{" "}
                    {isVi ? "câu đúng" : "correct"}
                  </div>
                </div>
              ))}
            </div>
          </Card>
        );
      })()}

      {/* 7. PART BREAKDOWN (ENHANCED) */}
      {displayedDimensions.length > 0 && (
        <Card className="dashboard-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-text-primary">
              {isVi
                ? "Chi Tiết Từng Phần Khảo Thí Nghe (Part 1–4 & Dạng bài)"
                : "Listening Breakdown (Part 1–4 & Exercise Types)"}
            </h4>
            <span className="text-[11px] text-text-tertiary">
              {displayedDimensions.length}{" "}
              {isVi ? "dạng bài" : displayedDimensions.length === 1 ? "type" : "types"}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {displayedDimensions.map(([part, dimStats]) => {
              const acc = Math.round(dimStats.accuracy || 0);
              const partName = resolveDimensionLabel(dimStats.name, part, isVi);
              const isDictation = part.toLowerCase().includes("dictation");
              return (
                <div
                  key={part}
                  className="p-3.5 rounded-xl bg-surface-subtle/40 border border-border/80 flex items-center justify-between"
                >
                  <div>
                    <span className="text-xs font-bold text-text-primary block">
                      {partName}
                    </span>
                    <span className="text-[10px] text-text-tertiary">
                      {dimStats.correct || 0}/{dimStats.total || 0}{" "}
                      {isVi
                        ? `${isDictation ? "ô" : "câu"} đúng`
                        : `${isDictation ? "blanks" : "questions"} correct`}
                    </span>
                  </div>
                  <div className="text-right">
                    <span
                      className={`text-sm font-black ${
                        acc >= 75
                          ? "text-indigo-500 dark:text-indigo-400"
                          : acc >= 50
                          ? "text-amber-500 dark:text-amber-400"
                          : "text-rose-500 dark:text-rose-400"
                      }`}
                    >
                      {acc}%
                    </span>
                    <div className="w-16 bg-surface-subtle h-1.5 rounded-full overflow-hidden mt-1">
                      <div
                        className={`h-full rounded-full ${
                          acc >= 75
                            ? "bg-indigo-500"
                            : acc >= 50
                            ? "bg-amber-500"
                            : "bg-rose-500"
                        }`}
                        style={{ width: `${Math.min(acc, 100)}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* 8. LỊCH SỬ PHIÊN LUYỆN NGHE GẦN ĐÂY (RECENT SESSIONS) */}
      {sessions && sessions.length > 0 && (
        <Card className="dashboard-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock size={16} className="text-indigo-500" />
              <h4 className="text-xs font-bold text-text-primary">
                {isVi
                  ? "Phiên Luyện Nghe Gần Đây (Recent Sessions)"
                  : "Recent Listening Sessions"}
              </h4>
            </div>
            <span className="text-[11px] text-text-tertiary">
              {isVi
                ? `${sessions.length} phiên mới nhất`
                : `Latest ${sessions.length} sessions`}
            </span>
          </div>

          <div className="space-y-2 pt-1">
            {sessions.map((s) => {
              const correctAnswers = s.correct_answers ?? s.correct_count ?? 0;
              const timeSeconds = s.time_spent_seconds ?? s.total_time_seconds ?? 0;
              const sessionTitle = s.context_name
                ? resolveDimensionLabel(s.context_name, s.exercise_type, isVi)
                : s.exercise_type
                ? formatDimensionName(s.exercise_type, isVi)
                : isVi
                ? "Luyện Nghe"
                : "Listening Practice";
              return (
                <div
                  key={s.session_id}
                  className="p-3 rounded-xl border border-border bg-surface-subtle/30 flex items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-text-primary">
                        {sessionTitle}
                      </span>
                      {s.cefr_level && (
                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-surface-subtle text-text-tertiary">
                          {s.cefr_level}
                        </span>
                      )}
                    </div>
                    <div className="text-[10px] text-text-tertiary mt-0.5">
                      {formatVietnamDateTime(s.completed_at, isVi)} •{" "}
                      {timeSeconds > 0 ? `${Math.round(timeSeconds)}s` : "--"}
                    </div>
                  </div>
                  <div className="text-right">
                    <span
                      className={`font-black text-sm ${
                        s.score_percent >= 80
                          ? "text-indigo-600 dark:text-indigo-400"
                          : s.score_percent >= 60
                          ? "text-amber-600 dark:text-amber-400"
                          : "text-rose-600 dark:text-rose-400"
                      }`}
                    >
                      {s.score_percent}%
                    </span>
                    <span className="text-[10px] text-text-tertiary block">
                      {correctAnswers}/{s.total_questions}{" "}
                      {isVi ? "đúng" : "correct"}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
}

export default ListeningDetailTab;
