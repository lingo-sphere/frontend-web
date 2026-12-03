/**
 * @file reading.context.navigation.tsx
 * @description Topic / Context Selection Filter cho bài tập Reading (thiết kế theo Stitch)
 */

"use client";

import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Compass,
  Search,
  X,
  Loader2,
  ChevronDown,
  ChevronUp,
  Bus,
  Briefcase,
  Utensils,
  ShoppingBag,
  Plane,
  BedDouble,
  Landmark,
  Package,
  GraduationCap,
  HeartPulse,
  Home,
  Users,
  BookOpen,
} from "lucide-react";
import { Button } from "@/components/button";
import { api } from "@/services/api.client";
import type { PracticeContext } from "@/features/practice/types/context.types";

interface ReadingContextNavigationProps {
  isVietnamese?: boolean;
  readingType?: string;
  selectedContextId?: string | null;
  onSelectContext: (contextId: string | null) => void;
}

const COLLAPSED_LIMIT = 6;

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d");
}

function getContextIcon(ctx: PracticeContext) {
  const key = normalizeText(
    `${ctx.code || ""} ${ctx.icon || ""} ${ctx.name_en || ""} ${ctx.name_vi || ""}`
  );
  if (/transport|traffic|giao thong|di chuyen|bus|car/.test(key)) return Bus;
  if (/work|office|business|job|noi lam viec|cong so/.test(key)) return Briefcase;
  if (/dining|food|restaurant|nha hang|an uong|cafe/.test(key)) return Utensils;
  if (/shop|retail|store|mua sam|ban le/.test(key)) return ShoppingBag;
  if (/airport|flight|travel|san bay|hang khong/.test(key)) return Plane;
  if (/hotel|accommodation|lodging|khach san|luu tru/.test(key)) return BedDouble;
  if (/bank|finance|money|ngan hang|tai chinh/.test(key)) return Landmark;
  if (/post|mail|delivery|shipping|buu dien|chuyen phat/.test(key)) return Package;
  if (/edu|school|study|university|giao duc|hoc tap/.test(key)) return GraduationCap;
  if (/health|medical|hospital|y te|suc khoe/.test(key)) return HeartPulse;
  if (/house|home|housing|apartment|nha o/.test(key)) return Home;
  if (/family|relation|social|gia dinh|quan he/.test(key)) return Users;
  return BookOpen;
}

export function ReadingContextNavigation({
  isVietnamese = true,
  readingType,
  selectedContextId,
  onSelectContext,
}: ReadingContextNavigationProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [isExpanded, setIsExpanded] = useState(false);

  const {
    data: allContexts,
    isLoading,
    error,
    refetch,
  } = useQuery<PracticeContext[]>({
    queryKey: ["contexts", "reading", "v2", "level0", "popular_7d", readingType || "ALL"],
    queryFn: async () => {
      const typeParam = readingType ? `&reading_type=${encodeURIComponent(readingType)}` : "";
      const res = await api.get<PracticeContext[]>(
        `/practice/contexts?status=ACTIVE&level=0&sort=popular_7d&domain=READING${typeParam}`
      );
      return res || [];
    },
    staleTime: 60 * 1000,
  });

  const availableContexts = useMemo(() => {
    if (!allContexts) return [];
    return allContexts.filter((ctx) => ctx.is_selectable && ctx.level === 0);
  }, [allContexts]);

  const filteredContexts = useMemo(() => {
    const q = normalizeText(searchQuery.trim());
    if (!q) return availableContexts;
    return availableContexts.filter((ctx) => {
      const target = normalizeText(
        `${ctx.name_vi || ""} ${ctx.name_en || ""} ${ctx.code || ""}`
      );
      return target.includes(q);
    });
  }, [availableContexts, searchQuery]);

  const getContextName = (ctx: PracticeContext) =>
    isVietnamese ? ctx.name_vi || ctx.name_en : ctx.name_en;

  const canCollapse = !searchQuery.trim() && filteredContexts.length > COLLAPSED_LIMIT;
  const visibleContexts =
    canCollapse && !isExpanded
      ? filteredContexts.slice(0, COLLAPSED_LIMIT)
      : filteredContexts;

  return (
    <section
      aria-label={isVietnamese ? "Bộ lọc chủ đề ngữ cảnh luyện tập" : "Practice context filter"}
      className="w-full rounded-2xl border border-border bg-surface px-5 py-4 sm:px-6 sm:py-5 shadow-xs"
    >
      {/* Top Header Bar */}
      <div className="flex flex-col gap-3.5 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-3.5 min-w-0">
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary ring-1 ring-primary/20"
            aria-hidden="true"
          >
            <Compass className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-base font-bold leading-snug text-text-primary tracking-tight">
              {isVietnamese ? "Chọn chủ đề ngữ cảnh luyện tập" : "Choose a practice context"}
            </h3>
            <p className="mt-0.5 text-[13px] text-text-secondary">
              {isVietnamese
                ? "Lựa chọn môi trường thực tế để làm bài giải quyết nhiệm vụ hoặc ghép thông tin"
                : "Select a real-world scenario for task-based or matching exercises"}
            </p>
          </div>
        </div>

        {/* Wide Search Input */}
        <div className="relative w-full md:w-80 lg:w-96 shrink-0">
          <span
            className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-text-tertiary"
            aria-hidden="true"
          >
            <Search className="h-4 w-4" />
          </span>
          <input
            type="text"
            placeholder={isVietnamese ? "Tìm chủ đề..." : "Search topics..."}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            autoComplete="off"
            aria-label={isVietnamese ? "Tìm chủ đề ngữ cảnh" : "Search practice contexts"}
            className="h-9 w-full rounded-xl border border-border bg-surface-subtle pl-9 pr-8 text-[13px] text-text-primary placeholder:text-text-tertiary outline-none transition-colors focus:border-primary focus:bg-surface focus:ring-4 focus:ring-primary/10"
          />
          {searchQuery.length > 0 && (
            <button
              type="button"
              aria-label={isVietnamese ? "Xóa từ khóa tìm kiếm" : "Clear search"}
              onClick={() => setSearchQuery("")}
              className="absolute inset-y-0 right-2.5 flex items-center text-text-tertiary hover:text-text-primary cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Context Chips Area */}
      <div className="mt-4 border-t border-border/60 pt-4">
        {error ? (
          <div role="alert" className="flex items-center justify-between gap-3 text-sm text-text-secondary">
            <span>{isVietnamese ? "Không tải được chủ đề." : "Could not load contexts."}</span>
            <Button size="sm" variant="outline" onClick={() => void refetch()}>
              {isVietnamese ? "Thử lại" : "Retry"}
            </Button>
          </div>
        ) : isLoading ? (
          <div className="flex items-center justify-center py-4">
            <Loader2 className="h-4 w-4 animate-spin text-primary" />
            <span className="ml-2 text-xs text-text-tertiary">
              {isVietnamese ? "Đang tải chủ đề..." : "Loading contexts..."}
            </span>
          </div>
        ) : filteredContexts.length === 0 ? (
          <div className="flex flex-wrap items-center justify-between gap-2 py-1 text-[13px] text-text-secondary">
            <span>
              {isVietnamese
                ? "Không tìm thấy chủ đề phù hợp với từ khóa của bạn."
                : "No contexts match your search."}
            </span>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                onSelectContext(null);
              }}
              className="font-semibold text-primary hover:underline cursor-pointer"
            >
              {isVietnamese ? "Hiển thị tất cả" : "Show all"}
            </button>
          </div>
        ) : (
          <div
            className="flex flex-wrap items-center gap-2"
            role="group"
            aria-label={isVietnamese ? "Danh sách chủ đề ngữ cảnh" : "Context list"}
          >
            {visibleContexts.map((ctx) => {
              const isSelected =
                selectedContextId === ctx.code || selectedContextId === ctx._id;
              const ContextIcon = getContextIcon(ctx);
              const count = ctx.total_exercises || ctx.usage_count || 0;
              const recentLearners = ctx.recent_learners_7d || 0;

              return (
                <button
                  key={ctx._id || ctx.code}
                  type="button"
                  aria-pressed={isSelected}
                  title={
                    recentLearners > 0
                      ? isVietnamese
                        ? `${recentLearners} người học trong 7 ngày qua`
                        : `${recentLearners} learners in the last 7 days`
                      : undefined
                  }
                  onClick={() =>
                    onSelectContext(isSelected ? null : ctx._id || ctx.code || null)
                  }
                  className={`group inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-[13px] whitespace-nowrap transition-colors duration-150 cursor-pointer ${
                    isSelected
                      ? "border-primary bg-primary/10 font-semibold text-primary ring-1 ring-primary/25"
                      : "border-border bg-surface font-medium text-text-secondary hover:border-primary/40 hover:bg-primary/5 hover:text-text-primary"
                  }`}
                >
                  <ContextIcon
                    className={`h-4 w-4 shrink-0 ${
                      isSelected
                        ? "text-primary"
                        : "text-primary/80 group-hover:text-primary"
                    }`}
                  />
                  <span>{getContextName(ctx)}</span>
                  {count > 0 && (
                    <span
                      className={`inline-flex h-5 min-w-[22px] items-center justify-center rounded-full px-1.5 text-[11px] font-semibold tabular-nums ${
                        isSelected
                          ? "bg-primary text-white"
                          : "bg-surface-subtle text-text-tertiary group-hover:bg-primary/10 group-hover:text-primary"
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}

            {canCollapse && (
              <button
                type="button"
                onClick={() => setIsExpanded((prev) => !prev)}
                className="inline-flex h-9 items-center gap-1 rounded-full px-3 text-[13px] font-medium text-text-tertiary transition-colors hover:bg-primary/5 hover:text-primary cursor-pointer"
              >
                <span>
                  {isExpanded
                    ? (isVietnamese ? "Thu gọn" : "Show less")
                    : (isVietnamese
                        ? `Xem thêm (+${filteredContexts.length - COLLAPSED_LIMIT})`
                        : `Show more (+${filteredContexts.length - COLLAPSED_LIMIT})`)}
                </span>
                {isExpanded ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
