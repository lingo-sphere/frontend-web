// Bảng điều hướng câu hỏi, tiến độ làm bài và mẹo nghe nhanh tối ưu gọn vừa khít một màn hình.
'use client'

import { CheckCircle2, Compass, Lightbulb, Headphones, Lock } from 'lucide-react'
import { Button } from '@/components/button'
import type {
  ListeningGroup,
  ListeningKind,
} from '@/features/practice/types/listening-lifecycle'

interface ListeningSessionSidebarProps {
  kind: ListeningKind
  vi: boolean
  groups: ListeningGroup[]
  currentIndex: number
  maxUnlockedIndex?: number
  answers: Record<string, string>
  busy: boolean
  saveStatus: string
  onSelectGroup: (index: number) => void
  onRetrySave: () => void
  onReloadSaved: () => void
}

const SIDEBAR_TIPS: Record<ListeningKind, { vi: string; en: string }> = {
  part1: {
    vi: 'Loại nhanh các đáp án chứa từ đồng âm hoặc miêu tả hành động không có trong ảnh.',
    en: 'Eliminate options with similar-sounding words or actions absent from the photo.',
  },
  part2: {
    vi: 'Chú ý từ để hỏi ở đầu câu (Who, Where, When, Why, How) và các câu trả lời gián tiếp.',
    en: 'Focus on the opening Wh-word or auxiliary verb and watch for indirect responses.',
  },
  part3: {
    vi: 'Đọc trước 3 câu hỏi để nắm bối cảnh và từ khóa trước khi nhấn phát hội thoại.',
    en: 'Skim all 3 questions to spot keywords before playing the conversation.',
  },
  part4: {
    vi: 'Bám sát mạch bài nói: mở đầu là mục đích, phần giữa là chi tiết, cuối là hành động.',
    en: 'Follow the talk structure: purpose at the start, details mid-way, action at the end.',
  },
  dictation: {
    vi: 'Hạ tốc độ 0.75× ở những đoạn nói nối âm hoặc có đuôi -s / -ed để điền chính xác.',
    en: 'Slow down to 0.75× for connected speech and -s / -ed endings.',
  },
}

function getGroupStats(group: ListeningGroup, answers: Record<string, string>) {
  const keys =
    group.blanks.length > 0
      ? group.blanks.map((b) => b.key)
      : group.questions.map((q) => q.key)
  const total = keys.length
  const answered = keys.filter((k) => Boolean(answers[k]?.trim())).length
  return {
    total,
    answered,
    isDone: Boolean(group.completed) || (total > 0 && answered === total),
  }
}

export function ListeningSessionSidebar({
  kind,
  vi,
  groups,
  currentIndex,
  maxUnlockedIndex,
  answers,
  busy,
  saveStatus,
  onSelectGroup,
  onRetrySave,
  onReloadSaved,
}: ListeningSessionSidebarProps) {
  const groupMeta = groups.map((group) => getGroupStats(group, answers))
  const totalItems = groupMeta.reduce((sum, stats) => sum + stats.total, 0)
  const answeredItems = groupMeta.reduce((sum, stats) => sum + stats.answered, 0)

  const progressPercent =
    totalItems > 0 ? Math.round((answeredItems / totalItems) * 100) : 0

  const hasLockedSegments =
    maxUnlockedIndex !== undefined && maxUnlockedIndex < groups.length - 1

  const unitLabel =
    kind === 'dictation'
      ? vi
        ? 'ô trống'
        : 'blanks'
      : vi
        ? 'câu hỏi'
        : 'questions'

  const navHeading =
    kind === 'dictation'
      ? vi
        ? 'Danh sách phân đoạn'
        : 'Segments'
      : kind === 'part3' || kind === 'part4'
        ? vi
          ? 'Danh sách nhóm nghe'
          : 'Audio groups'
        : vi
          ? 'Danh sách câu hỏi'
          : 'Questions'

  const tip = SIDEBAR_TIPS[kind]

  return (
    <aside className="flex h-full min-h-0 flex-col gap-3">
      <div className="relative flex flex-1 min-h-0 flex-col overflow-hidden rounded-[22px] border border-border/90 bg-card shadow-xs">
        <div className="absolute left-0 top-0 bottom-0 w-1 rounded-l-[22px] bg-indigo-500" />

        <div className="shrink-0 border-b border-border/70 p-4 pl-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-wider text-text-secondary">
              <Headphones className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
              <span>{vi ? 'Tiến độ bài làm' : 'Session Progress'}</span>
            </span>
            <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-black text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300 tabular-nums">
              {progressPercent}%
            </span>
          </div>

          <div className="flex items-baseline justify-between">
            <span className="text-xs font-medium text-text-secondary">
              {vi ? 'Đã hoàn thành' : 'Completed'}
            </span>
            <span className="text-xs font-black text-text-primary tabular-nums">
              {answeredItems} / {totalItems} {unitLabel}
            </span>
          </div>

          <div className="h-2 w-full overflow-hidden rounded-full bg-surface-subtle">
            <div
              className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-sky-500 transition-[width] duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          {saveStatus === 'error' && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border border-amber-200 bg-amber-50/80 p-2 dark:border-amber-900/40 dark:bg-amber-950/25">
              <Button size="sm" variant="outline" disabled={busy} onClick={onRetrySave}>
                {vi ? 'Lưu lại' : 'Retry save'}
              </Button>
              <Button size="sm" variant="ghost" disabled={busy} onClick={onReloadSaved}>
                {vi ? 'Tải bản đã lưu' : 'Load saved version'}
              </Button>
            </div>
          )}
        </div>

        <div className="flex flex-1 min-h-0 flex-col justify-between p-4 pl-5 gap-3">
          <div className="min-h-0 flex-1 flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2 shrink-0">
              <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-text-secondary">
                <Compass className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                <span>{navHeading}</span>
              </span>
              <span className="text-[11px] font-bold text-text-tertiary">
                {groups.length}{' '}
                {kind === 'dictation'
                  ? vi
                    ? 'đoạn'
                    : 'segments'
                  : kind === 'part3' || kind === 'part4'
                    ? vi
                      ? 'nhóm'
                      : 'groups'
                    : vi
                      ? 'câu'
                      : 'items'}
              </span>
            </div>

            <div className="grid grid-cols-5 gap-2 overflow-y-auto pr-0.5 pt-1">
              {groups.map((item, idx) => {
                const isCurrent = idx === currentIndex
                const stats = groupMeta[idx]
                const isLocked =
                  maxUnlockedIndex !== undefined && idx > maxUnlockedIndex
                return (
                  <button
                    key={item.id}
                    type="button"
                    disabled={busy || isLocked}
                    title={
                      isLocked
                        ? vi
                          ? 'Hoàn thành đoạn hiện tại để mở khóa'
                          : 'Complete the current segment to unlock'
                        : undefined
                    }
                    aria-label={
                      isLocked
                        ? `${vi ? 'Đoạn' : 'Segment'} ${idx + 1} (${vi ? 'Đã khóa' : 'Locked'})`
                        : `${vi ? 'Đoạn' : 'Segment'} ${idx + 1}`
                    }
                    onClick={() => {
                      if (!isLocked) onSelectGroup(idx)
                    }}
                    className={`relative flex h-9 items-center justify-center gap-0.5 rounded-xl text-xs font-extrabold transition-colors ${
                      isLocked
                        ? 'border border-dashed border-border/80 bg-surface-subtle/45 text-text-tertiary/60 cursor-not-allowed'
                        : isCurrent
                          ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/25 ring-2 ring-indigo-600/25 cursor-pointer'
                          : stats.isDone
                            ? 'border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300 cursor-pointer'
                            : stats.answered > 0
                              ? 'border border-indigo-200 bg-indigo-50/70 text-indigo-700 hover:bg-indigo-100 dark:border-indigo-500/30 dark:bg-indigo-500/15 dark:text-indigo-300 cursor-pointer'
                              : 'border border-border bg-surface-subtle/60 text-text-secondary hover:border-primary/40 hover:text-text-primary cursor-pointer'
                    } disabled:opacity-70`}
                  >
                    <span>{idx + 1}</span>
                    {isLocked && (
                      <Lock
                        className="h-2.5 w-2.5 shrink-0 opacity-75"
                        aria-hidden="true"
                      />
                    )}
                    {!isLocked && stats.isDone && !isCurrent && (
                      <CheckCircle2
                        className="absolute -top-1 -right-1 h-3.5 w-3.5 rounded-full bg-card text-emerald-500"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                )
              })}
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-3 border-t border-border/70 pt-2.5 text-[11px] font-medium text-text-tertiary">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-indigo-600" />
              {vi ? 'Đang làm' : 'Current'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              {vi ? 'Hoàn thành' : 'Done'}
            </span>
            {hasLockedSegments ? (
              <span className="inline-flex items-center gap-1">
                <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                {vi ? 'Đã khóa' : 'Locked'}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-slate-300 dark:bg-slate-600" />
                {vi ? 'Chưa làm' : 'Unanswered'}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="shrink-0 rounded-[22px] border border-indigo-200/75 bg-gradient-to-br from-indigo-50/70 via-white to-sky-50/50 dark:border-indigo-500/20 dark:from-indigo-950/30 dark:via-slate-900 dark:to-slate-900 p-4 shadow-xs">
        <div className="flex items-start gap-2.5">
          <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-indigo-600/15 text-indigo-600 dark:text-indigo-400">
            <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
          </div>
          <div className="space-y-0.5 min-w-0">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
              {vi ? 'Mẹo nghe nhanh' : 'Listening Tip'}
            </p>
            <p className="text-xs leading-relaxed text-text-secondary">
              {vi ? tip.vi : tip.en}
            </p>
          </div>
        </div>
      </div>
    </aside>
  )
}
