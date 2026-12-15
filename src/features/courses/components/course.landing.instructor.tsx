// Component hiển thị thông tin thật của người tạo khóa học và đánh giá thực tế từ học viên.
'use client'

import Image from 'next/image'
import {
  Award,
  BookOpen,
  CheckCircle2,
  Star,
  ThumbsUp,
  Users,
} from 'lucide-react'
import type {
  CourseInstructor,
  CourseReviewItem,
} from '@/features/courses/types/course'
import { RichTextContent } from '@/components/rich.text.content'
import { tUi, uiLocale } from '@/i18n/ui.text'

interface CourseLandingInstructorProps {
  instructor?: CourseInstructor
  reviews?: CourseReviewItem[]
  rating?: number
  ratingCount?: number
}

export function CourseLandingInstructor({
  instructor,
  reviews = [],
  rating = 0,
  ratingCount = 0,
}: CourseLandingInstructorProps) {
  const hasCourseRating = ratingCount > 0 && rating > 0
  const instructorRatingCount = instructor?.ratingCount ?? 0
  const hasInstructorRating =
    Boolean(instructor) && instructorRatingCount > 0 && (instructor?.rating ?? 0) > 0

  return (
    <div className="space-y-12 pt-6">
      {instructor && instructor.name && (
        <section className="space-y-6">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
            {tUi('Giảng viên hướng dẫn')}
          </h2>

          <div className="space-y-4">
            <div>
              <h3 className="text-xl font-bold text-indigo-600 dark:text-indigo-400">
                {instructor.name}
              </h3>
              {instructor.title && (
                <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
                  {instructor.title}
                </p>
              )}
            </div>

            <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center">
              {instructor.avatar ? (
                <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-full shadow-md ring-4 ring-indigo-500/20">
                  <Image
                    src={instructor.avatar}
                    alt={instructor.name}
                    fill
                    unoptimized
                    className="object-cover"
                  />
                </div>
              ) : (
                <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#232DC4] to-[#4f46e5] text-2xl font-black text-white shadow-md ring-4 ring-indigo-500/20">
                  {instructor.name.charAt(0).toUpperCase()}
                </div>
              )}

              <div className="grid grid-cols-2 gap-x-6 gap-y-2.5 text-sm text-slate-700 dark:text-slate-300">
                <div className="flex items-center gap-2">
                  <Star
                    className={`h-4 w-4 ${
                      hasInstructorRating
                        ? 'fill-amber-500 text-amber-500'
                        : 'text-slate-400'
                    }`}
                  />
                  {hasInstructorRating ? (
                    <span>
                      <strong className="font-semibold tabular-nums">
                        {instructor.rating.toFixed(1)}
                      </strong>{' '}
                      {tUi('xếp hạng giảng viên')}
                    </span>
                  ) : (
                    <span className="text-slate-500 dark:text-slate-400">
                      {tUi('Chưa có xếp hạng')}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <Award className="h-4 w-4 text-indigo-500" />
                  <span>
                    <strong className="font-semibold tabular-nums">
                      {instructorRatingCount.toLocaleString(uiLocale())}
                    </strong>{' '}
                    {tUi('đánh giá')}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-blue-500" />
                  <span>
                    <strong className="font-semibold tabular-nums">
                      {instructor.studentsCount.toLocaleString(uiLocale())}
                    </strong>{' '}
                    {tUi('học viên')}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-purple-500" />
                  <span>
                    <strong className="font-semibold tabular-nums">
                      {instructor.coursesCount.toLocaleString(uiLocale())}
                    </strong>{' '}
                    {tUi('khóa học')}
                  </span>
                </div>
              </div>
            </div>

            {instructor.bio && (
              <div className="text-sm leading-relaxed text-slate-600 dark:text-slate-300 sm:text-base whitespace-pre-line">
                <p>{instructor.bio}</p>
              </div>
            )}
          </div>
        </section>
      )}

      <section className="space-y-6 border-t border-slate-200 pt-6 dark:border-slate-800">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <h2 className="flex flex-wrap items-center gap-2 text-2xl font-bold text-slate-900 dark:text-white">
            <Star
              className={`h-6 w-6 ${
                hasCourseRating
                  ? 'fill-amber-500 text-amber-500'
                  : 'text-slate-400'
              }`}
            />
            {hasCourseRating ? (
              <>
                <span className="tabular-nums">{rating.toFixed(1)} {tUi('xếp hạng khóa học')}</span>
                <span className="text-lg font-normal text-slate-400">
                  ({ratingCount.toLocaleString(uiLocale())} {tUi('đánh giá)')}
                </span>
              </>
            ) : (
              <>
                <span>{tUi('Đánh giá khóa học')}</span>
                <span className="text-lg font-normal text-slate-400">
                  {tUi('(Chưa có đánh giá)')}
                </span>
              </>
            )}
          </h2>
        </div>

        {reviews.length > 0 ? (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {reviews.map((rev) => (
              <div
                key={rev.id}
                className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900/50"
              >
                <div className="flex items-center gap-3">
                  {rev.authorAvatar ? (
                    <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-full">
                      <Image
                        src={rev.authorAvatar}
                        alt={rev.author}
                        fill
                        unoptimized
                        className="object-cover"
                      />
                    </div>
                  ) : (
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-sm font-bold text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400">
                      {(rev.author || 'H').charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <h4 className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-white">
                      <span>{rev.author}</span>
                      <CheckCircle2 className="h-3.5 w-3.5 text-indigo-500" />
                    </h4>
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <div className="flex text-amber-500">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`h-3 w-3 ${
                              i < rev.rating
                                ? 'fill-amber-500'
                                : 'text-slate-300 dark:text-slate-600'
                            }`}
                          />
                        ))}
                      </div>
                      {rev.date && <span>{rev.date}</span>}
                    </div>
                  </div>
                </div>
                {rev.content && (
                  <RichTextContent
                    html={rev.content}
                    className="text-sm text-slate-600 dark:text-slate-300"
                  />
                )}
                <div className="flex items-center gap-2 pt-2 text-xs text-slate-400">
                  <span>{tUi('Học viên đã đăng ký khóa học')}</span>
                  <span className="ml-auto inline-flex items-center gap-1 text-slate-400">
                    <ThumbsUp className="h-3.5 w-3.5" />
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-8 text-center dark:border-slate-800 dark:bg-slate-900/50">
            <Star className="mx-auto mb-2 h-9 w-9 text-slate-300 dark:text-slate-600" />
            <p className="font-medium text-slate-600 dark:text-slate-400">
              {tUi('Chưa có đánh giá nào từ học viên cho khóa học này.')}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {tUi('Đánh giá từ học viên đã ghi danh sẽ được hiển thị tại đây.')}
            </p>
          </div>
        )}
      </section>
    </div>
  )
}
