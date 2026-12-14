// Modal chi tiết và luyện tập mục tiêu ôn tập Writing SRS đồng bộ ngôn ngữ thiết kế LingoSphere.
"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Dialog as DialogPrimitive } from "radix-ui";
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileEdit,
  Flame,
  History,
  Info,
  Loader2,
  MessageSquare,
  Pause,
  PenTool,
  Play,
  Sparkles,
  Target,
  X,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/button";
import { useAuthStore } from "@/features/auth/store/auth.store";
import { SpeakingGrammarActions } from "@/features/practice/components/speaking.grammar.actions";
import { SpeakingVocabularySaving } from "@/features/practice/components/speaking.vocabulary.saving";
import { writingChangedSpan } from "@/features/practice/lib/writing-correction-context";
import { speakingGrammarService } from "@/features/practice/services/speaking-grammar.service";
import type { SpeakingWordTarget } from "@/features/practice/types/speaking-vocabulary";
import type {
  WritingSrsDetail,
  WritingSrsItem,
} from "@/features/practice/types/writing-srs";

interface SourceLinkInfo {
  href: string;
  label: string;
  sourceType: string;
}

export interface WritingSrsDetailModalProps {
  open: boolean;
  onClose: () => void;
  vi: boolean;
  previewItem: WritingSrsItem | null;
  detail: WritingSrsDetail | undefined;
  isLoading: boolean;
  isError: boolean;
  errorMessage: string;
  actionError: string;
  busy: boolean;
  startingKey: string | null;
  isPausedToggling: boolean;
  renderedAtMs: number;
  onRetryDetail: () => void;
  onNavigate: (href: string) => void;
  onStartPractice: (mode: "REWRITE" | "TRANSFER", exerciseId?: string) => void;
  onTogglePause: (id: string, paused: boolean) => void;
  getLabel: (item: WritingSrsItem) => string;
  getKindLabel: (kind: string) => string;
  getStateLabel: (state: string) => string;
  getSourceName: (sourceType?: string) => string;
  resolveSourceLink: (writing: WritingSrsItem["writing"]) => SourceLinkInfo;
  formatDate: (value: string) => string;
  getReasonLabel: (key: string) => string;
}

const HERO_KIND_STYLES: Record<string, string> = {
  GRAMMAR: "border-indigo-400/35 bg-indigo-500/20 text-indigo-100",
  VOCABULARY: "border-purple-400/35 bg-purple-500/20 text-purple-100",
  COMMUNICATION: "border-sky-400/35 bg-sky-500/20 text-sky-100",
};

const HERO_STATE_STYLES: Record<string, string> = {
  NEEDS_PRACTICE: "border-amber-400/40 bg-amber-500/20 text-amber-200",
  IMPROVING: "border-blue-400/40 bg-blue-500/20 text-blue-200",
  STABLE: "border-emerald-400/40 bg-emerald-500/20 text-emerald-200",
  MONITORING: "border-indigo-400/40 bg-indigo-500/20 text-indigo-200",
  PAUSED: "border-white/20 bg-white/10 text-slate-200",
};

const SOURCE_PILL_STYLES: Record<string, string> = {
  EXAM: "border-violet-500/30 bg-violet-500/10 text-violet-700 dark:text-violet-300",
  COURSE: "border-teal-500/30 bg-teal-500/10 text-teal-700 dark:text-teal-300",
  PRACTICE:
    "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300",
};

const REASON_TONE_STYLES: Record<
  string,
  { badge: string; dot: string }
> = {
  INDEPENDENT_TRANSFER: {
    badge:
      "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
    dot: "bg-emerald-500 ring-emerald-500/20",
  },
  ERROR: {
    badge:
      "border-rose-500/30 bg-rose-500/10 text-rose-700 dark:text-rose-300",
    dot: "bg-rose-500 ring-rose-500/20",
  },
  ASSISTED: {
    badge:
      "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300",
    dot: "bg-amber-500 ring-amber-500/20",
  },
  REWRITE: {
    badge:
      "border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-300",
    dot: "bg-blue-500 ring-blue-500/20",
  },
  NEEDS_DELAY_OR_NEW_EXERCISE: {
    badge:
      "border-indigo-500/30 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300",
    dot: "bg-indigo-500 ring-indigo-500/20",
  },
};

function VocabularyLinkAction({
  submissionId,
  original,
  corrected,
  vi,
}: {
  submissionId: string;
  original: string;
  corrected: string;
  vi: boolean;
}) {
  const userId = useAuthStore((state) => state.user?.user_id);
  const validSubmissionId = /^[a-f\d]{24}$/i.test(submissionId);
  const source = useQuery({
    queryKey: ["writing-grammar", userId, submissionId],
    queryFn: () => speakingGrammarService.source(submissionId, "WRITING"),
    enabled: Boolean(userId && validSubmissionId),
    staleTime: 30_000,
    retry: 1,
  });

  const targets = useMemo(
    () =>
      (source.data?.vocabulary_targets || []).map((row) => ({
        ...row,
        target: {
          source_kind: "WRITING",
          attempt_id: submissionId,
          turn_number: row.index,
          word: row.word,
        } as SpeakingWordTarget,
      })),
    [source.data?.vocabulary_targets, submissionId],
  );

  const matched = targets.find(
    (row) => row.original === original && row.corrected === corrected,
  );

  if (!validSubmissionId) return null;

  if (source.isPending) {
    return (
      <p className="text-xs text-text-secondary flex items-center gap-1.5">
        <Loader2 size={13} className="animate-spin text-amber-600" />
        <span>
          {vi ? "Đang đối chiếu từ vựng sổ tay…" : "Matching notebook vocabulary…"}
        </span>
      </p>
    );
  }

  if (!matched) return null;

  return (
    <SpeakingVocabularySaving targets={targets.map((row) => row.target)}>
      {({ renderSaveButton }) => (
        <div className="flex items-center gap-3">
          {renderSaveButton(matched.target)}
          <div className="min-w-0">
            <p className="text-xs font-bold text-text-primary">
              {vi
                ? `Lưu “${matched.word}” vào Sổ tay từ vựng`
                : `Save “${matched.word}” to vocabulary notebook`}
            </p>
            <p className="text-[11px] text-text-secondary">
              {vi
                ? "Ôn lại từ vựng theo lịch SRS kết hợp cùng mục tiêu Writing."
                : "Review this vocabulary item alongside your Writing SRS target."}
            </p>
          </div>
        </div>
      )}
    </SpeakingVocabularySaving>
  );
}

export function WritingSrsDetailModal({
  open,
  onClose,
  vi,
  previewItem,
  detail,
  isLoading,
  isError,
  errorMessage,
  actionError,
  busy,
  startingKey,
  isPausedToggling,
  renderedAtMs,
  onRetryDetail,
  onNavigate,
  onStartPractice,
  onTogglePause,
  getLabel,
  getKindLabel,
  getStateLabel,
  getSourceName,
  resolveSourceLink,
  formatDate,
  getReasonLabel,
}: WritingSrsDetailModalProps) {
  const item = detail?.item ?? previewItem;
  const isPaused = item?.status === "PAUSED";
  const isDueNow = Boolean(
    item &&
      item.status !== "PAUSED" &&
      new Date(item.due_at).getTime() <= renderedAtMs,
  );
  const stateKey = item ? (isPaused ? "PAUSED" : item.writing.state) : "NEEDS_PRACTICE";
  const KindIcon =
    item?.writing.kind === "VOCABULARY"
      ? Sparkles
      : item?.writing.kind === "COMMUNICATION"
        ? MessageSquare
        : PenTool;

  const sourceInfo = item ? resolveSourceLink(item.writing) : null;
  const sourceTitle =
    item?.writing.last_error_exercise_title ||
    item?.writing.last_exercise_title ||
    (vi ? "Bài viết đã lưu" : "Saved writing");

  const original = item?.writing.original?.trim() || "";
  const corrected = item?.writing.corrected?.trim() || "";
  const diffSpan =
    original && corrected ? writingChangedSpan(original, corrected) : null;

  const submissionId =
    item?.writing.last_error_submission_id ||
    item?.writing.last_submission_id ||
    "";
  const showLinkedSupport = Boolean(
    item &&
      (item.writing.last_error_source_type ||
        item.writing.last_source_type ||
        "PRACTICE") === "PRACTICE" &&
      original &&
      corrected &&
      ["GRAMMAR", "VOCABULARY"].includes(item.writing.kind),
  );

  const independentCount = item?.writing.independent_successes ?? 0;
  const transferProgressPct = Math.min(100, Math.round((independentCount / 2) * 100));

  const preventNativeDialogDismiss = (event: Event) => {
    const target = event.target as HTMLElement | null;
    if (target?.closest?.("dialog")) {
      event.preventDefault();
    }
  };

  return (
    <DialogPrimitive.Root
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !startingKey) onClose();
      }}
    >
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm duration-150 data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0" />
        <DialogPrimitive.Content
          onPointerDownOutside={preventNativeDialogDismiss}
          onInteractOutside={preventNativeDialogDismiss}
          className="fixed top-1/2 left-1/2 z-50 flex max-h-[90vh] w-[calc(100vw-1.5rem)] max-w-5xl -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-[28px] border border-border/80 bg-surface dark:bg-card shadow-2xl duration-200 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95 sm:w-[calc(100vw-3rem)]"
        >
          {/* Signature Writing SRS Dark Header */}
          <div className="relative shrink-0 overflow-hidden border-b border-amber-500/20 bg-gradient-to-r from-slate-900 via-amber-950/95 to-slate-900 px-5 py-4 text-white sm:px-7 sm:py-5">
            <div className="pointer-events-none absolute inset-0 opacity-[0.05] [background-image:repeating-linear-gradient(45deg,#fff,#fff_1px,transparent_1px,transparent_10px)]" />
            <div className="pointer-events-none absolute -top-12 right-10 h-32 w-56 rounded-full bg-amber-500/15 blur-2xl" />

            <div className="relative z-10 flex items-start justify-between gap-4">
              <div className="min-w-0 space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/30 bg-amber-500/15 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-amber-300">
                    <PenTool size={12} />
                    <span>WRITING SRS</span>
                    {item && (
                      <span className="font-mono text-amber-200/80">
                        #{item._id.slice(-4).toUpperCase()}
                      </span>
                    )}
                  </span>

                  {item && (
                    <>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider ${
                          HERO_KIND_STYLES[item.writing.kind] ||
                          "border-white/20 bg-white/10 text-white"
                        }`}
                      >
                        <KindIcon size={10} />
                        <span>{getKindLabel(item.writing.kind)}</span>
                      </span>

                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider ${
                          HERO_STATE_STYLES[stateKey] ||
                          HERO_STATE_STYLES.NEEDS_PRACTICE
                        }`}
                      >
                        {stateKey === "STABLE" ? (
                          <CheckCircle2 size={10} />
                        ) : (
                          <Flame size={10} />
                        )}
                        <span>
                          {isPaused
                            ? vi
                              ? "Tạm dừng"
                              : "Paused"
                            : getStateLabel(item.writing.state)}
                        </span>
                      </span>

                      {isDueNow && (
                        <span className="inline-flex items-center rounded-full bg-rose-600 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-white shadow-xs">
                          {vi ? "Đến hạn" : "Due"}
                        </span>
                      )}
                    </>
                  )}
                </div>

                <div className="space-y-1">
                  <DialogPrimitive.Title className="text-xl font-black tracking-tight text-white sm:text-2xl leading-snug">
                    {item
                      ? getLabel(item)
                      : vi
                        ? "Chi tiết mục ôn Writing"
                        : "Writing review target details"}
                  </DialogPrimitive.Title>
                  <DialogPrimitive.Description className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-amber-100/80 sm:text-sm">
                    <span>
                      {vi
                        ? "Dẫn chứng lỗi thực tế, tiến độ vận dụng độc lập và lựa chọn bài luyện mục tiêu."
                        : "Observed evidence, independent transfer progress, and targeted practice options."}
                    </span>
                  </DialogPrimitive.Description>
                </div>
              </div>

              <DialogPrimitive.Close asChild>
                <button
                  type="button"
                  disabled={Boolean(startingKey)}
                  aria-label={vi ? "Đóng" : "Close"}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white/85 transition hover:bg-white/20 hover:text-white disabled:opacity-50 cursor-pointer"
                >
                  <X size={18} />
                </button>
              </DialogPrimitive.Close>
            </div>
          </div>

          {/* Scrollable Body */}
          <div className="flex-1 overflow-y-auto bg-surface-subtle/40 dark:bg-background/30 px-5 py-5 sm:px-7 sm:py-6">
            {isLoading && !detail ? (
              <div className="flex flex-col items-center justify-center rounded-3xl border border-border/80 bg-surface py-16 space-y-3">
                <Loader2 size={30} className="animate-spin text-amber-600" />
                <p className="text-xs font-semibold text-text-secondary">
                  {vi
                    ? "Đang tải chi tiết dẫn chứng và bài luyện gợi ý…"
                    : "Loading evidence details and recommended tasks…"}
                </p>
              </div>
            ) : isError ? (
              <div
                role="alert"
                className="flex flex-col items-center justify-center rounded-3xl border border-rose-300 dark:border-rose-800 bg-surface p-8 text-center space-y-3"
              >
                <AlertCircle size={28} className="text-rose-500" />
                <p className="text-sm font-medium text-text-primary">
                  {errorMessage}
                </p>
                <Button
                  variant="outline"
                  className="rounded-xl cursor-pointer"
                  onClick={onRetryDetail}
                >
                  {vi ? "Thử lại" : "Retry"}
                </Button>
              </div>
            ) : detail && item ? (
              <div className="space-y-5">
                {actionError && (
                  <div
                    role="alert"
                    className="flex items-center gap-2.5 rounded-2xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-sm text-rose-700 dark:text-rose-300"
                  >
                    <AlertCircle size={16} className="shrink-0" />
                    <span>{actionError}</span>
                  </div>
                )}

                {/* Compact KPI Overview Strip matching MistakeStatCards language */}
                <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                  <div className="relative overflow-hidden rounded-2xl border border-border/80 bg-surface dark:bg-card p-3.5 shadow-2xs">
                    <div className="absolute inset-y-2.5 left-0 w-1 rounded-r-full bg-rose-500" />
                    <div className="pl-2 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold text-text-secondary">
                          {vi ? "Lỗi ghi nhận" : "Recorded errors"}
                        </span>
                        <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400">
                          <AlertCircle size={13} />
                        </span>
                      </div>
                      <p className="text-xl font-black text-rose-600 dark:text-rose-400 tabular-nums">
                        {item.writing.error_count}
                      </p>
                    </div>
                  </div>

                  <div className="relative overflow-hidden rounded-2xl border border-border/80 bg-surface dark:bg-card p-3.5 shadow-2xs">
                    <div className="absolute inset-y-2.5 left-0 w-1 rounded-r-full bg-emerald-500" />
                    <div className="pl-2 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold text-text-secondary">
                          {vi ? "Vận dụng độc lập" : "Independent use"}
                        </span>
                        <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                          <CheckCircle2 size={13} />
                        </span>
                      </div>
                      <div className="flex items-baseline gap-1.5">
                        <p className="text-xl font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
                          {independentCount}
                        </p>
                        <span className="text-xs font-bold text-text-tertiary">
                          / 2 {vi ? "bài đạt" : "tasks"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="relative overflow-hidden rounded-2xl border border-border/80 bg-surface dark:bg-card p-3.5 shadow-2xs">
                    <div
                      className={`absolute inset-y-2.5 left-0 w-1 rounded-r-full ${
                        isDueNow ? "bg-amber-500" : "bg-indigo-500"
                      }`}
                    />
                    <div className="pl-2 space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold text-text-secondary">
                          {vi ? "Lịch ôn tiếp theo" : "Next review"}
                        </span>
                        <span
                          className={`flex h-6 w-6 items-center justify-center rounded-lg ${
                            isDueNow
                              ? "bg-amber-500/10 text-amber-600 dark:text-amber-400"
                              : "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400"
                          }`}
                        >
                          <Calendar size={13} />
                        </span>
                      </div>
                      <p
                        className={`text-xs font-black leading-tight sm:text-[13px] ${
                          isDueNow
                            ? "text-rose-600 dark:text-rose-400"
                            : "text-text-primary"
                        }`}
                      >
                        {formatDate(item.due_at)}
                      </p>
                      <p className="text-[10.5px] font-medium text-text-tertiary">
                        {vi
                          ? `Chu kỳ ${item.interval_days} ngày`
                          : `${item.interval_days}-day interval`}
                      </p>
                    </div>
                  </div>

                  <div className="relative overflow-hidden rounded-2xl border border-border/80 bg-surface dark:bg-card p-3.5 shadow-2xs">
                    <div className="absolute inset-y-2.5 left-0 w-1 rounded-r-full bg-amber-500" />
                    <div className="pl-2 space-y-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold text-text-secondary">
                          {vi ? "Nguồn ghi nhận" : "Latest source"}
                        </span>
                        {sourceInfo && (
                          <span
                            className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[9.5px] font-extrabold ${
                              SOURCE_PILL_STYLES[sourceInfo.sourceType] ||
                              SOURCE_PILL_STYLES.PRACTICE
                            }`}
                          >
                            {getSourceName(sourceInfo.sourceType)}
                          </span>
                        )}
                      </div>
                      <p
                        title={sourceTitle}
                        className="truncate text-xs font-bold text-text-primary"
                      >
                        {sourceTitle}
                      </p>
                      {sourceInfo?.href && (
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onNavigate(sourceInfo.href);
                          }}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-600 hover:text-amber-700 dark:text-amber-400 dark:hover:text-amber-300 cursor-pointer transition"
                        >
                          <span>{sourceInfo.label}</span>
                          <ExternalLink size={11} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Main 2-Column Content Grid */}
                <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
                  {/* LEFT COLUMN: Evidence Analysis + Recent History */}
                  <div className="space-y-5 lg:col-span-7">
                    {/* Evidence & Correction Card */}
                    <section className="rounded-2xl border border-border/80 bg-surface dark:bg-card p-5 shadow-xs space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500/12 text-amber-600 dark:text-amber-400 border border-amber-500/25">
                            <Sparkles size={15} />
                          </div>
                          <div>
                            <h3 className="text-sm font-black tracking-tight text-text-primary">
                              {vi
                                ? "Dẫn chứng thực tế & Cách sửa chuẩn"
                                : "Observed Evidence & Correction"}
                            </h3>
                            <p className="text-[11px] text-text-secondary">
                              {vi
                                ? "Đối chiếu trực tiếp câu sai gần nhất với phương án diễn đạt chuẩn"
                                : "Side-by-side comparison of your latest error and suggested fix"}
                            </p>
                          </div>
                        </div>

                        {sourceInfo?.href && (
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-8 rounded-xl border-border/80 text-xs font-bold gap-1.5 hover:border-amber-500/50 hover:bg-amber-500/5 cursor-pointer"
                            onClick={() => {
                              onClose();
                              onNavigate(sourceInfo.href);
                            }}
                          >
                            <span>{sourceInfo.label}</span>
                            <ExternalLink size={12} />
                          </Button>
                        )}
                      </div>

                      {/* Signature Geometric Accent Divider */}
                      <div className="flex items-center gap-1.5">
                        <div className="h-[2.5px] w-16 rounded-l-full bg-slate-900 dark:bg-slate-600" />
                        <div className="h-[2.5px] w-5 -skew-x-25 rounded-xs bg-amber-500" />
                        <div className="h-[1px] flex-1 bg-border/50" />
                      </div>

                      {/* Original vs Corrected Diff Panel */}
                      {original || corrected ? (
                        <div className="overflow-hidden rounded-2xl border border-border/80">
                          {original && (
                            <div className="bg-rose-50/65 dark:bg-rose-950/25 px-4 py-3.5 space-y-1.5">
                              <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-rose-700 dark:text-rose-300">
                                <XCircle size={13} />
                                <span>
                                  {vi
                                    ? "Câu gốc ghi nhận lỗi"
                                    : "Original sentence"}
                                </span>
                              </div>
                              <p
                                className="whitespace-pre-wrap break-words text-sm leading-relaxed text-text-primary"
                                lang="en"
                              >
                                {diffSpan ? (
                                  <>
                                    {original.slice(0, diffSpan.start)}
                                    <del className="rounded bg-rose-500/15 px-1 py-0.5 font-semibold text-rose-700 decoration-rose-500/80 dark:text-rose-300">
                                      {original.slice(
                                        diffSpan.start,
                                        diffSpan.oldEnd,
                                      )}
                                    </del>
                                    {original.slice(diffSpan.oldEnd)}
                                  </>
                                ) : (
                                  original
                                )}
                              </p>
                            </div>
                          )}

                          {corrected && (
                            <div
                              className={`bg-emerald-50/70 dark:bg-emerald-950/25 px-4 py-3.5 space-y-1.5 ${
                                original ? "border-t border-border/70" : ""
                              }`}
                            >
                              <div className="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-emerald-700 dark:text-emerald-300">
                                <CheckCircle2 size={13} />
                                <span>
                                  {vi
                                    ? "Cách sửa chuẩn đề xuất"
                                    : "Suggested correction"}
                                </span>
                              </div>
                              <p
                                className="whitespace-pre-wrap break-words text-sm leading-relaxed text-text-primary"
                                lang="en"
                              >
                                {diffSpan ? (
                                  <>
                                    {corrected.slice(0, diffSpan.start)}
                                    <strong className="rounded bg-emerald-500/15 px-1 py-0.5 font-bold text-emerald-800 dark:text-emerald-300">
                                      {corrected.slice(
                                        diffSpan.start,
                                        diffSpan.newEnd,
                                      )}
                                    </strong>
                                    {corrected.slice(diffSpan.newEnd)}
                                  </>
                                ) : (
                                  <strong className="font-semibold text-emerald-800 dark:text-emerald-300">
                                    {corrected}
                                  </strong>
                                )}
                              </p>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="flex items-center gap-2.5 rounded-2xl border border-dashed border-border/80 bg-surface-subtle/50 px-4 py-3.5 text-xs text-text-secondary">
                          <Target
                            size={15}
                            className="shrink-0 text-amber-500"
                          />
                          <span>
                            {vi
                              ? "Mục tiêu này được theo dõi xuyên suốt các bài viết. Hãy áp dụng chính xác trong bài viết mới để hoàn tất chu kỳ SRS."
                              : "This criterion is tracked across your writing tasks. Apply it accurately in a new task to complete the SRS cycle."}
                          </span>
                        </div>
                      )}

                      {/* Explanation Callout */}
                      {item.writing.explanation && (
                        <div className="rounded-2xl border border-amber-500/20 border-l-[3px] border-l-amber-500 bg-amber-500/[0.06] dark:bg-amber-950/25 px-4 py-3.5 space-y-1.5">
                          <p className="text-[11px] font-black uppercase tracking-wider text-amber-800 dark:text-amber-300">
                            {vi ? "Vì sao cần sửa?" : "Why this needs correcting"}
                          </p>
                          <p className="whitespace-pre-line text-sm leading-relaxed text-text-primary">
                            {item.writing.explanation}
                          </p>
                        </div>
                      )}

                      {/* Linked Grammar Theory / Vocabulary Notebook Support (Zero Duplication) */}
                      {showLinkedSupport && (
                        <div className="rounded-2xl border border-border/80 bg-surface-subtle/60 px-4 py-3 space-y-1">
                          <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-text-tertiary">
                            <BookOpen size={12} className="text-indigo-500" />
                            <span>
                              {item.writing.kind === "GRAMMAR"
                                ? vi
                                  ? "Chủ điểm ngữ pháp & bài luyện bổ trợ"
                                  : "Related grammar theory & drill"
                                : vi
                                  ? "Lưu vào Sổ tay từ vựng"
                                  : "Save to vocabulary notebook"}
                            </span>
                          </div>
                          {item.writing.kind === "GRAMMAR" ? (
                            <SpeakingGrammarActions
                              kind="WRITING"
                              compact
                              attemptId={submissionId}
                              issue={{
                                turn_number: 0,
                                category: "GRAMMAR",
                                original,
                                corrected,
                              }}
                            />
                          ) : (
                            <div className="pt-1.5">
                              <VocabularyLinkAction
                                submissionId={submissionId}
                                original={original}
                                corrected={corrected}
                                vi={vi}
                              />
                            </div>
                          )}
                        </div>
                      )}
                    </section>

                    {/* Recent Evidence History Timeline */}
                    <section className="rounded-2xl border border-border/80 bg-surface dark:bg-card p-5 shadow-xs space-y-4">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-500/12 text-indigo-600 dark:text-indigo-400 border border-indigo-500/25">
                            <History size={15} />
                          </div>
                          <div>
                            <h3 className="text-sm font-black tracking-tight text-text-primary">
                              {vi
                                ? "Lịch sử bằng chứng gần đây"
                                : "Recent Evidence History"}
                            </h3>
                            <p className="text-[11px] text-text-secondary">
                              {vi
                                ? "Các lượt chấm đã ghi nhận lỗi hoặc xác nhận vận dụng mục tiêu này"
                                : "Graded submissions recording errors or verified usage of this target"}
                            </p>
                          </div>
                        </div>
                        <span className="inline-flex items-center rounded-full border border-border/80 bg-surface-subtle px-2.5 py-0.5 text-xs font-black text-text-secondary tabular-nums">
                          {detail.history.length}
                        </span>
                      </div>

                      {detail.history.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-border/80 bg-surface-subtle/40 px-4 py-6 text-center text-xs text-text-tertiary">
                          {vi
                            ? "Chưa có lịch sử bằng chứng nào được ghi nhận."
                            : "No recent evidence entries yet."}
                        </div>
                      ) : (
                        <div className="relative pl-5 space-y-4 before:absolute before:left-[7px] before:top-2 before:bottom-2 before:w-[2px] before:rounded-full before:bg-border/70">
                          {detail.history.map((entry) => {
                            const primaryReason =
                              entry.observations[0]?.reason || "NOT_OBSERVED";
                            const dotClass =
                              REASON_TONE_STYLES[primaryReason]?.dot ||
                              "bg-slate-400 ring-slate-400/20";

                            return (
                              <div
                                key={entry.submission_id}
                                className="relative rounded-2xl border border-border/80 bg-surface-subtle/55 p-4 space-y-3"
                              >
                                <span
                                  aria-hidden="true"
                                  className={`absolute -left-[22px] top-4 h-3 w-3 rounded-full ring-4 ${dotClass}`}
                                />

                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex items-center gap-1.5 text-xs font-semibold text-text-secondary">
                                    <Clock
                                      size={12}
                                      className="text-text-tertiary"
                                    />
                                    <span>{formatDate(entry.created_at)}</span>
                                  </div>
                                  <span
                                    className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-extrabold ${
                                      SOURCE_PILL_STYLES[
                                        entry.source_type || "PRACTICE"
                                      ] || SOURCE_PILL_STYLES.PRACTICE
                                    }`}
                                  >
                                    {getSourceName(entry.source_type)}
                                  </span>
                                </div>

                                <div className="space-y-3">
                                  {entry.observations.map((ob, index) => {
                                    const obTone =
                                      REASON_TONE_STYLES[ob.reason]?.badge ||
                                      "border-border bg-surface text-text-secondary";
                                    return (
                                      <div
                                        key={index}
                                        className={`space-y-2 ${
                                          index > 0
                                            ? "border-t border-border/60 pt-3"
                                            : ""
                                        }`}
                                      >
                                        <span
                                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${obTone}`}
                                        >
                                          {getReasonLabel(ob.reason)}
                                        </span>
                                        {ob.explanation && (
                                          <p className="text-xs leading-relaxed text-text-secondary sm:text-[13px]">
                                            {ob.explanation}
                                          </p>
                                        )}
                                        {ob.evidence.length > 0 && (
                                          <div className="space-y-1.5">
                                            {ob.evidence.map((quote, i) => (
                                              <blockquote
                                                key={i}
                                                lang="en"
                                                className="rounded-r-xl border border-border/60 border-l-[3px] border-l-amber-500 bg-surface dark:bg-card px-3 py-2 text-xs italic leading-relaxed text-text-primary"
                                              >
                                                “{quote}”
                                              </blockquote>
                                            ))}
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </section>
                  </div>

                  {/* RIGHT COLUMN: Targeted Practice Panel (Sticky on Desktop) */}
                  <aside className="space-y-4 lg:col-span-5 lg:sticky lg:top-0">
                    {isPaused && (
                      <div className="flex items-start justify-between gap-3 rounded-2xl border border-amber-400/50 bg-amber-50 dark:bg-amber-950/35 p-4 text-xs text-amber-950 dark:text-amber-200">
                        <div className="flex items-start gap-2">
                          <Pause
                            size={15}
                            className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-400"
                          />
                          <p className="leading-relaxed">
                            {vi
                              ? "Mục tiêu này đang tạm dừng. Tiếp tục theo dõi để mở khóa các lượt luyện SRS."
                              : "This target is paused. Resume tracking to unlock SRS practice sessions."}
                          </p>
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={busy}
                          onClick={() => onTogglePause(item._id, false)}
                          className="shrink-0 h-8 rounded-xl border-amber-500/40 bg-surface font-bold text-xs cursor-pointer"
                        >
                          <Play size={12} className="text-emerald-600" />
                          <span>{vi ? "Tiếp tục" : "Resume"}</span>
                        </Button>
                      </div>
                    )}

                    {/* Primary SRS Transfer Practice Card */}
                    <section className="relative overflow-hidden rounded-2xl border border-amber-500/30 bg-surface dark:bg-card p-5 shadow-sm space-y-4">
                      <div className="pointer-events-none absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600" />

                      <div className="flex items-start justify-between gap-2 pt-1">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-white shadow-sm shadow-amber-900/20">
                            <Target size={17} />
                          </div>
                          <div>
                            <h3 className="text-sm font-black tracking-tight text-text-primary">
                              {vi
                                ? "Luyện lại có mục tiêu"
                                : "Targeted Practice"}
                            </h3>
                            <p className="text-[11px] font-medium text-amber-700 dark:text-amber-400">
                              {vi
                                ? "Vận dụng độc lập để nâng mức ổn định SRS"
                                : "Independent transfer builds SRS stability"}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Transfer Progress Bar + Rules Summary */}
                      <div className="rounded-xl border border-amber-500/20 bg-amber-500/[0.06] dark:bg-amber-950/25 p-3.5 space-y-2.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-bold text-text-primary">
                            {vi
                              ? "Tiến độ xác nhận Ổn định"
                              : "Stability confirmation progress"}
                          </span>
                          <span className="font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
                            {Math.min(independentCount, 2)}/2{" "}
                            {vi ? "bài mới" : "new tasks"}
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-border/60">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-amber-500 to-emerald-500 transition-all duration-300"
                            style={{ width: `${transferProgressPct}%` }}
                          />
                        </div>
                        <p className="text-[11.5px] leading-relaxed text-text-secondary">
                          {vi
                            ? "Cần vận dụng đúng ở ít nhất 2 bài khác nhau, cách nhau tối thiểu 24 giờ và không mở gợi ý trong lượt ôn. Bài cùng ngữ cảnh chỉ được ghi nhận khi có cơ hội dùng mục tiêu."
                            : "Progress requires correct use in at least 2 different tasks, at least 24 hours apart, without in-session hints. Related tasks count when they provide a genuine opportunity."}
                        </p>
                      </div>

                      {/* Candidate Tasks List */}
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-black uppercase tracking-wider text-text-tertiary">
                            {vi
                              ? "Bài viết mới gợi ý (Tính SRS)"
                              : "Recommended new tasks (Counts for SRS)"}
                          </span>
                          <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400 tabular-nums">
                            {detail.candidates.length}{" "}
                            {vi ? "bài phù hợp" : "available"}
                          </span>
                        </div>

                        {detail.candidates.length > 0 ? (
                          <div className="space-y-2.5">
                            {detail.candidates.map((candidate) => {
                              const isStartingThis =
                                startingKey === candidate.id;
                              return (
                                <div
                                  key={candidate.id}
                                  className="group rounded-2xl border border-border/80 bg-surface-subtle/55 p-3.5 transition-all hover:border-amber-500/50 hover:bg-amber-500/[0.04] space-y-3"
                                >
                                  <div className="space-y-1.5">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <span className="inline-flex items-center rounded-md border border-slate-500/25 bg-surface px-2 py-0.5 text-[10px] font-black text-text-primary">
                                        {candidate.cefr_level}
                                      </span>
                                      <span
                                        className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                                          candidate.match === "CONTEXT"
                                            ? "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300"
                                            : "border-indigo-500/30 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300"
                                        }`}
                                      >
                                        {candidate.match === "CONTEXT"
                                          ? vi
                                            ? "Cùng ngữ cảnh"
                                            : "Related context"
                                          : vi
                                            ? "Có mục tiêu liên quan"
                                            : "Related target"}
                                      </span>
                                    </div>
                                    <p className="text-sm font-bold text-text-primary leading-snug">
                                      {vi
                                        ? candidate.title_vi || candidate.title
                                        : candidate.title}
                                    </p>
                                  </div>

                                  <Button
                                    size="sm"
                                    className="w-full h-9 rounded-xl bg-gradient-to-r from-amber-500 via-amber-600 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white font-black text-xs shadow-sm shadow-amber-900/15 gap-1.5 cursor-pointer transition-all"
                                    disabled={busy || isPaused}
                                    onClick={() =>
                                      onStartPractice("TRANSFER", candidate.id)
                                    }
                                  >
                                    {isStartingThis ? (
                                      <Loader2
                                        size={14}
                                        className="animate-spin"
                                      />
                                    ) : (
                                      <PenTool size={13} />
                                    )}
                                    <span>
                                      {isStartingThis
                                        ? vi
                                          ? "Đang mở bài viết…"
                                          : "Opening task…"
                                        : vi
                                          ? "Viết bài mới"
                                          : "Write a new response"}
                                    </span>
                                    {!isStartingThis && (
                                      <ArrowRight size={13} />
                                    )}
                                  </Button>
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="rounded-2xl border border-dashed border-border/80 bg-surface-subtle/40 p-4 text-xs leading-relaxed text-text-secondary">
                            {vi
                              ? "Chưa có bài khác phù hợp trong ngân hàng hiện tại. Bạn vẫn có thể sửa bài gốc hoặc luyện Writing; hệ thống không giả định đã tiến bộ vì thiếu bài kiểm chứng."
                              : "No related alternative is available in the current bank. You can revise the original or practice writing; a lack of test opportunities is not counted as progress."}
                          </div>
                        )}
                      </div>
                    </section>

                    {/* Secondary Option: Revise Original */}
                    <section className="rounded-2xl border border-border/80 bg-surface dark:bg-card p-4 shadow-xs space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-surface-subtle text-text-secondary border border-border/70">
                            <FileEdit size={14} />
                          </span>
                          <div>
                            <h4 className="text-xs font-black text-text-primary">
                              {vi ? "Sửa lại bài gốc" : "Revise original task"}
                            </h4>
                            <p className="text-[11px] text-text-secondary">
                              {vi
                                ? "Giúp hiểu rõ lỗi sai · Không tăng mức ổn định SRS"
                                : "Helps understand the error · Does not increment SRS stability"}
                            </p>
                          </div>
                        </div>
                      </div>

                      <Button
                        variant="outline"
                        className="w-full h-9 rounded-xl border-border/80 font-bold text-xs gap-1.5 hover:border-amber-500/50 hover:bg-amber-500/5 cursor-pointer"
                        disabled={busy || isPaused || !detail.can_rewrite}
                        onClick={() => onStartPractice("REWRITE")}
                      >
                        {startingKey === "REWRITE" ? (
                          <Loader2 size={14} className="animate-spin" />
                        ) : (
                          <FileEdit size={13} />
                        )}
                        <span>
                          {startingKey === "REWRITE"
                            ? vi
                              ? "Đang mở bài gốc…"
                              : "Opening original…"
                            : vi
                              ? "Sửa lại bài gốc"
                              : "Revise original"}
                        </span>
                      </Button>

                      {!detail.can_rewrite && (
                        <div className="flex items-start gap-2 rounded-xl border border-amber-500/25 bg-amber-50/70 dark:bg-amber-950/30 p-3 text-[11.5px] leading-relaxed text-amber-800 dark:text-amber-300">
                          <Info size={14} className="mt-0.5 shrink-0" />
                          <span>
                            {(item.writing.last_error_source_type ||
                              item.writing.last_source_type) === "EXAM"
                              ? vi
                                ? "Lỗi này ghi nhận từ bài thi TOEIC nên không sửa trực tiếp đề thi gốc. Hãy chọn một bài viết mới ở trên để luyện vận dụng độc lập (SRS)."
                                : "This error came from a TOEIC Exam, so the original test cannot be revised inline. Choose a new practice task above to confirm independent transfer."
                              : (item.writing.last_error_source_type ||
                                    item.writing.last_source_type) === "COURSE"
                                ? vi
                                  ? "Lỗi này ghi nhận từ bài kiểm tra khóa học nên không sửa trực tiếp bài gốc. Hãy chọn một bài viết mới ở trên để luyện vận dụng độc lập (SRS)."
                                  : "This error came from a course test, so the original prompt cannot be revised inline. Choose a new practice task above to confirm independent transfer."
                                : vi
                                  ? "Bài gốc không còn khả dụng hoặc thiếu dữ kiện để chấm."
                                  : "The original task is unavailable or lacks grading context."}
                          </span>
                        </div>
                      )}
                    </section>
                  </aside>
                </div>
              </div>
            ) : null}
          </div>

          {/* Clean Footer Bar */}
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-border/80 bg-surface dark:bg-card px-5 py-3.5 sm:px-7">
            <div className="flex items-center gap-2">
              {item && (
                <Button
                  variant="outline"
                  size="sm"
                  disabled={busy}
                  onClick={() => onTogglePause(item._id, !isPaused)}
                  className="h-9 rounded-xl border-border/80 text-xs font-bold gap-1.5 hover:border-amber-500/50 hover:bg-amber-500/5 cursor-pointer"
                >
                  {isPausedToggling ? (
                    <Loader2 size={13} className="animate-spin" />
                  ) : isPaused ? (
                    <Play
                      size={13}
                      className="text-emerald-600 dark:text-emerald-400"
                    />
                  ) : (
                    <Pause size={13} className="text-text-secondary" />
                  )}
                  <span>
                    {isPaused
                      ? vi
                        ? "Tiếp tục nhắc lịch"
                        : "Resume reminders"
                      : vi
                        ? "Tạm dừng nhắc lịch"
                        : "Pause reminders"}
                  </span>
                </Button>
              )}
            </div>

            <Button
              variant="outline"
              size="sm"
              disabled={Boolean(startingKey)}
              onClick={onClose}
              className="h-9 rounded-xl px-5 text-xs font-bold cursor-pointer"
            >
              {vi ? "Đóng" : "Close"}
            </Button>
          </div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
