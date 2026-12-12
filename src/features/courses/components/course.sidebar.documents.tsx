// Quản lý hiển thị tài liệu toàn khóa và tài liệu lý thuyết, audio theo từng chương học trong thanh bên.
'use client'

import { useMemo, useState } from 'react'
import {
  Download,
  ExternalLink,
  FileText,
  Folder,
  Lock,
  Search,
  Volume2,
} from 'lucide-react'
import { useLanguage } from '@/hooks/use.language'
import { toast } from '@/store/toast.store'
import type { Course, Lesson } from '@/features/courses/types/course'

interface CourseSidebarDocumentsProps {
  course: Course
  currentLesson: Lesson | null
  isEnrolled: boolean
  lockedChapterIds?: Set<string>
  onOpenCheckout?: () => void
}

type DocFilterType = 'all' | 'theory' | 'audio'

export function CourseSidebarDocuments({
  course,
  currentLesson,
  isEnrolled,
  lockedChapterIds,
  onOpenCheckout,
}: CourseSidebarDocumentsProps) {
  const { isVietnamese } = useLanguage()
  const isVi = isVietnamese
  const [searchQuery, setSearchQuery] = useState('')
  const [filterType, setFilterType] = useState<DocFilterType>('all')

  const handleDownload = (
    url: string,
    fileName?: string,
    isFreeAllowed?: boolean,
  ) => {
    if (!isEnrolled && !isFreeAllowed) {
      toast.warning(
        isVi
          ? 'Vui lòng đăng ký khóa học để tải tài liệu!'
          : 'Please enroll in the course to download documents!',
        isVi ? 'Yêu cầu mở khóa' : 'Unlock Required',
      )
      onOpenCheckout?.()
      return
    }
    const a = document.createElement('a')
    a.href = url
    a.download = fileName || (isVi ? 'tai-lieu-khoa-hoc' : 'course-document')
    a.target = '_blank'
    a.rel = 'noopener noreferrer'
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
  }

  const currentChapter = useMemo(() => {
    if (!currentLesson) return null
    return (
      course.chapters.find((c) =>
        c.lessons.some((l) => l.id === currentLesson.id),
      ) || null
    )
  }, [course, currentLesson])

  const isCurrentChapterLocked = Boolean(
    currentChapter && lockedChapterIds?.has(currentChapter.id),
  )

  const filteredChapters = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    return course.chapters.filter((ch) => {
      const hasTheory = Boolean(ch.theory_file_url)
      const hasAudio = Boolean(ch.audio_url)

      if (filterType === 'theory' && !hasTheory) return false
      if (filterType === 'audio' && !hasAudio) return false
      if (filterType === 'all' && !hasTheory && !hasAudio) return false

      if (!q) return true
      return (
        ch.title.toLowerCase().includes(q) ||
        (ch.theory_file_name || '').toLowerCase().includes(q)
      )
    })
  }, [course.chapters, searchQuery, filterType])

  return (
    <div className="flex-1 overflow-y-auto flex flex-col divide-y divide-border/60 bg-surface">
      <div className="p-4 space-y-3 bg-surface-subtle/30 sticky top-0 z-10 backdrop-blur-md border-b border-border">
        <div className="relative">
          <Search
            size={14}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-text-tertiary"
          />
          <input
            type="text"
            placeholder={
              isVi
                ? 'Tìm tài liệu lý thuyết, audio theo chương...'
                : 'Search chapter theory or audio...'
            }
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl bg-surface border border-border focus:border-primary focus:ring-1 focus:ring-primary outline-none transition-all placeholder:text-text-tertiary"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-0.5">
          <button
            type="button"
            onClick={() => setFilterType('all')}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap transition-all cursor-pointer ${
              filterType === 'all'
                ? 'bg-primary text-white shadow-xs'
                : 'bg-surface border border-border text-text-secondary hover:text-text-primary'
            }`}
          >
            {isVi ? 'Tất cả' : 'All'}
          </button>
          <button
            type="button"
            onClick={() => setFilterType('theory')}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap transition-all cursor-pointer flex items-center gap-1 ${
              filterType === 'theory'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'bg-surface border border-border text-text-secondary hover:text-text-primary'
            }`}
          >
            <FileText size={11} />
            <span>{isVi ? 'Lý thuyết chương' : 'Chapter Theory'}</span>
          </button>
          <button
            type="button"
            onClick={() => setFilterType('audio')}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap transition-all cursor-pointer flex items-center gap-1 ${
              filterType === 'audio'
                ? 'bg-purple-600 text-white shadow-xs'
                : 'bg-surface border border-border text-text-secondary hover:text-text-primary'
            }`}
          >
            <Volume2 size={11} />
            <span>{isVi ? 'Audio chương' : 'Chapter Audio'}</span>
          </button>
        </div>
      </div>

      {currentChapter?.theory_file_url && (
        <div className="p-4 bg-primary/5 border-b border-primary/20 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-primary animate-pulse" />
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-primary">
                {isVi ? 'Tài liệu chương đang học' : 'Current Chapter Material'}
              </span>
            </div>
            <span className="text-[10px] font-bold text-text-tertiary">
              {isVi
                ? `Chương ${currentChapter.order || 1}`
                : `Chapter ${currentChapter.order || 1}`}
            </span>
          </div>

          {isCurrentChapterLocked || !isEnrolled ? (
            <div className="p-3 rounded-xl border border-border/60 bg-surface-subtle flex items-center justify-between gap-2 opacity-80">
              <div className="flex items-center gap-2.5 min-w-0">
                <Lock size={14} className="text-text-tertiary shrink-0" />
                <span className="text-xs font-bold truncate text-text-secondary">
                  {currentChapter.theory_file_name ||
                    (isVi
                      ? `Tài liệu lý thuyết Chương ${currentChapter.order || 1}`
                      : `Chapter ${currentChapter.order || 1} Theory`)}
                </span>
              </div>
              <span className="text-[10px] font-bold text-text-tertiary px-1.5 py-0.5 rounded bg-surface border border-border/50 shrink-0">
                {isVi ? 'Đang khóa' : 'Locked'}
              </span>
            </div>
          ) : (
            <div className="p-3 rounded-xl border border-blue-500/30 bg-blue-500/10 text-blue-900 dark:text-blue-200 flex items-center justify-between gap-2 shadow-2xs">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-8 h-8 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                  <FileText size={15} />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-bold truncate">
                    {currentChapter.theory_file_name ||
                      (isVi
                        ? `Tài liệu lý thuyết Chương ${currentChapter.order || 1}`
                        : `Chapter ${currentChapter.order || 1} Theory`)}
                  </div>
                  <div className="text-[10.5px] text-blue-700 dark:text-blue-300 opacity-90 truncate">
                    {currentChapter.title}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <a
                  href={currentChapter.theory_file_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-1.5 rounded-lg bg-white/80 dark:bg-slate-800 text-blue-700 dark:text-blue-300 hover:bg-white shadow-2xs cursor-pointer"
                  title={isVi ? 'Mở xem trực tiếp' : 'Open in new tab'}
                >
                  <ExternalLink size={13} />
                </a>
                <button
                  type="button"
                  onClick={() =>
                    handleDownload(
                      currentChapter.theory_file_url!,
                      currentChapter.theory_file_name,
                    )
                  }
                  className="p-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white shadow-2xs cursor-pointer"
                  title={isVi ? 'Tải về máy' : 'Download file'}
                >
                  <Download size={13} />
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {course.document_url && filterType === 'all' && (
        <div className="p-4 space-y-2">
          <div className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-wider text-purple-600 dark:text-purple-400">
            <Folder size={12} />
            <span>
              {isVi
                ? 'Giáo trình & Tài liệu toàn khóa học'
                : 'Full Course Curriculum & Documents'}
            </span>
          </div>
          <div className="p-3 rounded-xl border border-border bg-surface hover:border-purple-400 transition-all flex items-center justify-between gap-2 shadow-xs">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-purple-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                <FileText size={15} />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold truncate text-text-primary">
                  {course.document_name ||
                    (isVi
                      ? 'Giáo trình cẩm nang khóa học'
                      : 'Course Handbook & Curriculum')}
                </div>
                <div className="text-[10.5px] text-text-secondary">
                  {isVi
                    ? 'Tài liệu tổng quan dùng chung'
                    : 'General overview materials'}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <a
                href={course.document_url}
                target="_blank"
                rel="noopener noreferrer"
                className="p-1.5 rounded-lg bg-surface border border-border text-text-secondary hover:text-text-primary cursor-pointer"
                title={isVi ? 'Mở xem trực tiếp' : 'Open in new tab'}
              >
                <ExternalLink size={13} />
              </a>
              <button
                type="button"
                onClick={() =>
                  handleDownload(course.document_url!, course.document_name, true)
                }
                className="p-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white shadow-2xs cursor-pointer"
                title={isVi ? 'Tải về máy' : 'Download file'}
              >
                <Download size={13} />
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="p-4 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-black uppercase tracking-wider text-text-primary">
            {isVi ? 'Tài liệu theo từng chương' : 'Documents by Chapter'}
          </span>
          <span className="text-[11px] text-text-tertiary font-bold">
            {isVi
              ? `${filteredChapters.length} chương`
              : `${filteredChapters.length} chapters`}
          </span>
        </div>

        {filteredChapters.length === 0 ? (
          <div className="py-8 text-center text-text-tertiary text-xs space-y-2">
            <Search size={24} className="mx-auto opacity-40" />
            <p>
              {isVi
                ? 'Không tìm thấy tài liệu chương phù hợp.'
                : 'No chapter documents match the current filter.'}
            </p>
          </div>
        ) : (
          filteredChapters.map((ch) => {
            const isChapterLocked = lockedChapterIds
              ? lockedChapterIds.has(ch.id)
              : false

            return (
              <div
                key={ch.id}
                className={`rounded-2xl border transition-all p-3.5 space-y-3 ${
                  isChapterLocked
                    ? 'border-border/60 bg-slate-100/80 dark:bg-slate-900/60'
                    : 'border-border/80 bg-surface-subtle/40'
                }`}
              >
                <div className="flex items-center justify-between gap-2 border-b border-border/60 pb-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`px-2 py-0.5 rounded-md font-black text-[10px] shrink-0 ${
                        isChapterLocked
                          ? 'bg-slate-200/90 dark:bg-slate-800 text-text-tertiary'
                          : 'bg-primary/10 text-primary'
                      }`}
                    >
                      {isVi ? `Chương ${ch.order || 1}` : `Chapter ${ch.order || 1}`}
                    </span>
                    <h5
                      className={`font-bold text-xs truncate ${
                        isChapterLocked
                          ? 'text-text-secondary'
                          : 'text-text-primary'
                      }`}
                    >
                      {ch.title}
                    </h5>
                  </div>
                  {isChapterLocked && (
                    <span className="px-1.5 py-0.5 rounded-md bg-amber-500/15 text-amber-700 dark:text-amber-400 border border-amber-500/30 text-[10px] font-extrabold flex items-center gap-1 shrink-0">
                      <Lock size={10} />
                      {isVi ? 'Đang khóa' : 'Locked'}
                    </span>
                  )}
                </div>

                {ch.theory_file_url &&
                  (filterType === 'all' || filterType === 'theory') &&
                  (isChapterLocked || !isEnrolled ? (
                    <div className="p-2.5 rounded-xl border border-border/60 bg-slate-200/40 dark:bg-slate-800/40 flex items-center justify-between gap-2 text-xs opacity-75">
                      <div className="flex items-center gap-2 min-w-0">
                        <Lock
                          size={13}
                          className="text-text-tertiary shrink-0"
                        />
                        <span className="truncate text-[11px] font-bold text-text-secondary">
                          {ch.theory_file_name ||
                            (isVi
                              ? `Lý thuyết tổng quan: Chương ${ch.order || 1}`
                              : `Overview Theory: Chapter ${ch.order || 1}`)}
                        </span>
                      </div>
                      <span className="text-[10px] font-bold text-text-tertiary px-1.5 py-0.5 rounded bg-surface border border-border/40">
                        {isVi ? 'Đang khóa' : 'Locked'}
                      </span>
                    </div>
                  ) : (
                    <div className="p-2.5 rounded-xl border border-blue-500/20 bg-blue-500/5 flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <FileText size={13} className="text-blue-600 shrink-0" />
                        <span className="truncate text-[11px] font-bold text-blue-900 dark:text-blue-200">
                          {ch.theory_file_name ||
                            (isVi
                              ? `Lý thuyết tổng quan: Chương ${ch.order || 1}`
                              : `Overview Theory: Chapter ${ch.order || 1}`)}
                        </span>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <a
                          href={ch.theory_file_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1 text-blue-600 hover:text-blue-700 cursor-pointer"
                          title={isVi ? 'Mở xem' : 'Open in new tab'}
                        >
                          <ExternalLink size={12} />
                        </a>
                        <button
                          type="button"
                          onClick={() =>
                            handleDownload(
                              ch.theory_file_url!,
                              ch.theory_file_name,
                            )
                          }
                          className="p-1 text-blue-600 hover:text-blue-700 cursor-pointer"
                          title={isVi ? 'Tải về' : 'Download'}
                        >
                          <Download size={12} />
                        </button>
                      </div>
                    </div>
                  ))}

                {ch.audio_url &&
                  (filterType === 'all' || filterType === 'audio') && (
                    <div className="p-2.5 rounded-xl border border-border bg-surface flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <Volume2 size={13} className="text-primary shrink-0" />
                        <span className="truncate text-[11px] font-medium text-text-primary">
                          {isVi
                            ? `Audio bài nghe Chương ${ch.order || 1}`
                            : `Audio track Chapter ${ch.order || 1}`}
                        </span>
                      </div>
                      <a
                        href={ch.audio_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1 text-primary hover:text-primary-focus cursor-pointer"
                        title={isVi ? 'Mở nghe' : 'Listen'}
                      >
                        <ExternalLink size={12} />
                      </a>
                    </div>
                  )}
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
