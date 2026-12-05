// Thành phần hiển thị từng hàng bài học trong thanh mục lục bên phải của không gian học.
'use client'

import {
  Check,
  Download,
  FileText,
  FolderDown,
  HelpCircle,
  Lock,
  PlayCircle,
} from 'lucide-react'
import type { Lesson } from '@/features/courses/types/course'
import { toast } from '@/store/toast.store'

interface CourseSidebarLessonRowProps {
  lesson: Lesson
  isActive: boolean
  isEnrolled: boolean
  isChapterLocked: boolean
  isResourceOpen: boolean
  onSelect: () => void
  onToggleComplete: (e: React.MouseEvent) => void
  onToggleResource: (e: React.MouseEvent) => void
  onOpenPracticeQuiz?: () => void
}

export function CourseSidebarLessonRow({
  lesson,
  isActive,
  isEnrolled,
  isChapterLocked,
  isResourceOpen,
  onSelect,
  onToggleComplete,
  onToggleResource,
  onOpenPracticeQuiz,
}: CourseSidebarLessonRowProps) {
  const isDone = lesson.status === 'completed'

  return (
    <div
      onClick={onSelect}
      className={`group relative flex items-start gap-2.5 overflow-hidden rounded-xl border p-3 transition-all cursor-pointer ${
        isActive
          ? 'border-indigo-300/90 bg-gradient-to-r from-indigo-50/85 via-card to-card shadow-2xs dark:border-indigo-700/70 dark:from-indigo-950/45'
          : isChapterLocked
            ? 'border-border/50 bg-surface-subtle/50 text-text-secondary opacity-75'
            : 'border-border/75 bg-card hover:border-indigo-200 hover:bg-surface-subtle/50 dark:hover:border-indigo-800/50'
      }`}
    >
      {isActive && (
        <span
          aria-hidden="true"
          className="absolute bottom-2 left-0 top-2 w-1 rounded-r-full bg-indigo-600"
        />
      )}

      <button
        type="button"
        onClick={onToggleComplete}
        disabled={isChapterLocked}
        className={`mt-0.5 flex h-5.5 w-5.5 shrink-0 items-center justify-center rounded-md border transition cursor-pointer ${
          isDone
            ? 'border-emerald-600 bg-emerald-600 text-white shadow-2xs'
            : 'border-border/90 bg-card hover:border-indigo-400'
        }`}
        title={isDone ? 'Đã hoàn thành bài học' : 'Đánh dấu đã học xong'}
      >
        {isDone && <Check size={12} className="stroke-[3]" />}
      </button>

      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex items-start justify-between gap-2">
          <span
            className={`line-clamp-2 text-xs leading-snug transition-colors ${
              isActive
                ? 'font-extrabold text-indigo-700 dark:text-indigo-300'
                : 'font-bold text-text-primary group-hover:text-indigo-700 dark:group-hover:text-indigo-300'
            }`}
          >
            {lesson.order || 1}. {lesson.title}
          </span>

          {Boolean(lesson.is_free_preview || lesson.is_preview) &&
            !isEnrolled && (
              <span className="shrink-0 rounded bg-indigo-50 px-1.5 py-0.5 text-[9px] font-extrabold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                Học thử
              </span>
            )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] font-semibold text-text-tertiary">
          <span className="inline-flex shrink-0 items-center gap-1 tabular-nums">
            {isChapterLocked ? (
              <Lock size={11} className="text-amber-500" />
            ) : isEnrolled ||
              Boolean(lesson.is_free_preview || lesson.is_preview) ? (
              <PlayCircle
                size={12}
                className={
                  isActive
                    ? 'text-indigo-600 dark:text-indigo-400'
                    : 'text-text-tertiary'
                }
              />
            ) : (
              <Lock size={11} className="text-amber-500" />
            )}
            <span>{Math.round(lesson.duration / 60)} phút</span>
          </span>

          {lesson.theory_file_url &&
            (isChapterLocked || !isEnrolled ? (
              <span
                onClick={(e) => {
                  e.stopPropagation()
                  toast.warning(
                    isChapterLocked
                      ? 'Chương này đang bị khóa! Vui lòng hoàn thành bài test của chương trước để mở khóa tài liệu lý thuyết.'
                      : 'Vui lòng đăng ký khóa học để tải tài liệu lý thuyết!',
                    'Chương đang khóa',
                  )
                }}
                className="inline-flex shrink-0 items-center gap-1 rounded-md border border-border/60 bg-surface-subtle px-1.5 py-0.5 text-[10px] font-bold text-text-tertiary opacity-70 cursor-not-allowed"
                title="Tài liệu lý thuyết bị khóa"
              >
                <Lock size={9} />
                <span>Lý thuyết</span>
              </span>
            ) : (
              <a
                href={lesson.theory_file_url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="inline-flex shrink-0 items-center gap-1 rounded-md border border-sky-200/80 bg-sky-50 px-1.5 py-0.5 text-[10px] font-extrabold text-sky-700 transition hover:bg-sky-100 dark:border-sky-800/60 dark:bg-sky-950/60 dark:text-sky-300 cursor-pointer"
                title={
                  lesson.theory_file_name ||
                  'Xem file đề lý thuyết của bài học'
                }
              >
                <FileText size={10} />
                <span>Lý thuyết</span>
              </a>
            ))}

          {Array.isArray(lesson.questions) &&
            lesson.questions.length > 0 &&
            (isChapterLocked || !isEnrolled ? (
              <span
                onClick={(e) => {
                  e.stopPropagation()
                  toast.warning(
                    isChapterLocked
                      ? 'Chương này đang bị khóa! Vui lòng hoàn thành bài test của chương trước để mở khóa bài luyện tập.'
                      : 'Vui lòng đăng ký khóa học để làm bài luyện tập!',
                    'Chương đang khóa',
                  )
                }}
                className="inline-flex shrink-0 items-center gap-1 rounded-md border border-border/60 bg-surface-subtle px-1.5 py-0.5 text-[10px] font-bold text-text-tertiary opacity-70 cursor-not-allowed"
                title="Bài luyện tập bị khóa"
              >
                <Lock size={9} />
                <span>Luyện tập ({lesson.questions.length})</span>
              </span>
            ) : (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  onOpenPracticeQuiz?.()
                }}
                className="inline-flex shrink-0 items-center gap-1 rounded-md border border-indigo-200/80 bg-indigo-50 px-1.5 py-0.5 text-[10px] font-extrabold text-indigo-700 transition hover:bg-indigo-100 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-300 cursor-pointer"
                title={`Luyện tập trắc nghiệm bài học: ${lesson.questions.length} câu`}
              >
                <HelpCircle size={10} />
                <span>Luyện tập ({lesson.questions.length})</span>
              </button>
            ))}

          {lesson.resources && lesson.resources.length > 0 && (
            <div className="relative shrink-0">
              <button
                type="button"
                onClick={onToggleResource}
                className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-600 hover:underline dark:text-indigo-400 cursor-pointer"
              >
                <FolderDown size={11} />
                <span>Tài liệu ({lesson.resources.length})</span>
              </button>

              {isResourceOpen && isEnrolled && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="absolute left-0 top-6 z-30 w-56 space-y-1.5 rounded-xl border border-border bg-card p-2 text-xs shadow-2xl animate-in fade-in duration-150"
                >
                  <div className="px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-text-tertiary">
                    Tài liệu bài học
                  </div>
                  {lesson.resources.map((res) => (
                    <a
                      key={res.id}
                      href={res.url}
                      download
                      className="flex items-center justify-between gap-2 rounded-lg p-2 text-text-primary transition-colors hover:bg-surface-subtle"
                    >
                      <span className="flex-1 truncate text-[11px]">
                        {res.title}
                      </span>
                      <Download size={12} className="shrink-0 text-primary" />
                    </a>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
