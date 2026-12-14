// Thẻ hiển thị mục tiêu ôn tập lỗi sai Writing theo ngôn ngữ thiết kế hình học đồng bộ Sổ tay lỗi sai.
'use client'

import {
  AlertCircle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Flame,
  MessageSquare,
  Pause,
  PenTool,
  Play,
  Sparkles,
  Target,
} from 'lucide-react'
import { Button } from '@/components/button'
import type { WritingSrsItem } from '@/features/practice/types/writing-srs'

interface WritingMistakeCardProps {
  item: WritingSrsItem
  vi: boolean
  busy: boolean
  isDueNow: boolean
  label: string
  kindLabel: string
  stateLabel: string
  formattedDueDate: string
  onOpenDetail: (id: string) => void
  onPracticeTopic?: (item: WritingSrsItem) => void
  onTogglePause: (id: string, paused: boolean) => void
}

const KIND_STYLES: Record<string, string> = {
  GRAMMAR:
    'border-indigo-500/30 bg-indigo-500/10 text-indigo-800 dark:text-indigo-300',
  VOCABULARY:
    'border-purple-500/30 bg-purple-500/10 text-purple-800 dark:text-purple-300',
  COMMUNICATION:
    'border-sky-500/30 bg-sky-500/10 text-sky-800 dark:text-sky-300',
}

const STATE_STYLES: Record<
  string,
  { badge: string; strip: string; skew: string; accent: string }
> = {
  NEEDS_PRACTICE: {
    badge:
      'border-indigo-500/30 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300',
    strip: 'from-indigo-500 to-blue-600',
    skew: 'bg-indigo-500',
    accent: 'hover:border-indigo-500/50 hover:shadow-indigo-500/10',
  },
  IMPROVING: {
    badge: 'border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-300',
    strip: 'from-blue-500 to-indigo-600',
    skew: 'bg-blue-500',
    accent: 'hover:border-blue-500/50 hover:shadow-blue-500/10',
  },
  STABLE: {
    badge:
      'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',
    strip: 'from-emerald-500 to-teal-600',
    skew: 'bg-emerald-500',
    accent: 'hover:border-emerald-500/50 hover:shadow-emerald-500/10',
  },
  MONITORING: {
    badge:
      'border-indigo-500/30 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300',
    strip: 'from-indigo-500 to-violet-600',
    skew: 'bg-indigo-500',
    accent: 'hover:border-indigo-500/50 hover:shadow-indigo-500/10',
  },
  PAUSED: {
    badge: 'border-border bg-surface-secondary text-text-secondary',
    strip: 'from-slate-400 to-slate-500',
    skew: 'bg-slate-400',
    accent: 'hover:border-slate-400/50 hover:shadow-slate-500/10',
  },
}

export function WritingMistakeCard({
  item,
  vi,
  busy,
  isDueNow,
  label,
  kindLabel,
  stateLabel,
  formattedDueDate,
  onOpenDetail,
  onPracticeTopic,
  onTogglePause,
}: WritingMistakeCardProps) {
  const isPaused = item.status === 'PAUSED'
  const stateKey = isPaused ? 'PAUSED' : item.writing.state
  const tone = STATE_STYLES[stateKey] || STATE_STYLES.NEEDS_PRACTICE
  const kindClass =
    KIND_STYLES[item.writing.kind] ||
    'border-border bg-surface-secondary text-text-secondary'

  const KindIcon =
    item.writing.kind === 'VOCABULARY'
      ? Sparkles
      : item.writing.kind === 'COMMUNICATION'
        ? MessageSquare
        : PenTool

  const sourceType =
    item.writing.last_error_source_type ||
    item.writing.last_source_type ||
    'PRACTICE'
  const sourceBadge =
    sourceType === 'EXAM'
      ? {
          label: vi ? 'Bài thi TOEIC' : 'TOEIC Exam',
          className:
            'border-violet-500/30 bg-violet-500/10 text-violet-700 dark:text-violet-300',
        }
      : sourceType === 'COURSE'
        ? {
            label: vi ? 'Kiểm tra khóa học' : 'Course Test',
            className:
              'border-teal-500/30 bg-teal-500/10 text-teal-700 dark:text-teal-300',
          }
        : {
            label: vi ? 'Luyện viết' : 'Practice',
            className:
              'border-indigo-500/30 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300',
          }

  return (
    <article
      className={`group relative flex flex-col justify-between overflow-hidden rounded-[26px] border border-border/80 bg-surface dark:bg-card p-5 shadow-xs transition-all duration-300 hover:-translate-y-1 hover:shadow-xl ${tone.accent}`}
    >
      <div className="pointer-events-none absolute inset-0 opacity-[0.03] dark:opacity-[0.05] [background-image:repeating-linear-gradient(45deg,#000,#000_1px,transparent_1px,transparent_8px)] dark:[background-image:repeating-linear-gradient(45deg,#fff,#fff_1px,transparent_1px,transparent_8px)]" />

      <div
        className={`pointer-events-none absolute top-8 right-0 h-20 w-2 rounded-l-md bg-gradient-to-b shadow-xs ${tone.strip}`}
      />

      <div className="relative z-10 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-1.5 pr-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider ${kindClass}`}
            >
              <KindIcon size={10} />
              <span className="max-w-[140px] truncate">{kindLabel}</span>
            </span>

            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[9.5px] font-black uppercase tracking-wider ${tone.badge}`}
            >
              {stateKey === 'STABLE' ? (
                <CheckCircle2 size={10} />
              ) : (
                <Flame size={10} />
              )}
              <span>{isPaused ? (vi ? 'Tạm dừng' : 'Paused') : stateLabel}</span>
            </span>
          </div>

          {isDueNow && (
            <span className="inline-flex items-center rounded-full bg-rose-600 px-2 py-0.5 text-[9.5px] font-black uppercase tracking-wider text-white shadow-xs">
              {vi ? 'Đến hạn' : 'Due'}
            </span>
          )}
        </div>

        <div className="space-y-1">
          <h3 className="text-[15px] font-black tracking-tight text-slate-900 dark:text-white leading-snug line-clamp-2 min-h-[40px]">
            {label}
          </h3>
          <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 truncate">
            <span
              className={`inline-flex shrink-0 items-center rounded-full border px-2 py-0.5 text-[9.5px] font-extrabold normal-case tracking-normal ${sourceBadge.className}`}
            >
              {sourceBadge.label}
            </span>
            <span className="opacity-40">•</span>
            <span className="truncate">
              {item.writing.last_error_exercise_title ||
                item.writing.last_exercise_title ||
                (vi ? 'ÔN WRITING SRS' : 'WRITING SRS')}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 pt-0.5">
          <div className="h-[2.5px] w-20 rounded-l-full bg-slate-900 dark:bg-slate-700" />
          <div className={`h-[2.5px] w-6 -skew-x-25 rounded-xs ${tone.skew}`} />
          <div className="h-[1px] flex-1 bg-border/40" />
        </div>

        {item.writing.original ? (
          <blockquote className="rounded-xl border border-indigo-500/20 border-l-[3px] border-l-indigo-500 bg-indigo-500/[0.05] dark:bg-indigo-950/30 px-3 py-2.5 text-xs text-text-primary italic leading-relaxed line-clamp-2 min-h-[52px]">
            “{item.writing.original}”
          </blockquote>
        ) : (
          <div className="flex items-center gap-2 rounded-xl border border-dashed border-border/70 bg-surface-secondary/40 px-3 py-2.5 text-[11.5px] text-text-tertiary min-h-[52px]">
            <Target size={13} className="shrink-0 text-indigo-500/70" />
            <span className="line-clamp-2">
              {vi
                ? 'Áp dụng ổn định tiêu chí này trong bài viết mới để hoàn tất chu kỳ SRS.'
                : 'Apply this criterion accurately in a new writing task to complete the SRS cycle.'}
            </span>
          </div>
        )}

        <div className="flex items-center justify-between gap-3 pt-0.5">
          <div className="flex-1 space-y-2 min-w-0">
            <div className="flex items-center gap-2.5">
              <div className="flex h-6 w-6 items-center justify-center rounded-full border border-slate-700/60 dark:border-slate-300/60 text-slate-800 dark:text-slate-200 shrink-0">
                <AlertCircle size={11} strokeWidth={2} />
              </div>
              <div className="flex items-baseline gap-1 text-[11px] truncate">
                <span className="font-semibold text-text-secondary whitespace-nowrap">
                  {vi ? 'Lỗi ghi nhận:' : 'Errors:'}
                </span>
                <span className="font-black text-rose-600 dark:text-rose-400 tabular-nums">
                  {item.writing.error_count}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <div className="flex h-6 w-6 items-center justify-center rounded-full border border-slate-700/60 dark:border-slate-300/60 text-slate-800 dark:text-slate-200 shrink-0">
                <CheckCircle2 size={11} strokeWidth={2} />
              </div>
              <div className="flex items-baseline gap-1 text-[11px] truncate">
                <span className="font-semibold text-text-secondary whitespace-nowrap">
                  {vi ? 'Vận dụng độc lập:' : 'Independent:'}
                </span>
                <span className="font-black text-emerald-600 dark:text-emerald-400 tabular-nums">
                  {item.writing.independent_successes}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <div className="flex h-6 w-6 items-center justify-center rounded-full border border-slate-700/60 dark:border-slate-300/60 text-slate-800 dark:text-slate-200 shrink-0">
                <Calendar size={11} strokeWidth={2} />
              </div>
              <div className="flex items-baseline gap-1 text-[11px] truncate">
                <span className="font-semibold text-text-secondary whitespace-nowrap">
                  {vi ? 'Lịch ôn:' : 'Review:'}
                </span>
                <span
                  className={`font-extrabold truncate ${
                    isDueNow
                      ? 'text-rose-600 dark:text-rose-400 font-black'
                      : 'text-text-primary'
                  }`}
                >
                  {formattedDueDate}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-center justify-between shrink-0 pl-3 border-l border-border/40 gap-2">
            <div className="flex flex-col items-center justify-center text-center">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-500/12 text-indigo-600 dark:text-indigo-400 border border-indigo-500/25 shadow-2xs">
                <PenTool size={15} />
              </div>
              <span className="mt-1 text-[8px] font-black tracking-widest uppercase text-slate-900 dark:text-white">
                LINGOSPHERE
              </span>
              <span className="text-[7px] font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                WRITING SRS
              </span>
            </div>

          </div>
        </div>
      </div>

      <div className="relative z-10 pt-4 mt-auto space-y-2.5">
        <div className="flex items-center gap-1.5">
          <div className="h-[2px] w-16 rounded-l-full bg-slate-900 dark:bg-slate-700" />
          <div className={`h-[2px] w-5 -skew-x-25 rounded-xs ${tone.skew}`} />
          <div className="h-[1px] flex-1 bg-border/40" />
        </div>

        <div className="flex flex-col gap-2 w-full">
          {onPracticeTopic && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => onPracticeTopic(item)}
              className="w-full text-[11px] font-bold border-indigo-500/40 hover:border-indigo-500 hover:bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 h-8.5 rounded-xl truncate cursor-pointer transition-all"
            >
              <Target size={12} className="shrink-0" />
              <span className="truncate">{vi ? 'Luyện đề cùng ngữ cảnh' : 'Practice matching tasks'}</span>
            </Button>
          )}
          <div className="grid grid-cols-2 gap-2 w-full">
            <Button
              variant="outline"
              size="sm"
              disabled={busy}
              onClick={() => onTogglePause(item._id, !isPaused)}
              className="w-full text-[11px] font-bold border-border/80 hover:border-indigo-500/50 hover:bg-indigo-500/5 text-text-primary h-8.5 rounded-xl truncate cursor-pointer transition-all"
            >
              {isPaused ? (
                <Play size={12} className="text-emerald-600 dark:text-emerald-400 shrink-0" />
              ) : (
                <Pause size={12} className="text-text-secondary shrink-0" />
              )}
              <span className="truncate">
                {isPaused
                  ? vi
                    ? 'Tiếp tục'
                    : 'Resume'
                  : vi
                    ? 'Tạm dừng'
                    : 'Pause'}
              </span>
            </Button>

            <Button
              size="sm"
              onClick={() => onOpenDetail(item._id)}
              className="w-full text-[11px] font-black bg-gradient-to-r from-indigo-600 via-indigo-700 to-blue-700 hover:from-indigo-700 hover:to-blue-800 text-white h-8.5 rounded-xl shadow-md shadow-indigo-900/20 truncate cursor-pointer transition-all hover:scale-102 active:scale-98"
            >
              <span className="truncate">
                {vi ? 'Chi tiết & luyện' : 'Practice'}
              </span>
              <ArrowRight size={12} className="shrink-0" />
            </Button>
          </div>
        </div>
      </div>
    </article>
  )
}
