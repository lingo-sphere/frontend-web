// Component hero banner hiển thị tiêu đề, đánh giá thật, học viên và người tạo khóa học.
'use client'

import { ChevronRight, Clock, Globe, Star, Users } from 'lucide-react'
import type { Course } from '@/features/courses/types/course'
import { stripHtmlTags } from '@/utils/html.utils'

interface CourseLandingHeroProps {
  course: Course
  onBack: () => void
}

export function CourseLandingHero({ course, onBack }: CourseLandingHeroProps) {
  const ratingCount = course.ratingCount ?? 0
  const ratingNumber = Number(course.rating ?? 0)
  const hasRating = ratingCount > 0 && ratingNumber > 0
  const studentsCount = course.studentsCount ?? 0
  const instructorName = course.instructor?.name || ''
  const categoryName =
    course.category === 'TOEIC_4_SKILLS'
      ? 'TOEIC 4 Kỹ Năng'
      : course.category === 'TOEIC_2_SKILLS'
        ? 'TOEIC 2 Kỹ Năng'
        : course.category || ''
  const updatedDate = course.updatedAt
    ? new Date(course.updatedAt).toLocaleDateString('vi-VN', {
        month: 'long',
        year: 'numeric',
      })
    : ''

  return (
    <div className="w-full border-b border-slate-800 bg-slate-900 py-8 text-slate-100 dark:bg-slate-950 lg:py-12">
      <div className="mx-auto max-w-[1536px] px-4 sm:px-6 lg:px-8 xl:px-12">
        <div className="space-y-4 lg:w-7/12">
          <nav className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-indigo-300">
            <button
              type="button"
              onClick={onBack}
              className="cursor-pointer transition-colors hover:underline"
            >
              Khóa học
            </button>
            {categoryName && (
              <>
                <ChevronRight className="h-3.5 w-3.5 opacity-60" />
                <span>{categoryName}</span>
              </>
            )}
            <ChevronRight className="h-3.5 w-3.5 opacity-60" />
            <span className="max-w-[200px] truncate text-slate-400 sm:max-w-xs">
              {course.title}
            </span>
          </nav>

          <div className="space-y-3">
            <h1 className="text-2xl font-black leading-tight tracking-tight text-white sm:text-3xl lg:text-4xl">
              {course.title}
            </h1>

            {stripHtmlTags(course.description) && (
              <p className="line-clamp-3 text-sm font-normal leading-relaxed text-slate-300 sm:text-base">
                {stripHtmlTags(course.description)}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            {course.is_bestseller ? (
              <span className="rounded-md bg-amber-400 px-2.5 py-1 text-xs font-black uppercase tracking-wider text-slate-950 shadow-xs">
                Bán chạy nhất
              </span>
            ) : null}
            {course.target_score ? (
              <span className="rounded-md border border-blue-400/30 bg-blue-500/20 px-2.5 py-1 text-xs font-bold text-blue-300">
                Mục tiêu: {course.target_score}+ TOEIC
              </span>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-1 text-xs font-medium text-slate-300">
            <div className="flex items-center gap-1.5">
              {hasRating ? (
                <>
                  <span className="text-sm font-black text-amber-300 tabular-nums">
                    {ratingNumber.toFixed(1)}
                  </span>
                  <div className="flex">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        size={14}
                        fill={i < Math.round(ratingNumber) ? 'currentColor' : 'none'}
                        className={
                          i < Math.round(ratingNumber)
                            ? 'text-amber-400'
                            : 'text-slate-600'
                        }
                      />
                    ))}
                  </div>
                  <span className="text-indigo-300">
                    ({ratingCount.toLocaleString('vi-VN')} đánh giá)
                  </span>
                </>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-slate-400">
                  <Star size={14} className="text-slate-500" />
                  <span>Chưa có đánh giá</span>
                </span>
              )}
            </div>

            <div className="flex items-center gap-1 text-slate-300">
              <Users size={14} className="text-indigo-400" />
              <span className="tabular-nums">
                {studentsCount.toLocaleString('vi-VN')} học viên
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-slate-300">
            {instructorName && (
              <div>
                Được tạo bởi{' '}
                <span className="font-bold text-indigo-300">
                  {instructorName}
                </span>
              </div>
            )}

            {updatedDate && (
              <div className="flex items-center gap-1">
                <Clock size={13} className="text-slate-400" />
                <span>Cập nhật gần đây nhất {updatedDate}</span>
              </div>
            )}

            <div className="flex items-center gap-1">
              <Globe size={13} className="text-slate-400" />
              <span>Tiếng Việt</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
