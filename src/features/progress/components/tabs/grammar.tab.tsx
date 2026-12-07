"use client";

import { useState, useEffect } from "react";
import {
  Clock,
  AlertTriangle,
  CheckCircle,
  Lightbulb,
  Loader2,
  Sparkles,
  BookOpen,
  Calendar,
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
  resolveDimensionLabel,
  formatPeriodPhrase,
  formatConfidenceLevel,
  formatVietnamDateTime,
} from "@/features/progress/components/progress.helpers";
import { EvidenceBadge } from "@/features/progress/components/shared";
import { buildGrammarPracticeUrl } from "@/features/practice/lib/grammar.helpers";

export interface GrammarDetailTabProps {
  period?: TimePeriod;
  stats?: SkillStats;
  userId?: string;
  dashboardData?: PracticeDashboardData | null;
  onNavigate: (path: string) => void;
}

export function GrammarDetailTab({
  stats,
  period = "7d",
  userId,
  dashboardData,
  onNavigate,
}: GrammarDetailTabProps) {
  const { isVietnamese } = useLanguage();
  const isVi = isVietnamese;

  const [cefrData, setCefrData] = useState<{
    estimated_level: string;
    confidence: string;
    recommendation?: string;
  } | null>(null);
  const [fallbackWeaknesses, setWeaknesses] = useState<WeaknessAnalysis[]>([]);
  const [fallbackContextBreakdown, setContextBreakdown] = useState<
    Awaited<ReturnType<typeof progressService.getGrammarContextBreakdown>>
  >(null);
  const [sessions, setSessions] = useState<
    NonNullable<Awaited<ReturnType<typeof progressService.getGrammarSessions>>>["items"]
  >([]);
  const [loadingExtras, setLoadingExtras] = useState(false);

  const weaknesses =
    dashboardData?.analytics?.weaknesses.filter((w) => w.skill === "grammar") ??
    fallbackWeaknesses;
  const contextBreakdown =
    dashboardData?.analytics?.grammar_context ?? fallbackContextBreakdown;

  useEffect(() => {
    if (!userId) return;
    let isMounted = true;
    setLoadingExtras(true);
    setWeaknesses([]);
    setContextBreakdown(null);
    setSessions([]);
    Promise.all([
      progressService
        .getSkillCEFR(userId, "grammar", period)
        .then((cefr) => {
          if (isMounted) setCefrData(cefr);
        })
        .catch(() => {}),
      dashboardData?.analytics
        ? Promise.resolve()
        : progressService
            .getSkillWeaknesses(userId, "grammar", period)
            .then((weakList) => {
              if (isMounted) setWeaknesses(weakList || []);
            })
            .catch(() => {}),
      dashboardData?.analytics
        ? Promise.resolve()
        : progressService
            .getGrammarContextBreakdown(userId, period)
            .then((ctxBreakdown) => {
              if (isMounted) setContextBreakdown(ctxBreakdown);
            })
            .catch(() => {}),
      progressService
        .getGrammarSessions(userId, 5, 1, period)
        .then((sessionsRes) => {
          if (isMounted) setSessions(sessionsRes?.items || []);
        })
        .catch(() => {}),
    ]).finally(() => {
      if (isMounted) setLoadingExtras(false);
    });

    return () => {
      isMounted = false;
    };
  }, [userId, period, Boolean(dashboardData?.analytics)]);

  const overallGrammar = Math.round(stats?.accuracy ?? 0);

  const weeklyGrammar = dashboardData?.weekly_comparison?.this_week?.grammar;
  const lastWeekGrammar = dashboardData?.weekly_comparison?.last_week?.grammar;
  const rawGrammarImprovement =
    dashboardData?.weekly_comparison?.grammar_improvement ?? 0;
  const grammarImprovement = Math.round(rawGrammarImprovement * 10) / 10;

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
      {/* 1. HEADER STATS CARD */}
      <Card className="dashboard-card p-5 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-600 dark:text-amber-400 text-xl font-bold">
              📚
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-text-primary">
                  {isVi
                    ? "Kỹ năng Ngữ pháp (Grammar Proficiency)"
                    : "Grammar Proficiency"}
                </h3>
                <EvidenceBadge level={stats?.evidence?.level} />
              </div>
              <p className="text-xs text-text-tertiary">
                {isVi
                  ? "Đánh giá mức độ làm chủ các chuyên đề ngữ pháp theo khung CEFR"
                  : "Mastery tracking across grammar topics aligned with the CEFR scale"}
              </p>
            </div>
          </div>
          <Button
            onClick={() => onNavigate("/grammar")}
            className="text-xs bg-amber-600 hover:bg-amber-700 text-white font-bold"
          >
            {isVi ? "Vào Luyện Ngữ Pháp" : "Practice Grammar"}
          </Button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
          <div className="p-3 rounded-xl bg-surface-subtle/50 border border-border text-center">
            <span className="text-[10px] text-text-tertiary block font-medium">
              {isVi ? "Độ chính xác trung bình" : "Average Accuracy"}
            </span>
            <span className="text-lg font-black text-amber-600 dark:text-amber-400">
              {(stats?.total_questions ?? 0) > 0 ? `${overallGrammar}%` : "--"}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-surface-subtle/50 border border-border text-center">
            <span className="text-[10px] text-text-tertiary block font-medium">
              {isVi ? "Số câu đã luyện" : "Questions Practiced"}
            </span>
            <span className="text-lg font-black text-text-primary">
              {stats?.total_questions || 0} {isVi ? "câu" : "qs"}
            </span>
            <span className="text-[10px] text-text-tertiary block">
              {isVi
                ? `(${stats?.total_attempts || 0} phiên làm)`
                : `(${stats?.total_attempts || 0} sessions)`}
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

      {/* 3. SO SÁNH 7 NGÀY GẦN NHẤT VS 7 NGÀY TRƯỚC (WEEKLY COMPARISON) */}
      {weeklyGrammar && (
        <Card className="dashboard-card p-5 space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <Calendar size={16} className="text-amber-500" />
              <h4 className="text-xs font-bold text-text-primary">
                {isVi
                  ? "So sánh Theo Tuần (7 ngày gần nhất vs 7 ngày trước)"
                  : "Weekly Comparison (Last 7 Days vs Previous 7 Days)"}
              </h4>
            </div>
            {grammarImprovement !== 0 &&
              (weeklyGrammar?.attempts ?? 0) > 0 &&
              (lastWeekGrammar?.attempts ?? 0) > 0 && (
                <span
                  className={`text-xs font-black px-2 py-0.5 rounded-lg border ${
                    grammarImprovement > 0
                      ? "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border-indigo-500/30"
                      : "bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30"
                  }`}
                >
                  {grammarImprovement > 0
                    ? `↑ +${grammarImprovement}pp`
                    : `↓ ${grammarImprovement}pp`}
                </span>
              )}
          </div>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <div className="p-3 rounded-xl bg-surface-subtle/40 border border-border/50">
              <span className="text-[11px] text-text-tertiary block font-medium">
                {isVi ? "7 ngày gần nhất" : "Last 7 days"}
              </span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-base font-black text-amber-600 dark:text-amber-400">
                  {(weeklyGrammar.attempts ?? 0) > 0
                    ? `${Math.round((weeklyGrammar.accuracy ?? 0) * 10) / 10}%`
                    : "--"}
                </span>
                <span className="text-[11px] text-text-secondary">
                  {isVi
                    ? `(${weeklyGrammar.correct ?? 0}/${weeklyGrammar.attempts ?? 0} câu đúng)`
                    : `(${weeklyGrammar.correct ?? 0}/${weeklyGrammar.attempts ?? 0} correct)`}
                </span>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-surface-subtle/40 border border-border/50">
              <span className="text-[11px] text-text-tertiary block font-medium">
                {isVi ? "7 ngày trước đó" : "Previous 7 days"}
              </span>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-base font-black text-text-primary">
                  {(lastWeekGrammar?.attempts ?? 0) > 0
                    ? `${Math.round((lastWeekGrammar?.accuracy ?? 0) * 10) / 10}%`
                    : "--"}
                </span>
                <span className="text-[11px] text-text-secondary">
                  {isVi
                    ? `(${lastWeekGrammar?.correct ?? 0}/${lastWeekGrammar?.attempts ?? 0} câu đúng)`
                    : `(${lastWeekGrammar?.correct ?? 0}/${lastWeekGrammar?.attempts ?? 0} correct)`}
                </span>
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* 4. PHÂN TÍCH ĐIỂM YẾU CỐT LÕI (WEAKNESS DEEP ANALYSIS) */}
      <Card className="dashboard-card p-5 space-y-4">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <AlertTriangle size={16} className="text-rose-500" />
            <h4 className="text-xs font-bold text-text-primary">
              {isVi
                ? "Điểm Yếu Ngữ Pháp Cốt Lõi (Core Weaknesses)"
                : "Core Grammar Weaknesses"}
            </h4>
          </div>
          <span className="text-[11px] text-text-tertiary">
            {isVi ? "Xếp hạng theo mức độ ảnh hưởng" : "Ranked by impact"}
          </span>
        </div>

        {loadingExtras ? (
          <div className="py-6 flex items-center justify-center gap-2 text-text-tertiary text-xs">
            <Loader2 size={16} className="animate-spin text-primary" />
            {isVi
              ? "Đang phân tích điểm yếu ngữ pháp..."
              : "Analyzing grammar weaknesses..."}
          </div>
        ) : weaknesses.length > 0 ? (
          <div className="space-y-2.5">
            {weaknesses.slice(0, 5).map((w, idx) => {
              const localizedGrammarName = isVi
                ? w.grammar_knowledge?.name_vi || w.grammar_knowledge?.name_en
                : w.grammar_knowledge?.name_en || w.grammar_knowledge?.name_vi;
              const displayName =
                localizedGrammarName ||
                resolveDimensionLabel(w.dimension_name, w.dimension_id, isVi);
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
                      {w.grammar_knowledge?.cefr_level && (
                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-700 dark:text-amber-300">
                          {w.grammar_knowledge.cefr_level}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-black text-rose-600 dark:text-rose-400">
                        {w.accuracy.toFixed(0)}% {isVi ? "đúng" : "accuracy"}
                      </span>
                      <Button
                        size="sm"
                        onClick={() =>
                          onNavigate(
                            buildGrammarPracticeUrl({
                              grammarKnowledgeId: w.dimension_id,
                              topicCode: w.grammar_knowledge?.code,
                              cefrLevel: w.grammar_knowledge?.cefr_level,
                              topicName: displayName,
                            })
                          )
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
              ? `Tuyệt vời! Không phát hiện lỗ hổng ngữ pháp nghiêm trọng ${formatPeriodPhrase(
                  period,
                  true
                )}.`
              : `Great job! No critical grammar gaps detected ${formatPeriodPhrase(
                  period,
                  false
                )}.`}
          </div>
        )}
      </Card>

      {/* 5. PHÂN TÍCH ỨNG DỤNG THEO NGỮ CẢNH (GRAMMAR IN CONTEXT) */}
      {(() => {
        const rawByContext = (contextBreakdown?.by_context ||
          stats?.by_context ||
          {}) as Record<
          string,
          {
            context_name?: string;
            accuracy?: number;
            total?: number;
            correct?: number;
            grammar_topics?: string[];
          }
        >;
        const classifiedContexts = Object.entries(rawByContext).filter(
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
              <Sparkles size={16} className="text-amber-500" />
              <h4 className="text-xs font-bold text-text-primary">
                {isVi
                  ? "Ứng Dụng Ngữ Pháp Theo Ngữ Cảnh Thực Tế (Grammar in Context)"
                  : "Grammar in Real-World Contexts"}
              </h4>
            </div>
            <p className="text-[11px] text-text-tertiary">
              {isVi
                ? "Tỉ lệ áp dụng cấu trúc ngữ pháp chính xác trong từng bối cảnh giao tiếp cụ thể"
                : "Grammar accuracy across specific real-world communication scenarios"}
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
                        (ctxVal.accuracy ?? 0) >= 70
                          ? "text-indigo-600 dark:text-indigo-400"
                          : (ctxVal.accuracy ?? 0) >= 50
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
                        (ctxVal.accuracy ?? 0) >= 70
                          ? "bg-indigo-500"
                          : (ctxVal.accuracy ?? 0) >= 50
                          ? "bg-amber-500"
                          : "bg-rose-500"
                      }`}
                      style={{ width: `${Math.min(ctxVal.accuracy ?? 0, 100)}%` }}
                    />
                  </div>
                  {ctxVal.grammar_topics && ctxVal.grammar_topics.length > 0 && (
                    <div className="text-[10px] text-text-tertiary truncate">
                      {isVi ? "Chủ điểm:" : "Topics:"}{" "}
                      {ctxVal.grammar_topics
                        .slice(0, 3)
                        .map((topic) => resolveDimensionLabel(topic, topic, isVi))
                        .join(", ")}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </Card>
        );
      })()}

      {/* 6. CHUYÊN ĐỀ NGỮ PHÁP (TOPICS BREAKDOWN) */}
      {displayedDimensions.length > 0 && (
        <Card className="dashboard-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BookOpen size={16} className="text-amber-500" />
              <h4 className="text-xs font-bold text-text-primary">
                {isVi
                  ? "Chi Tiết Từng Chuyên Đề Ngữ Pháp (Topic Progress)"
                  : "Grammar Topic Progress"}
              </h4>
            </div>
            <span className="text-[11px] text-text-tertiary">
              {displayedDimensions.length}{" "}
              {isVi
                ? "chủ đề"
                : displayedDimensions.length === 1
                ? "topic"
                : "topics"}
            </span>
          </div>

          <div className="space-y-2 pt-1">
            {displayedDimensions.map(([key, value]) => {
              const displayName = resolveDimensionLabel(value.name, key, isVi);
              return (
                <div
                  key={key}
                  className="p-3 rounded-xl border border-border bg-surface-subtle/30 space-y-1.5"
                >
                  <div className="flex items-center justify-between text-xs gap-2">
                    <span className="font-semibold text-text-primary">
                      {displayName}
                    </span>
                    <span className="font-bold text-amber-600 dark:text-amber-400 shrink-0">
                      {value.accuracy.toFixed(0)}% ({value.correct}/{value.total}{" "}
                      {isVi ? "câu" : "qs"})
                    </span>
                  </div>
                  <div className="w-full h-2 bg-surface-subtle rounded-full overflow-hidden">
                    <div
                      className="h-full bg-amber-500 rounded-full transition-all"
                      style={{ width: `${Math.min(value.accuracy, 100)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* 7. LỊCH SỬ PHIÊN LUYỆN TẬP GẦN ĐÂY (RECENT PRACTICE SESSIONS) */}
      {sessions && sessions.length > 0 && (
        <Card className="dashboard-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock size={16} className="text-amber-500" />
              <h4 className="text-xs font-bold text-text-primary">
                {isVi
                  ? "Phiên Luyện Tập Ngữ Pháp Gần Đây (Recent Sessions)"
                  : "Recent Grammar Sessions"}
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
              const correctCount = s.correct_count ?? s.correct_answers ?? 0;
              const timeSeconds = s.total_time_seconds ?? s.time_spent_seconds ?? 0;
              const sessionTitle = isVi
                ? s.topic_name_vi || s.topic_name_en || "Luyện tập Ngữ pháp"
                : s.topic_name_en || s.topic_name_vi || "Grammar Practice";
              return (
                <button
                  type="button"
                  key={s.session_id}
                  onClick={() =>
                    onNavigate(
                      `/grammar?session=${encodeURIComponent(s.session_id)}`
                    )
                  }
                  className="w-full text-left p-3 rounded-xl border border-border bg-surface-subtle/30 hover:border-amber-500/40 hover:bg-surface-subtle/60 transition flex items-center justify-between gap-3 text-xs cursor-pointer"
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
                      {correctCount}/{s.total_questions}{" "}
                      {isVi ? "đúng" : "correct"}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
}

export default GrammarDetailTab;

