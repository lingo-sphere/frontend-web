// Khối hợp nhất Chẩn đoán điểm yếu AI cá nhân hóa & Kế hoạch ôn tập trên trang Tiến độ (/progress).
"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  Clock,
  Compass,
  Crown,
  Lightbulb,
  Loader2,
  ShieldAlert,
  Sparkles,
  Target,
} from "lucide-react";
import { Button } from "@/components/button";
import { UpgradeModal } from "@/features/upgrade/components/upgrade.modal";
import { useLanguage } from "@/hooks/use.language";
import type {
  AIDailySummary,
  AIDiagnosticWeakness,
} from "@/features/progress/services/progress.service";
import {
  formatDimensionName,
  formatSkillName,
  formatVietnamDateTime,
} from "./progress.helpers";

export interface UnifiedWeaknessItem extends Partial<AIDiagnosticWeakness> {
  accuracy?: number;
  questions?: number;
  grammar_knowledge?: {
    name_vi?: string;
    name_en?: string;
  };
}

interface AiDiagnosisPanelProps {
  summary?: AIDailySummary | null;
  topWeaknesses: UnifiedWeaknessItem[];
  weakTopicsCount?: number;
  onAnalyzeAI?: () => void;
  isAnalyzingAI?: boolean;
  onNavigate: (path: string) => void;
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

function resolveSkillKey(w: UnifiedWeaknessItem): string {
  const s = String(w.skill || w.domain || "").trim().toLowerCase();
  if (KNOWN_SKILLS.has(s)) return s;
  const wt = String(w.weakness_type || "").trim().toLowerCase();
  if (KNOWN_SKILLS.has(wt)) return wt;
  return "general";
}

function getSkillPillClass(skill: string): string {
  switch (skill) {
    case "reading":
      return "bg-blue-500/10 text-blue-700 ring-blue-500/20 dark:text-blue-300";
    case "listening":
      return "bg-sky-500/10 text-sky-700 ring-sky-500/20 dark:text-sky-300";
    case "grammar":
      return "bg-amber-500/10 text-amber-700 ring-amber-500/20 dark:text-amber-300";
    case "writing":
      return "bg-violet-500/10 text-violet-700 ring-violet-500/20 dark:text-violet-300";
    case "speaking":
      return "bg-rose-500/10 text-rose-700 ring-rose-500/20 dark:text-rose-300";
    case "pronunciation":
      return "bg-emerald-500/10 text-emerald-700 ring-emerald-500/20 dark:text-emerald-300";
    case "vocabulary":
      return "bg-purple-500/10 text-purple-700 ring-purple-500/20 dark:text-purple-300";
    default:
      return "bg-surface-subtle text-text-secondary ring-border";
  }
}

function buildTargetedSkillPath(
  skill: string,
  item?: UnifiedWeaknessItem
): string {
  const normalized = skill.trim().toLowerCase();
  const rawTarget = String(item?.target_id || item?.dimension_id || "").trim();
  const topicLabel = String(
    item?.display_topic || item?.topic_name || item?.dimension_name || ""
  ).trim();
  const isContext = String(item?.weakness_type || "").toLowerCase() === "context";

  if (normalized === "pronunciation") {
    const cleanSym = rawTarget.replace(/^\/+|\/+$/g, "").trim();
    return cleanSym && cleanSym !== "general" && cleanSym.length <= 12
      ? `/ipa?phoneme=${encodeURIComponent(cleanSym)}&action=practice`
      : "/ipa";
  }
  if (normalized === "grammar") {
    if (isContext && rawTarget) {
      return `/grammar?context_id=${encodeURIComponent(rawTarget)}${topicLabel ? `&topic_name=${encodeURIComponent(topicLabel)}` : ""}`;
    }
    return rawTarget && rawTarget !== "general"
      ? `/grammar?grammar_knowledge_id=${encodeURIComponent(rawTarget)}${topicLabel ? `&topic_name=${encodeURIComponent(topicLabel)}` : ""}`
      : "/grammar";
  }
  if (normalized === "listening") {
    if (isContext && rawTarget) {
      return `/listening?context_id=${encodeURIComponent(rawTarget)}${topicLabel ? `&topic_name=${encodeURIComponent(topicLabel)}` : ""}`;
    }
    const upper = rawTarget.toUpperCase().replace(/[\s-]+/g, "_");
    if (upper.includes("DICTATION") || item?.is_dictation) return "/listening?tab=DICTATION";
    const partMatch = /^(?:LISTENING_)?PART_?([1-4])$/.exec(upper);
    if (partMatch) return `/listening?tab=PART_${partMatch[1]}`;
    const aliasMap: Record<string, string> = {
      PICTURE_DESCRIPTION: "PART_1",
      QUESTION_RESPONSE: "PART_2",
      SHORT_CONVERSATION: "PART_3",
      CONVERSATION: "PART_3",
      CONVERSATIONS: "PART_3",
      SHORT_TALK: "PART_4",
      TALKS: "PART_4",
    };
    if (aliasMap[upper]) return `/listening?tab=${aliasMap[upper]}`;
    return "/listening";
  }
  if (normalized === "reading") {
    if (isContext && rawTarget) {
      return `/reading?context_id=${encodeURIComponent(rawTarget)}${topicLabel ? `&topic_name=${encodeURIComponent(topicLabel)}` : ""}`;
    }
    const normalizedTarget = rawTarget.toUpperCase().replace(/[\s-]+/g, "_");
    const canonicalTarget =
      normalizedTarget === "PARAGRAPH_MATCHING" ? "INFO_MATCHING" : rawTarget;
    return canonicalTarget && canonicalTarget !== "general"
      ? `/reading?exercise_type=${encodeURIComponent(canonicalTarget)}${topicLabel ? `&topic_name=${encodeURIComponent(topicLabel)}` : ""}`
      : "/reading";
  }
  if (normalized === "writing" || normalized === "speaking") {
    if (isContext && rawTarget) {
      return `/${normalized}?context_id=${encodeURIComponent(rawTarget)}${topicLabel ? `&topic_name=${encodeURIComponent(topicLabel)}` : ""}`;
    }
    return `/${normalized}`;
  }
  if (normalized === "vocabulary") {
    return "/vocabulary/learn/wrong-words";
  }
  return "/practice/mistakes";
}

function resolveSafePath(
  rawUrl?: string,
  skill?: string,
  item?: UnifiedWeaknessItem
): string {
  const mapSkillRoute = (sk: string): string | null => {
    const normalized = sk.trim().toLowerCase();
    if (normalized === "grammar") return "/grammar";
    if (normalized === "reading") return "/reading";
    if (normalized === "listening") return "/listening";
    if (normalized === "writing") return "/writing";
    if (normalized === "speaking") return "/speaking";
    if (normalized === "pronunciation") return "/ipa";
    if (normalized === "vocabulary") return "/vocabulary/learn/wrong-words";
    return null;
  };

  if (rawUrl && rawUrl.startsWith("/")) {
    if (rawUrl.startsWith("/practice?")) {
      const qs = rawUrl.slice("/practice?".length);
      const search = new URLSearchParams(qs);
      const domain = search.get("domain");
      const topic = search.get("topic");
      const direct = domain ? mapSkillRoute(domain) : null;
      if (direct) {
        return topic && !direct.startsWith("/vocabulary")
          ? `${direct}?topic_name=${encodeURIComponent(topic)}`
          : direct;
      }
      return rawUrl;
    }
    if (!rawUrl.includes("?") && item && skill) {
      return buildTargetedSkillPath(skill, item);
    }
    return rawUrl;
  }

  return skill
    ? buildTargetedSkillPath(skill, item)
    : "/practice/mistakes";
}

function cleanInsightText(value?: string | null): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (trimmed.toLowerCase().startsWith("chưa đủ bằng chứng")) return null;
  return trimmed;
}

function resolveSeverityBadge(
  w: UnifiedWeaknessItem,
  isVi: boolean
): { label: string; className: string } | null {
  if (w.severity_level === "CRITICAL") {
    return {
      label: isVi ? "Ưu tiên cao" : "High priority",
      className:
        "bg-rose-500/12 text-rose-700 ring-rose-500/25 dark:text-rose-300",
    };
  }
  if (w.severity_level === "BLIND_SPOT") {
    return {
      label: isVi ? "Sai lặp lại" : "Blind spot",
      className:
        "bg-amber-500/12 text-amber-700 ring-amber-500/25 dark:text-amber-300",
    };
  }
  if (w.severity_level === "MODERATE") {
    return {
      label: isVi ? "Cần củng cố" : "Needs focus",
      className:
        "bg-sky-500/12 text-sky-700 ring-sky-500/25 dark:text-sky-300",
    };
  }
  return null;
}

function resolveRecoveryBadge(
  recovery: AIDiagnosticWeakness["recovery_status"],
  isVi: boolean
): { label: string; className: string } | null {
  if (!recovery?.status) return null;
  switch (recovery.status) {
    case "RECOVERING":
      return {
        label: isVi ? "Đang cải thiện" : "Recovering",
        className:
          "bg-emerald-500/12 text-emerald-700 ring-emerald-500/25 dark:text-emerald-300",
      };
    case "RECURRENT":
      return {
        label: isVi ? "Lặp lại" : "Recurring",
        className:
          "bg-orange-500/12 text-orange-700 ring-orange-500/25 dark:text-orange-300",
      };
    case "FLUCTUATING":
      return {
        label: isVi ? "Chưa ổn định" : "Fluctuating",
        className:
          "bg-amber-500/12 text-amber-700 ring-amber-500/25 dark:text-amber-300",
      };
    default:
      return null;
  }
}

export function AiDiagnosisPanel({
  summary,
  topWeaknesses,
  weakTopicsCount = 0,
  onAnalyzeAI,
  isAnalyzingAI = false,
  onNavigate,
}: AiDiagnosisPanelProps) {
  const { isVietnamese } = useLanguage();
  const isVi = isVietnamese;
  const [upgradeOpen, setUpgradeOpen] = useState(false);
  const [selectedSkill, setSelectedSkill] = useState<string>("all");
  const [expandedKey, setExpandedKey] = useState<string | null>(() => {
    const first = topWeaknesses[0];
    if (!first) return null;
    const hasDetails = Boolean(
      cleanInsightText(first.ai_insights?.root_cause || first.root_cause) ||
        cleanInsightText(first.ai_insights?.exam_trap || first.exam_trap) ||
        cleanInsightText(first.ai_insights?.context_hint || first.context_hint) ||
        cleanInsightText(
          first.ai_insights?.suggested_fix ||
            first.next_morning_step ||
            first.suggested_fix
        )
    );
    if (!hasDetails) return null;
    return first.topic_id || `${resolveSkillKey(first)}-${first.target_id || first.dimension_id || 0}-0`;
  });

  const availableSkills = useMemo(() => {
    const set = new Set<string>();
    topWeaknesses.forEach((w) => {
      const sk = resolveSkillKey(w);
      if (sk !== "general") set.add(sk);
    });
    return Array.from(set);
  }, [topWeaknesses]);

  const effectiveSkill =
    selectedSkill !== "all" && availableSkills.includes(selectedSkill)
      ? selectedSkill
      : "all";

  const visibleWeaknesses = useMemo(() => {
    const filtered =
      effectiveSkill === "all"
        ? topWeaknesses
        : topWeaknesses.filter((w) => resolveSkillKey(w) === effectiveSkill);
    return filtered.slice(0, 6);
  }, [topWeaknesses, effectiveSkill]);

  const isPending =
    summary?.diagnosis_status === "PENDING" || Boolean(isAnalyzingAI);
  const isAiSource = summary?.source === "AI";
  const isLimitReached = summary?.diagnosis_status === "LIMIT_REACHED";
  const quotaResetLabel = summary?.quota?.resets_at
    ? formatVietnamDateTime(summary.quota.resets_at, isVi)
    : isVi
      ? "00:00 ngày mai"
      : "00:00 tomorrow";
  const isFreePlan = summary?.quota?.plan !== "PREMIUM";
  const generatedLabel = summary?.generated_at
    ? formatVietnamDateTime(summary.generated_at, isVi)
    : null;
  const planSteps = Array.isArray(summary?.next_morning_plan)
    ? summary.next_morning_plan
    : [];

  const planGridClass =
    planSteps.length === 1
      ? "grid-cols-1"
      : planSteps.length === 2
        ? "grid-cols-1 sm:grid-cols-2"
        : "grid-cols-1 sm:grid-cols-3";

  const displayedWeaknessCount = Math.min(topWeaknesses.length, 6);
  const canTriggerAI =
    Boolean(onAnalyzeAI) &&
    topWeaknesses.length > 0 &&
    !isPending &&
    (summary?.quota?.remaining ?? 1) > 0 &&
    (!isAiSource || Boolean(summary?.is_stale));
  const diagnosisBadgeText = (() => {
    switch (summary?.diagnosis_status) {
      case "LIMIT_REACHED":
        return isVi ? "Hết lượt AI hôm nay" : "AI Limit Reached";
      case "DEFERRED":
        return isVi ? "Chờ làm mới AI" : "AI Cooldown";
      case "AWAITING_MORE_DATA":
        return isVi ? "Chờ thêm dữ liệu AI" : "Needs More Data";
      case "INSUFFICIENT_EVIDENCE":
        return isVi ? "Chưa đủ bằng chứng" : "Insufficient Evidence";
      default:
        return isVi ? "Tổng hợp tự động" : "Auto Summary";
    }
  })();
  const resolvedHeadline = (() => {
    if (isAiSource && summary?.headline?.trim()) {
      return summary.headline.trim();
    }
    if (displayedWeaknessCount > 0) {
      return isVi
        ? `Phát hiện ${displayedWeaknessCount} điểm kiến thức cần ưu tiên ôn lại. Gợi ý dưới đây được tổng hợp tự động trước khi AI chẩn đoán chuyên sâu.`
        : `Found ${displayedWeaknessCount} priority knowledge area${displayedWeaknessCount > 1 ? "s" : ""} to review. Auto-generated suggestions prior to deep AI diagnosis.`;
    }
    if (weakTopicsCount > 0) {
      return isVi
        ? `Chưa phát hiện điểm ngữ pháp hay kỹ năng yếu lặp lại. Xem ${weakTopicsCount} chủ đề cần cải thiện ở cột bên cạnh.`
        : `No recurring skill weaknesses detected. Check the ${weakTopicsCount} topic${weakTopicsCount > 1 ? "s" : ""} to improve on the right.`;
    }
    return isVi
      ? "Chưa ghi nhận điểm yếu nổi bật để phân tích. Tiếp tục luyện tập để AI theo dõi chính xác hơn."
      : "No standout weaknesses recorded yet. Keep practicing so AI can generate personalized insights.";
  })();

  // Trạng thái tích cực gọn gàng khi chưa có điểm yếu nào
  if (!summary && topWeaknesses.length === 0) {
    return (
      <section className="rounded-2xl border border-border/80 bg-card p-6 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_8px_24px_-12px_rgba(15,23,42,0.08)] dark:shadow-none">
        <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-500/12 text-emerald-600 ring-1 ring-emerald-500/20 dark:bg-emerald-500/15 dark:text-emerald-400">
              <CheckCircle2 className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <h3 className="text-[15px] font-extrabold tracking-tight text-text-primary">
                {isVi
                  ? "Chẩn đoán AI · Phong độ ổn định"
                  : "AI Diagnosis · Looking Good"}
              </h3>
              <p className="text-xs leading-relaxed text-text-secondary max-w-md">
                {isVi
                  ? "Chưa phát hiện điểm yếu lặp lại trong kỳ này. Tiếp tục luyện tập để AI theo dõi và gợi ý lộ trình cá nhân hóa."
                  : "No recurring weak spots detected in this period. Keep practicing so AI can track patterns and tailor your plan."}
              </p>
            </div>
          </div>
          <Button
            type="button"
            size="sm"
            onClick={() => onNavigate("/practice")}
            className="h-9 rounded-xl px-4 text-xs font-bold gap-1.5 shrink-0 cursor-pointer"
          >
            <span>{isVi ? "Luyện tập ngay" : "Start practice"}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </section>
    );
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-indigo-200/80 dark:border-indigo-500/30 bg-card shadow-[0_1px_2px_rgba(15,23,42,0.04),0_10px_28px_-14px_rgba(79,70,229,0.16)] dark:shadow-none">
      {/* Header gọn gàng với dải màu thương hiệu AI */}
      <div className="border-b border-border/70 bg-gradient-to-r from-indigo-500/[0.09] via-violet-500/[0.05] to-transparent dark:from-indigo-500/[0.16] dark:via-violet-500/[0.08] px-5 py-4">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm shadow-indigo-500/25">
              {isPending ? (
                <Loader2 className="h-4.5 w-4.5 animate-spin" />
              ) : (
                <Sparkles className="h-4.5 w-4.5" />
              )}
            </div>
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-[15px] font-extrabold tracking-tight text-text-primary">
                  {isVi ? "Chẩn đoán điểm yếu AI" : "AI Weakness Diagnosis"}
                </h3>
                {isPending ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/12 px-2 py-0.5 text-[10px] font-bold text-indigo-700 ring-1 ring-indigo-500/25 dark:text-indigo-300">
                    <Loader2 className="h-2.5 w-2.5 animate-spin" />
                    {isVi ? "Đang phân tích AI..." : "Analyzing with AI..."}
                  </span>
                ) : isAiSource ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/12 px-2 py-0.5 text-[10px] font-bold text-indigo-700 ring-1 ring-indigo-500/25 dark:text-indigo-300">
                    <Sparkles className="h-2.5 w-2.5" />
                    {isVi ? "Phân tích AI" : "AI Verified"}
                  </span>
                ) : (
                  <span className="inline-flex items-center rounded-full bg-surface-subtle px-2 py-0.5 text-[10px] font-semibold text-text-secondary ring-1 ring-border">
                    {diagnosisBadgeText}
                  </span>
                )}
              </div>

              {resolvedHeadline && (
                <p className="text-xs leading-relaxed text-text-secondary">
                  {resolvedHeadline}
                </p>
              )}
            </div>
          </div>

          {(summary?.quota || generatedLabel || canTriggerAI) && (
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-medium text-text-tertiary shrink-0 sm:pt-0.5 tabular-nums">
              {canTriggerAI && (
                <Button
                  type="button"
                  size="sm"
                  onClick={onAnalyzeAI}
                  className="h-7 rounded-lg bg-indigo-600 px-2.5 text-[11px] font-bold text-white hover:bg-indigo-700 gap-1 cursor-pointer shadow-xs"
                >
                  <Sparkles className="h-3 w-3" />
                  <span>
                    {isAiSource
                      ? isVi
                        ? "Phân tích lại AI"
                        : "Refresh AI"
                      : isVi
                        ? "Phân tích AI ngay"
                        : "Analyze with AI"}
                  </span>
                </Button>
              )}
              {summary?.quota && (
                <span className="rounded-lg bg-card/90 px-2 py-1 text-[10px] font-bold text-text-secondary ring-1 ring-border/80">
                  AI {summary.quota.remaining}/{summary.quota.limit}
                </span>
              )}
              {generatedLabel && (
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {generatedLabel}
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="p-5 space-y-5">
        {isLimitReached && (
          <div className="rounded-2xl border border-amber-200/90 bg-gradient-to-r from-amber-50/85 via-card to-indigo-50/40 p-4 dark:border-amber-800/60 dark:from-amber-950/35 dark:via-card dark:to-indigo-950/20 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5 min-w-0">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
                <Crown className="h-4 w-4" />
              </span>
              <div className="space-y-1 text-xs text-text-secondary">
                <p className="font-extrabold text-text-primary">
                  {isVi
                    ? `Đã hết ${summary?.quota?.limit ?? 3} lượt phân tích AI${isFreePlan ? " gói Miễn phí" : ""} hôm nay`
                    : `Daily AI limit reached (${summary?.quota?.limit ?? 3} analyses)`}
                </p>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="inline-flex items-center gap-1">
                    <CalendarClock className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
                    {isVi ? (
                      <>
                        1. Chờ đợt reset tiếp theo: <strong className="text-text-primary">{quotaResetLabel}</strong>
                      </>
                    ) : (
                      <>
                        1. Next reset: <strong className="text-text-primary">{quotaResetLabel}</strong>
                      </>
                    )}
                  </span>
                  {isFreePlan && (
                    <span>
                      {isVi ? (
                        <>
                          2. <strong className="text-text-primary">Đăng ký gói VIP</strong> để nâng lên 10 lượt/ngày
                        </>
                      ) : (
                        <>
                          2. <strong className="text-text-primary">Upgrade to VIP</strong> for 10/day
                        </>
                      )}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {isFreePlan && (
              <Button
                type="button"
                size="sm"
                onClick={() => setUpgradeOpen(true)}
                className="h-8 shrink-0 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 px-3 text-xs font-bold text-white hover:brightness-105 gap-1.5 cursor-pointer shadow-xs"
              >
                <Crown className="h-3.5 w-3.5" />
                <span>{isVi ? "Đăng ký gói VIP" : "Upgrade to VIP"}</span>
              </Button>
            )}
          </div>
        )}

        {/* Kế hoạch ôn tập đề xuất */}
        {planSteps.length > 0 && (
          <div className="space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-text-primary">
              <Target className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
              <span>
                {isVi ? "Kế hoạch ôn tập đề xuất" : "Recommended Action Plan"}
              </span>
            </div>
            <div className={`grid gap-2.5 ${planGridClass}`}>
              {planSteps.map((step) => (
                <button
                  key={`${step.step}-${step.title}`}
                  type="button"
                  onClick={() => onNavigate(resolveSafePath(step.action_url))}
                  className="group flex flex-col justify-between gap-2.5 rounded-xl border border-border/80 bg-surface-subtle/50 p-3.5 text-left transition-colors hover:border-indigo-400/60 hover:bg-indigo-500/[0.04] cursor-pointer active:scale-[0.98]"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex h-5 items-center rounded-md bg-indigo-500/12 px-1.5 text-[10px] font-extrabold text-indigo-700 dark:text-indigo-300">
                        {isVi ? `Bước ${step.step}` : `Step ${step.step}`}
                      </span>
                      {step.duration && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-text-tertiary tabular-nums">
                          <Clock className="h-2.5 w-2.5" />
                          {step.duration}
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-bold text-text-primary leading-snug">
                      {step.title}
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 dark:text-indigo-400">
                    <span>
                      {step.action_text || (isVi ? "Bắt đầu ngay" : "Start now")}
                    </span>
                    <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Danh sách điểm yếu hợp nhất (không trùng lặp) */}
        {topWeaknesses.length > 0 && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-xs font-extrabold text-text-primary">
                  {isVi
                    ? `Điểm kiến thức cần ưu tiên (${visibleWeaknesses.length})`
                    : `Priority Skill Weaknesses (${visibleWeaknesses.length})`}
                </span>
                {summary && summary.other_mistakes_count > 0 && (
                  <button
                    type="button"
                    onClick={() => onNavigate("/practice/mistakes")}
                    className="text-[11px] font-semibold text-primary hover:underline cursor-pointer"
                  >
                    {isVi
                      ? `+${summary.other_mistakes_count} trong sổ lỗi`
                      : `+${summary.other_mistakes_count} more`}
                  </button>
                )}
              </div>

              {/* Chỉ hiển thị bộ lọc kỹ năng khi có từ 2 kỹ năng trở lên */}
              {availableSkills.length >= 2 && (
                <div className="flex items-center gap-1 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setSelectedSkill("all")}
                    className={`rounded-lg px-2 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                      effectiveSkill === "all"
                        ? "bg-primary/12 text-primary"
                        : "text-text-tertiary hover:text-text-primary"
                    }`}
                  >
                    {isVi ? "Tất cả" : "All"}
                  </button>
                  {availableSkills.map((sk) => (
                    <button
                      key={sk}
                      type="button"
                      onClick={() => setSelectedSkill(sk)}
                      className={`rounded-lg px-2 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                        effectiveSkill === sk
                          ? "bg-primary/12 text-primary"
                          : "text-text-tertiary hover:text-text-primary"
                      }`}
                    >
                      {formatSkillName(sk, isVi)}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="space-y-2.5">
              {visibleWeaknesses.map((w, idx) => {
                const skillKey = resolveSkillKey(w);
                const itemKey =
                  w.topic_id ||
                  `${skillKey}-${w.target_id || w.dimension_id || idx}-${idx}`;

                const rawLabel = w.grammar_knowledge
                  ? isVi
                    ? w.grammar_knowledge.name_vi ||
                      w.display_topic ||
                      w.topic_name ||
                      w.dimension_name
                    : w.grammar_knowledge.name_en ||
                      w.display_topic ||
                      w.topic_name ||
                      w.dimension_name
                  : w.display_topic ||
                    w.topic_name ||
                    w.dimension_name ||
                    w.target_id ||
                    w.dimension_id;

                const displayName = formatDimensionName(rawLabel || "", isVi);
                const severity = resolveSeverityBadge(w, isVi);
                const recovery = resolveRecoveryBadge(w.recovery_status, isVi);
                const last5 = Array.isArray(w.last_5_attempts)
                  ? w.last_5_attempts.slice(-5)
                  : [];

                const rootCause = cleanInsightText(
                  w.ai_insights?.root_cause ||
                    (w.diagnosis_source === "RULES" ? null : w.root_cause)
                );
                const examTrap = cleanInsightText(
                  w.ai_insights?.exam_trap ||
                    (w.diagnosis_source === "RULES" ? null : w.exam_trap)
                );
                const contextHint = cleanInsightText(
                  w.ai_insights?.context_hint ||
                    (w.diagnosis_source === "RULES" ? null : w.context_hint)
                );
                const nextStep = cleanInsightText(
                  w.ai_insights?.suggested_fix ||
                    (w.diagnosis_source === "RULES"
                      ? null
                      : w.next_morning_step || w.suggested_fix)
                );
                const hasInsights = Boolean(
                  rootCause || examTrap || contextHint || nextStep
                );

                const rawAcc =
                  typeof w.accuracy_rate === "number"
                    ? w.accuracy_rate
                    : typeof w.accuracy === "number"
                      ? w.accuracy
                      : null;
                const roundedAcc =
                  rawAcc !== null ? Math.round(rawAcc) : null;
                const totalAttempts =
                  w.total_attempts ?? w.questions ?? w.total_mistakes ?? 0;
                const totalMistakes =
                  w.total_mistakes ??
                  (rawAcc !== null && totalAttempts > 0
                    ? Math.round((totalAttempts * Math.max(0, 100 - rawAcc)) / 100)
                    : 0);

                const actionUrl = resolveSafePath(
                  w.practice_action_url,
                  skillKey,
                  w
                );
                const isExpanded = hasInsights && expandedKey === itemKey;
                const isRubric = Boolean(
                  w.is_rubric || skillKey === "writing" || skillKey === "speaking"
                );
                const isDictation = Boolean(w.is_dictation);
                const scoreBadgeText =
                  roundedAcc === null
                    ? "--"
                    : isRubric
                      ? `${roundedAcc}/100`
                      : `${roundedAcc}%`;
                const countSubText =
                  totalAttempts > 0
                    ? isRubric
                      ? isVi
                        ? `${totalAttempts} bài đã chấm`
                        : `${totalAttempts} graded`
                      : isDictation
                        ? isVi
                          ? `Sai ${totalMistakes}/${totalAttempts} từ`
                          : `${totalMistakes}/${totalAttempts} words wrong`
                        : isVi
                          ? `Sai ${totalMistakes}/${totalAttempts}`
                          : `${totalMistakes}/${totalAttempts} wrong`
                    : null;

                const accColorClass =
                  roundedAcc === null
                    ? "text-text-secondary bg-surface-subtle"
                    : roundedAcc < 60
                      ? "text-rose-700 bg-rose-500/12 dark:text-rose-300"
                      : roundedAcc < 80
                        ? "text-amber-700 bg-amber-500/12 dark:text-amber-300"
                        : "text-emerald-700 bg-emerald-500/12 dark:text-emerald-300";

                return (
                  <div
                    key={itemKey}
                    className={`rounded-xl border transition-colors ${
                      isExpanded
                        ? "border-indigo-300/90 dark:border-indigo-500/45 bg-card shadow-xs"
                        : "border-border/80 bg-surface-subtle/35 hover:border-border"
                    }`}
                  >
                    {hasInsights ? (
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedKey(isExpanded ? null : itemKey)
                        }
                        aria-expanded={isExpanded}
                        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left cursor-pointer"
                      >
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-indigo-500/12 text-[10px] font-black text-indigo-700 dark:text-indigo-300 tabular-nums">
                              {idx + 1}
                            </span>
                            <span className="text-[13px] font-bold text-text-primary truncate">
                              {displayName}
                            </span>
                            <span
                              className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ring-1 ${getSkillPillClass(skillKey)}`}
                            >
                              {formatSkillName(skillKey, isVi)}
                            </span>
                            {w.cefr_level && (
                              <span className="rounded-md bg-primary/10 px-1.5 py-0.5 text-[10px] font-extrabold text-primary">
                                {w.cefr_level}
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            {severity && (
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ring-1 ${severity.className}`}
                              >
                                {severity.label}
                              </span>
                            )}
                            {recovery && (
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1 ${recovery.className}`}
                              >
                                {recovery.label}
                              </span>
                            )}
                            {last5.length > 0 && (
                              <span
                                className="inline-flex items-center gap-1 text-[10px] font-medium text-text-tertiary"
                                title={
                                  isVi
                                    ? `${last5.length} lượt gần nhất`
                                    : `Last ${last5.length} attempts`
                                }
                              >
                                {last5.map((ok, dotIdx) => (
                                  <span
                                    key={dotIdx}
                                    className={`h-2 w-2 rounded-full ${
                                      ok ? "bg-emerald-500" : "bg-rose-500"
                                    }`}
                                  />
                                ))}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0">
                          <div className="text-right tabular-nums">
                            <span
                              className={`inline-block rounded-lg px-2 py-0.5 text-xs font-black ${accColorClass}`}
                            >
                              {scoreBadgeText}
                            </span>
                            {countSubText && (
                              <div className="mt-0.5 text-[10px] font-medium text-text-tertiary">
                                {countSubText}
                              </div>
                            )}
                          </div>
                          <ChevronDown
                            className={`h-4 w-4 text-text-tertiary transition-transform duration-150 ${
                              isExpanded ? "rotate-180 text-indigo-600" : ""
                            }`}
                          />
                        </div>
                      </button>
                    ) : (
                      <div className="flex items-center justify-between gap-3 px-4 py-3">
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-indigo-500/12 text-[10px] font-black text-indigo-700 dark:text-indigo-300 tabular-nums">
                              {idx + 1}
                            </span>
                            <span className="text-[13px] font-bold text-text-primary truncate">
                              {displayName}
                            </span>
                            <span
                              className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ring-1 ${getSkillPillClass(skillKey)}`}
                            >
                              {formatSkillName(skillKey, isVi)}
                            </span>
                          </div>
                          {countSubText && (
                            <p className="text-[11px] text-text-tertiary tabular-nums pl-6.5">
                              {countSubText}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-2.5 shrink-0">
                          <span
                            className={`rounded-lg px-2 py-0.5 text-xs font-black tabular-nums ${accColorClass}`}
                          >
                            {scoreBadgeText}
                          </span>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => onNavigate(actionUrl)}
                            className="h-7 rounded-lg px-2.5 text-[11px] font-bold gap-1 cursor-pointer"
                          >
                            <span>{isVi ? "Ôn ngay" : "Practice"}</span>
                            <ArrowRight className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    )}

                    {isExpanded && (() => {
                      const insightCards = [
                        rootCause
                          ? {
                              key: "root",
                              title: isVi ? "Nguyên nhân gốc rễ" : "Root Cause",
                              text: rootCause,
                              Icon: AlertTriangle,
                              boxClass:
                                "border-rose-200/75 dark:border-rose-500/25 bg-rose-500/[0.04]",
                              titleClass: "text-rose-700 dark:text-rose-300",
                            }
                          : null,
                        examTrap
                          ? {
                              key: "trap",
                              title: isVi ? "Bẫy hay mắc" : "Common Exam Trap",
                              text: examTrap,
                              Icon: ShieldAlert,
                              boxClass:
                                "border-amber-200/75 dark:border-amber-500/25 bg-amber-500/[0.04]",
                              titleClass: "text-amber-700 dark:text-amber-300",
                            }
                          : null,
                        contextHint
                          ? {
                              key: "hint",
                              title: isVi ? "Mẹo nhận diện" : "Context Hint",
                              text: contextHint,
                              Icon: Compass,
                              boxClass:
                                "border-sky-200/75 dark:border-sky-500/25 bg-sky-500/[0.04]",
                              titleClass: "text-sky-700 dark:text-sky-300",
                            }
                          : null,
                        nextStep
                          ? {
                              key: "fix",
                              title: isVi ? "Cách khắc phục" : "Recommended Fix",
                              text: nextStep,
                              Icon: Lightbulb,
                              boxClass:
                                "border-emerald-200/75 dark:border-emerald-500/25 bg-emerald-500/[0.04]",
                              titleClass:
                                "text-emerald-700 dark:text-emerald-300",
                            }
                          : null,
                      ].filter(Boolean) as Array<{
                        key: string;
                        title: string;
                        text: string;
                        Icon: typeof AlertTriangle;
                        boxClass: string;
                        titleClass: string;
                      }>;

                      return (
                        <div className="border-t border-border/70 px-4 py-3.5 space-y-3 bg-surface-subtle/20">
                          <div
                            className={`grid grid-cols-1 gap-2.5 ${
                              insightCards.length > 1 ? "sm:grid-cols-2" : ""
                            }`}
                          >
                            {insightCards.map((card, cardIdx) => {
                              const CardIcon = card.Icon;
                              const spanFull =
                                insightCards.length === 3 && cardIdx === 2;
                              return (
                                <div
                                  key={card.key}
                                  className={`rounded-xl border p-3 space-y-1 ${card.boxClass} ${
                                    spanFull ? "sm:col-span-2" : ""
                                  }`}
                                >
                                  <div
                                    className={`flex items-center gap-1.5 text-[11px] font-bold ${card.titleClass}`}
                                  >
                                    <CardIcon className="h-3.5 w-3.5 shrink-0" />
                                    <span>{card.title}</span>
                                  </div>
                                  <p className="text-xs leading-relaxed text-text-secondary">
                                    {card.text}
                                  </p>
                                </div>
                              );
                            })}
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                            <span className="text-[11px] text-text-tertiary">
                              {w.recovery_status?.desc ||
                                w.evidence_label ||
                                (isVi
                                  ? "Phân tích từ các câu làm sai gần nhất"
                                  : "Based on your recent mistakes")}
                            </span>
                            <Button
                              type="button"
                              size="sm"
                              onClick={() => onNavigate(actionUrl)}
                              className="h-8 rounded-lg px-3.5 text-xs font-bold gap-1.5 cursor-pointer"
                            >
                              <span>
                                {isVi ? "Ôn tập ngay" : "Practice now"}
                              </span>
                              <ArrowRight className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <UpgradeModal open={upgradeOpen} onOpenChange={setUpgradeOpen} />
    </section>
  );
}
