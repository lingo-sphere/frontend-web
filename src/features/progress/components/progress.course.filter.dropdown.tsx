// Component menu thả xuống tùy chỉnh hỗ trợ chọn khóa học lọc điểm bài kiểm tra chương theo từng khóa hoặc theo hệ 2/4 kỹ năng.
'use client'

import { useState, useRef, useEffect, useMemo } from 'react'
import { BookOpen, Check, ChevronDown, GraduationCap, Layers, Sparkles } from 'lucide-react'
import { useLanguage } from '@/hooks/use.language'
import type { UnifiedCourseCardItem } from '@/features/progress/hooks/use.progress.data'
import type { Course } from '@/types/api.types'

interface ProgressCourseFilterDropdownProps {
  enrolledCourseCards: UnifiedCourseCardItem[]
  selectedCourseId: string
  onSelectCourse: (courseId: string) => void
  allLabel?: string
}

function isCourse4Skills(course?: Course | UnifiedCourseCardItem): boolean {
  if (!course) return false
  const cat = (course as Course).category
  if (cat === 'TOEIC_4_SKILLS' || cat === 'IELTS_4_SKILLS' || cat === '4_SKILLS') return true
  const skills = (course as Course).skills
  if (Array.isArray(skills) && (skills.includes('SPEAKING') || skills.includes('WRITING') || skills.length >= 4)) return true
  const title = course.title || ''
  if (/4\s*(kỹ\s*năng|skills)/i.test(title)) return true
  return false
}

export function ProgressCourseFilterDropdown({
  enrolledCourseCards,
  selectedCourseId,
  onSelectCourse,
  allLabel,
}: ProgressCourseFilterDropdownProps) {
  const { isVietnamese: isVi } = useLanguage()
  const resolvedAllLabel = allLabel ?? (isVi ? 'Tất cả khóa học' : 'All Courses')
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!isOpen) return

    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false)
      }
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false)
    }

    document.addEventListener('mousedown', handleClickOutside)
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  const selectedCourse = enrolledCourseCards.find((c) => c.course_id === selectedCourseId)

  const displayLabel = useMemo(() => {
    if (selectedCourseId === 'all') return resolvedAllLabel
    if (selectedCourseId === 'group-2skills') return isVi ? 'Nhóm 2 Kỹ Năng' : '2-Skill Group'
    if (selectedCourseId === 'group-4skills') return isVi ? 'Nhóm 4 Kỹ Năng' : '4-Skill Group'
    if (selectedCourse) return selectedCourse.title
    return resolvedAllLabel
  }, [selectedCourseId, selectedCourse, resolvedAllLabel, isVi])

  const has2SkillsCourses = useMemo(() => {
    return enrolledCourseCards.some((c) => !isCourse4Skills(c))
  }, [enrolledCourseCards])

  const has4SkillsCourses = useMemo(() => {
    return enrolledCourseCards.some((c) => isCourse4Skills(c))
  }, [enrolledCourseCards])

  return (
    <div ref={containerRef} className="relative inline-block text-left">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className={`h-9 px-3.5 rounded-xl border text-xs font-bold transition-all flex items-center gap-2 cursor-pointer shadow-2xs select-none ${
          isOpen
            ? 'border-indigo-500/60 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 ring-2 ring-indigo-500/20'
            : 'border-border bg-surface-subtle/80 hover:bg-surface-subtle text-text-primary hover:border-border-hover'
        }`}
      >
        <BookOpen size={14} className="text-indigo-600 dark:text-indigo-400 shrink-0" />
        <span className="max-w-[160px] sm:max-w-[240px] truncate text-left">{displayLabel}</span>
        <ChevronDown
          size={13}
          className={`text-text-tertiary transition-transform duration-200 shrink-0 ${
            isOpen ? 'rotate-180 text-indigo-600 dark:text-indigo-400' : ''
          }`}
        />
      </button>

      {isOpen && (
        <div className="absolute right-0 top-full mt-1.5 z-40 w-72 sm:w-88 max-h-[360px] overflow-y-auto rounded-2xl border border-border bg-surface shadow-2xl p-1.5 text-left divide-y divide-border/40 scrollbar-thin">
          <div className="p-1 space-y-1">
            <button
              type="button"
              onClick={() => {
                onSelectCourse('all')
                setIsOpen(false)
              }}
              className={`w-full p-2.5 rounded-xl flex items-center justify-between gap-2.5 transition-colors cursor-pointer text-xs ${
                selectedCourseId === 'all'
                  ? 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 font-bold'
                  : 'hover:bg-surface-subtle text-text-primary'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-7 h-7 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                  <Layers size={14} />
                </div>
                <div className="min-w-0 text-left">
                  <span className="font-bold block truncate">{resolvedAllLabel}</span>
                  <span className="text-[10px] text-text-tertiary block truncate">
                    {isVi
                      ? 'Xem toàn bộ các bài kiểm tra chương đã làm'
                      : 'View all completed chapter tests'}
                  </span>
                </div>
              </div>
              {selectedCourseId === 'all' && (
                <Check size={14} className="text-indigo-600 dark:text-indigo-400 shrink-0" />
              )}
            </button>

            {has2SkillsCourses && has4SkillsCourses && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onSelectCourse('group-2skills')
                    setIsOpen(false)
                  }}
                  className={`w-full p-2 rounded-xl flex items-center justify-between gap-2.5 transition-colors cursor-pointer text-xs ${
                    selectedCourseId === 'group-2skills'
                      ? 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 font-bold'
                      : 'hover:bg-surface-subtle text-text-primary'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-7 h-7 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
                      <Sparkles size={14} />
                    </div>
                    <div className="min-w-0 text-left">
                      <span className="font-bold block truncate">
                        {isVi ? 'Nhóm khóa 2 Kỹ Năng' : '2-Skill Courses Group'}
                      </span>
                      <span className="text-[10px] text-text-tertiary block truncate">
                        {isVi
                          ? 'Chỉ lọc các bài kiểm tra của khóa Listening & Reading'
                          : 'Filter only Listening & Reading course tests'}
                      </span>
                    </div>
                  </div>
                  {selectedCourseId === 'group-2skills' && (
                    <Check size={14} className="text-indigo-600 dark:text-indigo-400 shrink-0" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onSelectCourse('group-4skills')
                    setIsOpen(false)
                  }}
                  className={`w-full p-2 rounded-xl flex items-center justify-between gap-2.5 transition-colors cursor-pointer text-xs ${
                    selectedCourseId === 'group-4skills'
                      ? 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 font-bold'
                      : 'hover:bg-surface-subtle text-text-primary'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-7 h-7 rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                      <Sparkles size={14} />
                    </div>
                    <div className="min-w-0 text-left">
                      <span className="font-bold block truncate">
                        {isVi ? 'Nhóm khóa 4 Kỹ Năng' : '4-Skill Courses Group'}
                      </span>
                      <span className="text-[10px] text-text-tertiary block truncate">
                        {isVi
                          ? 'Chỉ lọc các bài kiểm tra của khóa 4 Kỹ Năng'
                          : 'Filter only 4-Skill course tests'}
                      </span>
                    </div>
                  </div>
                  {selectedCourseId === 'group-4skills' && (
                    <Check size={14} className="text-indigo-600 dark:text-indigo-400 shrink-0" />
                  )}
                </button>
              </>
            )}
          </div>

          <div className="p-1 space-y-0.5">
            <span className="text-[10px] font-bold text-text-tertiary uppercase tracking-wider px-2 py-1 block">
              {isVi
                ? `Từng khóa học (${enrolledCourseCards.length})`
                : `Individual Courses (${enrolledCourseCards.length})`}
            </span>
            {enrolledCourseCards.map((c) => {
              const isSelected = selectedCourseId === c.course_id
              const is4K = isCourse4Skills(c)
              return (
                <button
                  key={c.course_id}
                  type="button"
                  onClick={() => {
                    onSelectCourse(c.course_id)
                    setIsOpen(false)
                  }}
                  className={`w-full p-2.5 rounded-xl flex items-center justify-between gap-2.5 transition-colors cursor-pointer text-xs ${
                    isSelected
                      ? 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 font-bold'
                      : 'hover:bg-surface-subtle text-text-primary'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-7 h-7 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-black text-xs shrink-0">
                      <GraduationCap size={14} />
                    </div>
                    <div className="min-w-0 text-left">
                      <span className="font-bold block truncate">{c.title}</span>
                      <span className="text-[10px] text-text-tertiary block truncate">
                        {is4K
                          ? (isVi ? 'Hệ 4 Kỹ Năng' : '4-Skill Track')
                          : (isVi ? 'Hệ 2 Kỹ Năng' : '2-Skill Track')}{' '}
                        •{' '}
                        {c.target_score
                          ? (isVi ? `Mục tiêu ${c.target_score}+` : `Target ${c.target_score}+`)
                          : (isVi ? 'Khóa học' : 'Course')}
                      </span>
                    </div>
                  </div>
                  {isSelected && (
                    <Check size={14} className="text-indigo-600 dark:text-indigo-400 shrink-0" />
                  )}
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
