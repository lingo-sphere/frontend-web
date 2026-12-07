// Thẻ hiển thị bài đọc Reading Practice theo phong cách thiết kế card hình học cao cấp dải xanh ngọc đồng bộ với hệ thống.
'use client'

import { BookOpen, HelpCircle, Play, ArrowRight } from 'lucide-react'
import { useLanguage } from '@/hooks/use.language'
import { resolveReadingPassageQuestionCount } from '@/features/practice/lib/reading-display'
import type { ReadingPassage } from '@/features/practice/types/reading'

interface ReadingPassageCardProps {
  passage: ReadingPassage
  index?: number
  isVi?: boolean
  onStartPractice: (passage: ReadingPassage) => void
}

function resolveReadingTypeLabel(type?: string, isVi = true): { badge: string; tag: string } {
  switch (type) {
    case 'PART_6':
      return { badge: 'TOEIC Part 6', tag: 'PART 6' }
    case 'PART_7':
      return { badge: 'TOEIC Part 7', tag: 'PART 7' }
    case 'REAL_WORLD_TASK':
      return { badge: 'Real-World Task', tag: isVi ? 'THỰC TẾ' : 'TASK' }
    case 'INFO_MATCHING':
      return { badge: isVi ? 'Info Matching' : 'Info Matching', tag: isVi ? 'GHÉP CẶP' : 'MATCHING' }
    default:
      return { badge: 'TOEIC Reading', tag: isVi ? 'ĐỌC HIỂU' : 'READING' }
  }
}

export function ReadingPassageCard({ passage, isVi: isViProp, onStartPractice }: ReadingPassageCardProps) {
  const { isVietnamese } = useLanguage()
  const isVi = isViProp ?? isVietnamese
  const typeInfo = resolveReadingTypeLabel(passage.reading_type, isVi)
  const questionCount = resolveReadingPassageQuestionCount(passage)
  const wordCount = passage.word_count || 150
  const cefrLevel = passage.cefr_level || 'B1'
  const passageTitle = isVi ? (passage.title_vi || passage.title) : (passage.title || passage.title_vi)
  const passageSnippet =
    passage.content_summary ||
    (passage.content ? passage.content.substring(0, 95).replace(/\s+/g, ' ').trim() + '...' : '')
  const passageCode = `#RD-${(passage._id || passage.id || '001').slice(-3).toUpperCase()}`

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onStartPractice(passage)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onStartPractice(passage)
        }
      }}
      className="group relative h-[270px] w-full cursor-pointer select-none overflow-hidden rounded-[26px] border border-border/80 bg-surface dark:bg-card shadow-xs transition-all duration-300 hover:-translate-y-1.5 hover:border-indigo-500/50 hover:shadow-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/40 hover:shadow-indigo-500/10"
    >
      <div className="absolute top-0 left-0 z-20 flex flex-col justify-center rounded-br-[36px] bg-gradient-to-r from-indigo-600 via-indigo-500 to-blue-500 px-4 py-2.5 pr-7 shadow-xs">
        <span className="text-xs font-black tracking-wider uppercase text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.3)] sm:text-sm">
          {isVi ? 'BÀI ĐỌC' : 'PASSAGE'} {cefrLevel}
        </span>
        <span className="text-[10px] font-extrabold uppercase tracking-wide text-indigo-100 sm:text-[11px]">
          {typeInfo.badge}
        </span>
      </div>

      <div className="relative z-10 space-y-1.5 pt-16 pr-16 pl-4 sm:pt-17 sm:pr-20 sm:pl-4.5">
        <h3 className="line-clamp-2 text-sm font-black leading-snug text-text-primary transition-colors duration-200 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 sm:text-[15px]">
          {passageTitle}
        </h3>
        <p className="line-clamp-2 text-[11px] leading-relaxed text-text-tertiary">
          {passageSnippet}
        </p>
      </div>

      <svg
        className="pointer-events-none absolute right-0 bottom-0 z-10 h-[125px] w-[80%]"
        viewBox="0 0 300 120"
        preserveAspectRatio="none"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M 0 120 C 35 120 45 75 90 48 C 135 22 185 0 300 0 L 300 120 Z"
          className="fill-[#0c192c] dark:fill-[#07111e]"
        />
      </svg>

      <div className="absolute right-3.5 bottom-9 z-20 flex max-w-[70%] items-center justify-end gap-2.5">
        <div className="space-y-0.5 text-right text-[10px] font-semibold leading-tight text-slate-200/95 sm:text-[11px]">
          <div className="flex items-center justify-end gap-1.5">
            <span>{wordCount} {isVi ? 'từ vựng' : 'words'}</span>
          </div>
          <div className="flex items-center justify-end gap-1.5">
            <span>{questionCount} {isVi ? 'câu hỏi' : 'questions'}</span>
          </div>
          <div className="flex items-center justify-end gap-1.5 text-indigo-400 font-bold">
            <span>{isVi ? 'Chuẩn CEFR' : 'CEFR Level'} {cefrLevel}</span>
          </div>
        </div>

        <div className="my-auto flex w-7 shrink-0 flex-col items-center justify-between gap-1.5 rounded-full bg-white py-2 shadow-md transition-all duration-300 group-hover:shadow-indigo-500/25 sm:w-7.5 dark:bg-slate-100">
          <BookOpen size={11} className="text-slate-900" />
          <HelpCircle size={11} className="text-slate-900" />
          <Play size={11} className="fill-indigo-600 text-indigo-600 transition-transform duration-200 group-hover:scale-115" />
        </div>
      </div>

      <div className="absolute bottom-2 left-4 z-10">
        <span className="font-mono text-[10px] font-bold text-text-tertiary">
          {passageCode}
        </span>
      </div>

      <div className="absolute right-0 bottom-0 left-[20%] z-30 flex h-7 items-center justify-between rounded-tl-2xl bg-gradient-to-r from-indigo-600 via-indigo-500 to-blue-500 px-3.5 shadow-xs">
        <div className="flex w-full items-center justify-between text-[10px] font-black uppercase tracking-wider text-white sm:text-[11px]">
          <span>{typeInfo.tag}</span>
          <span className="text-indigo-100/60">|</span>
          <span>{isVi ? 'THỰC TẾ' : 'AUTHENTIC'}</span>
          <span className="text-indigo-100/60">|</span>
          <span className="flex items-center gap-1 font-black">
            <span>{isVi ? 'LUYỆN TẬP' : 'PRACTICE'}</span>
            <ArrowRight size={11} className="transition-transform duration-200 group-hover:translate-x-1" />
          </span>
        </div>
      </div>
    </div>
  )
}
