// Thanh tiêu đề không gian học tập khóa học với nút quay lại, đánh giá, chia sẻ và bật tắt mục lục.
'use client'

import {
  ArrowLeft,
  BookOpen,
  PanelRightClose,
  PanelRightOpen,
  Share2,
  Star,
} from 'lucide-react'
import { useLanguage } from '@/hooks/use.language'

interface CourseWorkspaceHeaderProps {
  courseTitle: string
  onBack: () => void
  onOpenRating: () => void
  isSidebarOpen?: boolean
  onToggleSidebar?: () => void
}

export function CourseWorkspaceHeader({
  courseTitle,
  onBack,
  onOpenRating,
  isSidebarOpen = true,
  onToggleSidebar,
}: CourseWorkspaceHeaderProps) {
  const { isVietnamese: isVi } = useLanguage()

  const handleShareFacebook = () => {
    if (typeof window !== 'undefined') {
      const url = window.location.href
      const shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`
      window.open(
        shareUrl,
        '_blank',
        'width=600,height=500,location=no,toolbar=no',
      )
    }
  }

  return (
    <header className="relative z-10 flex w-full shrink-0 flex-wrap items-center justify-between gap-4 border-b border-border/80 bg-card px-4 py-4 sm:px-6">
      <div className="flex min-w-0 flex-1 items-center gap-3 sm:gap-4">
        <button
          type="button"
          onClick={onBack}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-border/90 bg-surface-subtle/60 text-text-secondary transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 dark:hover:bg-indigo-950/50 dark:hover:text-indigo-300 cursor-pointer"
          title={isVi ? 'Quay lại danh sách khóa học' : 'Back to courses'}
        >
          <ArrowLeft size={16} />
        </button>

        <div className="min-w-0 space-y-1.5">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-indigo-600 dark:text-indigo-300">
            <BookOpen size={12} />
            {isVi ? 'Không gian học tập' : 'Learning workspace'}
          </span>
          <h1 className="line-clamp-2 text-sm font-extrabold leading-snug tracking-tight text-text-primary sm:text-base" title={courseTitle}>
            {courseTitle}
          </h1>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 text-xs font-bold">
        <button
          type="button"
          onClick={onOpenRating}
          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-amber-200/90 bg-amber-50/80 px-3 text-amber-800 transition hover:border-amber-300 hover:bg-amber-100/80 dark:border-amber-800/60 dark:bg-amber-950/45 dark:text-amber-300 cursor-pointer"
          title={isVi ? 'Đánh giá khóa học từ 1-5 sao' : 'Rate this course (1–5 stars)'}
        >
          <Star size={14} className="fill-amber-400 text-amber-500" />
          <span className="hidden sm:inline">{isVi ? 'Đánh giá' : 'Rate'}</span>
        </button>

        <button
          type="button"
          onClick={handleShareFacebook}
          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border/90 bg-card px-3 text-text-secondary transition hover:border-indigo-300 hover:bg-surface-subtle hover:text-text-primary cursor-pointer"
          title={isVi ? 'Chia sẻ lên Facebook' : 'Share on Facebook'}
        >
          <Share2 size={13} />
          <span className="hidden sm:inline">{isVi ? 'Chia sẻ' : 'Share'}</span>
        </button>

        {onToggleSidebar && (
          <button
            type="button"
            onClick={onToggleSidebar}
            className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3.5 transition cursor-pointer ${
              isSidebarOpen
                ? 'border-indigo-600 bg-gradient-to-r from-[#232DC4] to-[#4f46e5] text-white shadow-sm shadow-indigo-600/20'
                : 'border-border/90 bg-card text-text-primary hover:border-indigo-300 hover:bg-indigo-50/60 hover:text-indigo-700 dark:hover:bg-indigo-950/40 dark:hover:text-indigo-300'
            }`}
            title={
              isSidebarOpen
                ? isVi
                  ? 'Đóng thanh bài học bên phải'
                  : 'Hide curriculum sidebar'
                : isVi
                  ? 'Mở thanh bài học bên phải'
                  : 'Show curriculum sidebar'
            }
          >
            {isSidebarOpen ? (
              <PanelRightClose size={15} />
            ) : (
              <PanelRightOpen size={15} />
            )}
            <span className="hidden sm:inline">
              {isSidebarOpen
                ? isVi
                  ? 'Đóng mục lục'
                  : 'Hide curriculum'
                : isVi
                  ? 'Mục lục bài học'
                  : 'Curriculum'}
            </span>
          </button>
        )}
      </div>
    </header>
  )
}
