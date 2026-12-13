// Giao diện xem và ôn tập các lỗi sai Writing theo chu kỳ lặp lại ngắt quãng SRS có phân trang.
"use client";

import { useEffect, useRef, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Loader2,
  PauseCircle,
  PenTool,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  Target,
} from "lucide-react";
import { Button } from "@/components/button";
import { Pagination } from "@/components/pagination";
import { AppSelect } from "@/components/select";
import {
  Sheet as Dialog,
  SheetContent as DialogContent,
  SheetDescription as DialogDescription,
  SheetHeader as DialogHeader,
  SheetTitle as DialogTitle,
} from "@/components/sheet";
import { MistakeStatCards } from "@/features/practice/components/mistake.stat.cards";
import { WritingCorrections } from "@/features/practice/components/writing.corrections";
import { WritingMistakeCard } from "@/features/practice/components/writing.mistake.card";
import {
  useWritingSrsDetail,
  useWritingSrsQuery,
  writingSrsKey,
} from "@/features/practice/hooks/use.writing.srs";
import { writingSrsService } from "@/features/practice/services/writing-srs.service";
import type {
  WritingSrsFilter,
  WritingSrsItem,
} from "@/features/practice/types/writing-srs";
import { useMounted } from "@/hooks/use.mounted";
import { useNavigate, useSearchParams } from "@/lib/navigation";

const WRITING_PAGE_SIZE = 6;

export function WritingMistakesView() {
  const mounted = useMounted();
  const { i18n } = useTranslation();
  const vi = i18n.language.startsWith("vi");
  const navigate = useNavigate();
  const params = useSearchParams();
  const queryClient = useQueryClient();
  const listRef = useRef<HTMLDivElement | null>(null);
  const [detailId, setDetailId] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");
  const [renderedAtMs] = useState(() => Date.now());

  const rawStatusParam = params.get("w_status");
  const selectedStatuses =
    rawStatusParam === null
      ? ["DUE"]
      : rawStatusParam
          .split(",")
          .map((item) => item.trim())
          .filter((item) => ["DUE", "STABLE", "PAUSED"].includes(item));
  const selectedKinds = (params.get("w_kind") || "")
    .split(",")
    .map((item) => item.trim())
    .filter((item) =>
      ["GRAMMAR", "VOCABULARY", "COMMUNICATION"].includes(item),
    );
  const selectedContexts = (params.get("w_context") || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);

  const filters: WritingSrsFilter = {
    status: selectedStatuses.length > 0 ? selectedStatuses.join(",") : "ALL",
    kind: selectedKinds.join(","),
    context_id: selectedContexts.join(","),
    search: params.get("w_search") || "",
    page: Math.max(1, Number(params.get("w_page")) || 1),
    limit: WRITING_PAGE_SIZE,
  };

  const query = useWritingSrsQuery(filters);
  const detail = useWritingSrsDetail(detailId);

  const change = (patch: Record<string, string>) => {
    const next = new URLSearchParams(params.toString());
    next.set("section", "WRITING");
    for (const [key, value] of Object.entries({ w_page: "1", ...patch })) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    navigate(`/practice/mistakes?${next}`);
  };

  const errorText = (error: unknown) =>
    error instanceof Error
      ? error.message
      : vi
        ? "Không thực hiện được thao tác. Hãy thử lại."
        : "The action failed. Please retry.";

  const sync = useMutation({
    mutationFn: writingSrsService.sync,
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: writingSrsKey });
      setActionError(
        result.remaining > 0 && result.processed === 0
          ? vi
            ? "Chưa đồng bộ được lịch ôn. Điểm bài đã lưu; hãy thử lại sau."
            : "Review sync is unavailable. Your grades are saved; please retry later."
          : "",
      );
    },
    onError: (error) => setActionError(errorText(error)),
  });

  const autoSynced = useRef(false);
  const syncEvidence = sync.mutate;
  useEffect(() => {
    if (query.data?.pending_submissions && !autoSynced.current) {
      autoSynced.current = true;
      syncEvidence();
    }
  }, [query.data?.pending_submissions, syncEvidence]);

  const start = useMutation({
    mutationFn: ({
      id,
      mode,
      exercise,
    }: {
      id: string;
      mode: "REWRITE" | "TRANSFER";
      exercise?: string;
    }) => writingSrsService.start(id, mode, exercise),
    onSuccess: (result) =>
      navigate(
        `/writing/workspace/${result.exercise_id}?review_session=${result.review_session_id}`,
      ),
    onError: (error) => setActionError(errorText(error)),
  });

  const pause = useMutation({
    mutationFn: ({ id, paused }: { id: string; paused: boolean }) =>
      writingSrsService.pause(id, paused),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: writingSrsKey });
      setActionError("");
    },
    onError: (error) => setActionError(errorText(error)),
  });

  const kindName = (kind: string) =>
    ({
      GRAMMAR: vi ? "Ngữ pháp" : "Grammar",
      VOCABULARY: vi ? "Từ và cụm từ" : "Words and phrases",
      COMMUNICATION: vi
        ? "Giao tiếp theo ngữ cảnh"
        : "Communication in context",
    })[kind] || kind;

  const stateName = (state: string) =>
    ({
      MONITORING: vi ? "Mới ghi nhận" : "Monitoring",
      NEEDS_PRACTICE: vi ? "Cần luyện thêm" : "Needs practice",
      IMPROVING: vi ? "Đang cải thiện" : "Improving",
      STABLE: vi ? "Vận dụng ổn định" : "Stable application",
    })[state] || state;

  const sourceName = (sourceType?: string) =>
    sourceType === "EXAM"
      ? vi
        ? "Bài thi TOEIC"
        : "TOEIC Exam"
      : sourceType === "COURSE"
        ? vi
          ? "Kiểm tra khóa học"
          : "Course Test"
        : vi
          ? "Luyện viết"
          : "Writing Practice";

  const resolveSourceLink = (writing: WritingSrsItem["writing"]) => {
    const sourceType =
      writing.last_error_source_type || writing.last_source_type || "PRACTICE";
    const meta = writing.last_error_source_meta || writing.last_source_meta;
    if (sourceType === "EXAM" && meta?.attempt_id) {
      return {
        href: `/exam-history/${meta.attempt_id}`,
        label: vi ? "Xem kết quả bài thi" : "View exam result",
        sourceType,
      };
    }
    if (sourceType === "COURSE" && meta?.course_id) {
      return {
        href: `/course/${meta.course_id}`,
        label: vi ? "Xem bài kiểm tra khóa học" : "View course test",
        sourceType,
      };
    }
    const subId = writing.last_error_submission_id || writing.last_submission_id;
    return {
      href: subId && /^[a-f\d]{24}$/i.test(subId) ? `/writing/result/${subId}` : "",
      label: vi ? "Xem bài nộp nguồn" : "View source submission",
      sourceType,
    };
  };

  const formatDate = (value: string) =>
    new Date(value).toLocaleString(vi ? "vi-VN" : "en-US", {
      dateStyle: "medium",
      timeStyle: "short",
    });

  const label = (item: WritingSrsItem) =>
    vi ? item.writing.label : item.writing.label_en;

  const busy = start.isPending || pause.isPending;
  const totalPages = query.data
    ? Math.ceil(query.data.total / query.data.limit)
    : 0;

  const reason = (key: string) =>
    ({
      NEEDS_CLASSIFICATION: vi
        ? "Lỗi chưa được phân loại đủ cụ thể để xác nhận vận dụng độc lập"
        : "The error needs more precise classification before independent use can be credited",
      ERROR: vi ? "Lỗi còn xuất hiện" : "Error observed",
      INDEPENDENT_TRANSFER: vi
        ? "Tự vận dụng trong bài mới, sau khoảng cách ôn"
        : "Independent use in a new, spaced task",
      ASSISTED: vi ? "Có mở gợi ý trong lượt ôn" : "Used an in-session hint",
      REWRITE: vi ? "Sửa lại bài cũ" : "Revised the original task",
      NOT_OBSERVED: vi
        ? "Chưa có bằng chứng vận dụng"
        : "No observed opportunity",
      NEEDS_DELAY_OR_NEW_EXERCISE: vi
        ? "Đã dùng đúng; cần bài khác và khoảng cách ít nhất 24 giờ để xác nhận tiến bộ"
        : "Correct use; a different task and at least 24 hours are needed to confirm progress",
      OLDER_EVIDENCE: vi
        ? "Bằng chứng cũ, giữ nguyên lịch mới hơn"
        : "Older evidence; newer schedule retained",
    })[key] || key;

  const handlePageChange = (nextPage: number) => {
    change({ w_page: String(nextPage) });
    listRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const classifiedContexts = (query.data?.contexts || []).filter((ctx) => {
    const key = String(ctx._id || "")
      .trim()
      .toLowerCase();
    return (
      Boolean(key) &&
      key !== "general" &&
      key !== "unknown" &&
      key !== "unclassified"
    );
  });

  return (
    <section
      className="space-y-6"
      aria-label={vi ? "Ôn tập Writing" : "Writing review"}
    >
      <div className="relative overflow-hidden flex flex-col md:flex-row md:items-center md:justify-between gap-4 rounded-3xl border border-amber-500/20 bg-gradient-to-r from-slate-900 via-amber-950/95 to-slate-900 p-6 sm:p-7 text-white shadow-xl">
        <div className="space-y-2 max-w-3xl">
          <div className="flex items-center gap-2">
            <span className="p-2 rounded-xl bg-white/10 text-amber-200 border border-white/10">
              <PenTool size={19} />
            </span>
            <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
              Writing Spaced Repetition & Transfer Evidence (SRS)
            </span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-black tracking-tight">
            {vi
              ? "Ôn Writing theo lỗi và ngữ cảnh"
              : "Writing Review by Error & Context"}
          </h2>
          <p className="text-xs sm:text-sm text-amber-50/85 leading-relaxed">
            {vi
              ? "Theo dõi cách bạn dùng ngữ pháp, từ vựng và hoàn thành mục đích giao tiếp. Sửa bài cũ giúp hiểu lỗi; vận dụng đúng trong các bài mới cách ngày giúp xác nhận tiến bộ. Điểm TOEIC được giữ riêng."
              : "Track grammar, vocabulary and communication goals. Revision helps you understand errors; correct use in new tasks on later days provides evidence of progress. TOEIC scores stay separate."}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2.5 self-start md:self-center">
          <Button
            variant="outline"
            onClick={() => query.refetch()}
            disabled={query.isFetching}
            className="rounded-2xl border-white/20 bg-white/10 text-white hover:bg-white/20 hover:text-white gap-2 font-bold cursor-pointer backdrop-blur-xs"
          >
            <RefreshCw
              size={15}
              className={query.isFetching ? "animate-spin" : ""}
            />
            <span>{vi ? "Làm mới" : "Refresh"}</span>
          </Button>
        </div>
      </div>

      {query.data && (
        <MistakeStatCards
          items={[
            {
              id: "writing-due",
              label: vi ? "Đến hạn ôn" : "Due",
              value: query.data.summary.due,
              subtitle: vi
                ? "Mục tiêu cần vận dụng lại hôm nay"
                : "Targets ready for spaced review",
              badge:
                query.data.summary.due > 0
                  ? vi
                    ? "▲ Ưu tiên"
                    : "▲ Priority"
                  : vi
                    ? "✓ Xong"
                    : "✓ Done",
              badgeTone: query.data.summary.due > 0 ? "danger" : "positive",
              icon: Calendar,
              tone: "rose",
            },
            {
              id: "writing-total",
              label: vi ? "Mục đang theo dõi" : "Tracked targets",
              value: query.data.summary.total,
              subtitle: vi
                ? "Tổng mục tiêu từ các bài đã chấm"
                : "Total targets from graded writing",
              badge: `• ${query.data.summary.total}`,
              badgeTone: "neutral",
              icon: Target,
              tone: "indigo",
            },
            {
              id: "writing-stable",
              label: vi ? "Vận dụng ổn định" : "Stable application",
              value: query.data.summary.stable,
              subtitle: vi
                ? "Đã tự vận dụng đúng trong bài mới"
                : "Applied independently in new tasks",
              badge:
                query.data.summary.total > 0
                  ? `${Math.round(
                      (query.data.summary.stable / query.data.summary.total) *
                        100,
                    )}%`
                  : "0%",
              badgeTone: "positive",
              icon: CheckCircle2,
              tone: "emerald",
            },
            {
              id: "writing-paused",
              label: vi ? "Tạm dừng" : "Paused",
              value: query.data.summary.paused,
              subtitle: vi
                ? "Tạm ẩn khỏi danh sách nhắc lịch"
                : "Temporarily paused from reminders",
              icon: PauseCircle,
              tone: "amber",
            },
          ]}
        />
      )}

      {query.data?.pending_submissions || sync.isPending ? (
        <div
          role="status"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-amber-300/80 dark:border-amber-800/70 bg-amber-50/90 dark:bg-amber-950/35 px-4 py-3.5 text-sm text-amber-950 dark:text-amber-200"
        >
          <div className="flex items-start gap-2.5">
            <Sparkles
              size={17}
              className="mt-0.5 shrink-0 text-amber-600 dark:text-amber-400"
            />
            <p className="leading-relaxed">
              {sync.isPending
                ? vi
                  ? "Đang đồng bộ bằng chứng từ bài đã chấm…"
                  : "Syncing evidence from graded submissions…"
                : vi
                  ? `Còn ${query.data?.pending_submissions} bài chưa đồng bộ. Điểm bài đã được lưu; lịch ôn có thể chưa cập nhật đủ.`
                  : `${query.data?.pending_submissions} submissions are awaiting sync. Grades are saved; review schedules may be incomplete.`}
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="shrink-0 rounded-xl border-amber-400/60 bg-surface font-semibold cursor-pointer"
            onClick={() => sync.mutate()}
            disabled={sync.isPending}
          >
            {vi ? "Đồng bộ tiếp" : "Continue sync"}
          </Button>
        </div>
      ) : null}

      {actionError && (
        <div
          role="alert"
          className="flex items-center gap-2.5 rounded-2xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-sm text-rose-700 dark:text-rose-300"
        >
          <AlertCircle size={16} className="shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      <form
        className="rounded-2xl border border-border bg-surface p-4 shadow-xs"
        onSubmit={(event) => {
          event.preventDefault();
          change({
            w_search: String(
              new FormData(event.currentTarget).get("search") || "",
            ).trim(),
          });
        }}
      >
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12 lg:items-end">
          <div className="space-y-1.5 lg:col-span-2">
            <span className="block text-[11px] font-semibold uppercase tracking-wide text-text-tertiary">
              {vi ? "Trạng thái" : "Status"}
            </span>
            <AppSelect
              multiple
              allowClear
              ariaLabel={vi ? "Trạng thái" : "Status"}
              placeholder={vi ? "Trạng thái" : "Status"}
              className="w-full"
              triggerClassName="w-full h-10 rounded-xl"
              values={selectedStatuses}
              onValuesChange={(vals) =>
                change({ w_status: vals.length > 0 ? vals.join(",") : "ALL" })
              }
              options={[
                { value: "DUE", label: vi ? "Đến hạn" : "Due" },
                { value: "STABLE", label: vi ? "Ổn định" : "Stable" },
                { value: "PAUSED", label: vi ? "Tạm dừng" : "Paused" },
              ]}
            />
          </div>

          <div className="space-y-1.5 lg:col-span-2">
            <span className="block text-[11px] font-semibold uppercase tracking-wide text-text-tertiary">
              {vi ? "Nhóm mục tiêu" : "Target group"}
            </span>
            <AppSelect
              multiple
              allowClear
              ariaLabel={vi ? "Nhóm mục tiêu" : "Target group"}
              placeholder={vi ? "Nhóm mục tiêu" : "Target groups"}
              className="w-full"
              triggerClassName="w-full h-10 rounded-xl"
              values={selectedKinds}
              onValuesChange={(vals) => change({ w_kind: vals.join(",") })}
              options={["GRAMMAR", "VOCABULARY", "COMMUNICATION"].map(
                (kind) => ({
                  value: kind,
                  label: kindName(kind),
                }),
              )}
            />
          </div>

          <div className="space-y-1.5 lg:col-span-2">
            <span className="block text-[11px] font-semibold uppercase tracking-wide text-text-tertiary">
              {vi ? "Ngữ cảnh" : "Context"}
            </span>
            <AppSelect
              multiple
              allowClear
              ariaLabel={vi ? "Ngữ cảnh" : "Context"}
              placeholder={vi ? "Ngữ cảnh" : "Contexts"}
              className="w-full"
              triggerClassName="w-full h-10 rounded-xl"
              values={selectedContexts}
              onValuesChange={(vals) => change({ w_context: vals.join(",") })}
              options={(query.data?.contexts || [])
                .filter((ctx) => ctx._id !== "GENERAL")
                .map((ctx) => ({
                  value: ctx._id,
                  label:
                    (vi ? ctx.name : ctx.name_en) ||
                    ctx.name ||
                    (vi ? "Ngữ cảnh đã lưu" : "Saved context"),
                }))}
            />
          </div>

          <label className="space-y-1.5 sm:col-span-2 lg:col-span-4">
            <span className="block text-[11px] font-semibold uppercase tracking-wide text-text-tertiary">
              {vi ? "Tìm mục tiêu hoặc câu sai" : "Find a target or error"}
            </span>
            <div className="relative">
              <Search
                size={15}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-text-tertiary"
              />
              <input
                className="h-10 w-full rounded-xl border border-border bg-surface-secondary/70 pl-9 pr-3 text-sm text-text-primary placeholder:text-text-tertiary focus:border-amber-500 focus:bg-surface focus:outline-none focus:ring-2 focus:ring-amber-500/15 transition"
                key={filters.search}
                name="search"
                defaultValue={filters.search}
                placeholder={
                  vi
                    ? "Nhập từ khóa ngữ pháp hoặc trích đoạn câu..."
                    : "Search grammar rule or error quote..."
                }
                maxLength={120}
              />
            </div>
          </label>

          <div className="flex items-center gap-2 sm:col-span-2 lg:col-span-2">
            <Button
              type="submit"
              className="h-10 flex-1 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold gap-1.5 cursor-pointer shadow-xs"
            >
              <Search size={15} />
              <span>{vi ? "Tìm" : "Search"}</span>
            </Button>
            <Button
              type="reset"
              variant="outline"
              onClick={() =>
                change({
                  w_status: "DUE",
                  w_kind: "",
                  w_context: "",
                  w_search: "",
                })
              }
              title={vi ? "Đặt lại bộ lọc" : "Reset filters"}
              className="h-10 rounded-xl px-3 text-text-secondary hover:text-text-primary cursor-pointer"
            >
              <RotateCcw size={15} />
            </Button>
          </div>
        </div>
      </form>

      <div ref={listRef} className="space-y-4">
        {!mounted || query.isLoading ? (
          <div
            role="status"
            className="flex flex-col items-center justify-center rounded-3xl border border-border bg-surface py-16 space-y-3"
          >
            <Loader2 size={28} className="animate-spin text-amber-600" />
            <p className="text-xs font-medium text-text-secondary">
              {vi ? "Đang tải lịch ôn Writing…" : "Loading writing reviews…"}
            </p>
          </div>
        ) : query.isError ? (
          <div
            role="alert"
            className="flex flex-col items-center justify-center rounded-3xl border border-rose-300 dark:border-rose-800 bg-surface p-8 text-center space-y-3"
          >
            <AlertCircle size={28} className="text-rose-500" />
            <p className="text-sm font-medium text-text-primary">
              {errorText(query.error)}
            </p>
            <Button
              variant="outline"
              className="rounded-xl cursor-pointer"
              onClick={() => query.refetch()}
            >
              {vi ? "Thử lại" : "Retry"}
            </Button>
          </div>
        ) : !query.data?.items.length ? (
          <div className="flex flex-col items-center justify-center rounded-3xl border border-border bg-surface px-8 py-14 text-center space-y-3">
            <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <PenTool size={28} />
            </div>
            <h3 className="text-base font-bold text-text-primary">
              {query.data?.summary.total
                ? vi
                  ? "Không có mục phù hợp bộ lọc"
                  : "No targets match these filters"
                : vi
                  ? "Chưa có lỗi Writing cần theo dõi"
                  : "No writing targets yet"}
            </h3>
            <p className="max-w-md text-xs sm:text-sm text-text-secondary leading-relaxed">
              {vi
                ? "Mục tiêu được ghi nhận từ bài viết đã chấm. Không có lỗi được ghi nhận chưa đủ để kết luận đã thành thạo."
                : "Targets come from graded writing. No recorded errors alone does not establish mastery."}
            </p>
            <Button
              className="mt-2 rounded-2xl bg-amber-600 hover:bg-amber-700 text-white font-bold gap-2 cursor-pointer"
              onClick={() => navigate("/writing/exercises")}
            >
              <span>{vi ? "Luyện viết ngay" : "Practice writing"}</span>
              <ArrowRight size={16} />
            </Button>
          </div>
        ) : (
          <>
            <div
              className={`grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3 transition-opacity duration-200 ${
                query.isFetching ? "opacity-70" : "opacity-100"
              }`}
            >
              {query.data.items.map((item) => (
                <WritingMistakeCard
                  key={item._id}
                  item={item}
                  vi={vi}
                  busy={busy}
                  isDueNow={
                    item.status !== "PAUSED" &&
                    new Date(item.due_at).getTime() <= renderedAtMs
                  }
                  label={label(item)}
                  kindLabel={kindName(item.writing.kind)}
                  stateLabel={stateName(item.writing.state)}
                  formattedDueDate={formatDate(item.due_at)}
                  onOpenDetail={(id) => {
                    setActionError("");
                    setDetailId(id);
                  }}
                  onTogglePause={(id, paused) => pause.mutate({ id, paused })}
                />
              ))}
            </div>

            <Pagination
              currentPage={filters.page}
              totalPages={totalPages}
              itemsPerPage={query.data.limit}
              totalItems={query.data.total}
              itemLabel={vi ? "mục" : "targets"}
              onPageChange={handlePageChange}
            />
          </>
        )}
      </div>

      {classifiedContexts.length > 0 && (
        <details className="rounded-2xl border border-border bg-surface p-4 shadow-2xs">
          <summary className="cursor-pointer text-sm font-bold text-text-primary hover:text-amber-600 dark:hover:text-amber-400 transition">
            {vi ? "Bằng chứng theo ngữ cảnh" : "Evidence by context"}
          </summary>
          <p className="my-2 text-xs text-text-secondary">
            {vi
              ? "Đây là số lượt quan sát, không phải phần trăm thành thạo. Một bài có thể có nhiều mục tiêu."
              : "These are observation counts, not mastery percentages. One response may contain several targets."}
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="text-xs text-text-tertiary">
                  {[
                    vi ? "Ngữ cảnh" : "Context",
                    vi ? "Lỗi" : "Errors",
                    vi ? "Dùng đúng được quan sát" : "Observed correct use",
                    vi ? "Độc lập đủ điều kiện" : "Eligible independent use",
                  ].map((text) => (
                    <th key={text} className="p-2.5 font-semibold">
                      {text}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {classifiedContexts.map((ctx) => (
                  <tr
                    key={ctx._id}
                    className="border-t border-border/70 text-text-primary"
                  >
                    <td className="p-2.5 font-medium">
                      {(vi ? ctx.name : ctx.name_en) ||
                        ctx.name ||
                        (vi ? "Ngữ cảnh đã lưu" : "Saved context")}
                    </td>
                    <td className="p-2.5 tabular-nums">{ctx.errors}</td>
                    <td className="p-2.5 tabular-nums">{ctx.applications}</td>
                    <td className="p-2.5 tabular-nums">
                      {ctx.independent_successes}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      )}

      <Dialog
        open={!!detailId}
        onOpenChange={(open) => {
          if (!open && !start.isPending) setDetailId(null);
        }}
      >
        <DialogContent className="h-full w-full overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>
              {detail.data
                ? label(detail.data.item)
                : vi
                  ? "Chi tiết mục ôn"
                  : "Review target details"}
            </DialogTitle>
            <DialogDescription>
              {vi
                ? "Dẫn chứng thực tế và các cách luyện lại."
                : "Observed evidence and practice options."}
            </DialogDescription>
          </DialogHeader>
          {detail.isLoading ? (
            <div className="flex items-center justify-center py-10">
              <Loader2 className="animate-spin text-amber-600" />
            </div>
          ) : detail.isError ? (
            <div role="alert" className="space-y-3 py-4">
              <p className="text-sm text-rose-600 dark:text-rose-400">
                {errorText(detail.error)}
              </p>
              <Button variant="outline" onClick={() => detail.refetch()}>
                {vi ? "Thử lại" : "Retry"}
              </Button>
            </div>
          ) : (
            detail.data && (
              <div className="space-y-5">
                {actionError && (
                  <p
                    role="alert"
                    className="rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 p-3 text-sm text-rose-700 dark:text-rose-300"
                  >
                    {actionError}
                  </p>
                )}
                <section className="space-y-2.5 rounded-2xl border border-border bg-surface-secondary/50 p-4">
                  {detail.data.item.writing.original && (
                    <p className="whitespace-pre-wrap text-sm text-text-primary">
                      {detail.data.item.writing.original}
                    </p>
                  )}
                  {detail.data.item.writing.corrected && (
                    <p className="whitespace-pre-wrap text-sm font-semibold text-indigo-600 dark:text-indigo-400">
                      → {detail.data.item.writing.corrected}
                    </p>
                  )}
                  <p className="text-sm text-text-secondary leading-relaxed">
                    {detail.data.item.writing.explanation}
                  </p>
                  {(() => {
                    const src = resolveSourceLink(detail.data.item.writing);
                    return (
                      <>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-text-tertiary">
                          <span className="inline-flex items-center rounded-full border border-border bg-surface px-2 py-0.5 font-semibold text-text-primary">
                            {sourceName(src.sourceType)}
                          </span>
                          <span>
                            {detail.data.item.writing.last_error_exercise_title ||
                              detail.data.item.writing.last_exercise_title ||
                              (vi ? "Bài viết đã lưu" : "Saved writing")}
                          </span>
                        </div>
                        {src.href && (
                          <Button
                            variant="ghost"
                            size="sm"
                            className="rounded-xl cursor-pointer"
                            onClick={() => navigate(src.href)}
                          >
                            {src.label}
                          </Button>
                        )}
                      </>
                    );
                  })()}
                </section>
                {(detail.data.item.writing.last_error_source_type ||
                  detail.data.item.writing.last_source_type ||
                  "PRACTICE") === "PRACTICE" &&
                  detail.data.item.writing.original &&
                  detail.data.item.writing.corrected &&
                  ["GRAMMAR", "VOCABULARY"].includes(
                    detail.data.item.writing.kind,
                  ) && (
                    <WritingCorrections
                      compact
                      submissionId={
                        detail.data.item.writing.last_error_submission_id ||
                        detail.data.item.writing.last_submission_id
                      }
                      errors={[
                        {
                          type:
                            detail.data.item.writing.kind === "GRAMMAR"
                              ? "GRAMMAR"
                              : "VOCABULARY",
                          original: detail.data.item.writing.original,
                          correction: detail.data.item.writing.corrected,
                          explanation: detail.data.item.writing.explanation,
                        },
                      ]}
                    />
                  )}
                <section className="space-y-3">
                  <h3 className="font-bold text-text-primary">
                    {vi ? "Luyện lại có mục tiêu" : "Targeted practice"}
                  </h3>
                  <p className="text-sm text-text-secondary leading-relaxed">
                    {vi
                      ? "Sửa bài cũ không tăng mức ổn định. Để xác nhận tiến bộ cần vận dụng đúng ở ít nhất hai bài khác, cách nhau tối thiểu 24 giờ và không mở gợi ý trong lượt ôn. Bài cùng ngữ cảnh chỉ được ghi nhận nếu có cơ hội dùng đúng mục tiêu."
                      : "Revising the original does not establish stability. Progress requires correct use in at least two different tasks, at least 24 hours apart, without in-session hints. Related tasks count only when they provide a genuine opportunity to use the target."}
                  </p>
                  <Button
                    variant="outline"
                    className="rounded-xl cursor-pointer"
                    disabled={
                      busy ||
                      detail.data.item.status === "PAUSED" ||
                      !detail.data.can_rewrite
                    }
                    onClick={() =>
                      start.mutate({ id: detailId!, mode: "REWRITE" })
                    }
                  >
                    {vi ? "Sửa lại bài gốc" : "Revise original"}
                  </Button>
                  {!detail.data.can_rewrite && (
                    <p className="text-xs text-amber-700 dark:text-amber-400">
                      {(detail.data.item.writing.last_error_source_type ||
                        detail.data.item.writing.last_source_type) === "EXAM"
                        ? vi
                          ? "Lỗi này ghi nhận từ bài thi TOEIC nên không sửa trực tiếp đề thi gốc. Hãy chọn một bài viết mới bên dưới để luyện vận dụng độc lập (SRS)."
                          : "This error came from a TOEIC Exam, so the original test cannot be revised inline. Choose a new practice task below to confirm independent transfer."
                        : (detail.data.item.writing.last_error_source_type ||
                              detail.data.item.writing.last_source_type) ===
                            "COURSE"
                          ? vi
                            ? "Lỗi này ghi nhận từ bài kiểm tra khóa học nên không sửa trực tiếp bài gốc. Hãy chọn một bài viết mới bên dưới để luyện vận dụng độc lập (SRS)."
                            : "This error came from a course test, so the original prompt cannot be revised inline. Choose a new practice task below to confirm independent transfer."
                          : vi
                            ? "Bài gốc không còn khả dụng hoặc thiếu dữ kiện để chấm."
                            : "The original task is unavailable or lacks grading context."}
                    </p>
                  )}
                  {detail.data.candidates.length ? (
                    <div className="space-y-2">
                      {detail.data.candidates.map((candidate) => (
                        <div
                          key={candidate.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-surface p-3.5"
                        >
                          <div>
                            <p className="text-sm font-semibold text-text-primary">
                              {vi
                                ? candidate.title_vi || candidate.title
                                : candidate.title}
                            </p>
                            <p className="text-xs text-text-secondary">
                              {candidate.cefr_level} ·{" "}
                              {candidate.match === "CONTEXT"
                                ? vi
                                  ? "Cùng ngữ cảnh"
                                  : "Related context"
                                : vi
                                  ? "Có mục tiêu liên quan"
                                  : "Related target"}
                            </p>
                          </div>
                          <Button
                            size="sm"
                            className="rounded-xl cursor-pointer"
                            disabled={
                              busy || detail.data!.item.status === "PAUSED"
                            }
                            onClick={() =>
                              start.mutate({
                                id: detailId!,
                                mode: "TRANSFER",
                                exercise: candidate.id,
                              })
                            }
                          >
                            {vi ? "Viết bài mới" : "Write a new response"}
                          </Button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="rounded-xl border border-border p-3.5 text-sm text-text-secondary">
                      {vi
                        ? "Chưa có bài khác phù hợp trong ngân hàng hiện tại. Bạn vẫn có thể sửa bài gốc hoặc luyện Writing; hệ thống không giả định đã tiến bộ vì thiếu bài kiểm chứng."
                        : "No related alternative is available in the current bank. You can revise the original or practice writing; a lack of test opportunities is not counted as progress."}
                    </p>
                  )}
                </section>
                <section className="space-y-3">
                  <h3 className="font-bold text-text-primary">
                    {vi ? "Lịch sử bằng chứng gần đây" : "Recent evidence"}
                  </h3>
                  {detail.data.history.map((entry) => (
                    <div
                      key={entry.submission_id}
                      className="rounded-xl border border-border bg-surface p-3.5 text-sm space-y-2"
                    >
                      <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-text-tertiary">
                        <span>{formatDate(entry.created_at)}</span>
                        <span>·</span>
                        <span className="font-semibold text-text-secondary">
                          {sourceName(entry.source_type)}
                        </span>
                      </div>
                      {entry.observations.map((ob, index) => (
                        <div key={index} className="space-y-1">
                          <p className="font-semibold text-text-primary">
                            {reason(ob.reason)}
                          </p>
                          <p className="text-text-secondary">
                            {ob.explanation}
                          </p>
                          {ob.evidence.map((quote, i) => (
                            <blockquote
                              key={i}
                              className="border-l-2 border-indigo-500/40 pl-3 text-text-primary italic"
                            >
                              “{quote}”
                            </blockquote>
                          ))}
                        </div>
                      ))}
                    </div>
                  ))}
                </section>
              </div>
            )
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
