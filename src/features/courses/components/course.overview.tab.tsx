// Tab hiển thị thông tin tổng quan khóa học, mục tiêu kiến thức, giáo trình đính kèm và giảng viên hướng dẫn.
'use client'

import Image from 'next/image'
import {
  Award,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  FileText,
  GraduationCap,
  Star,
  User,
  Users,
} from 'lucide-react'
import type { Course } from '@/features/courses/types/course'
import { resolveMediaUrl } from '@/utils/media.utils'
import { RichTextContent } from '@/components/rich.text.content'
import { tUi, uiLocale } from '@/i18n/ui.text'

interface CourseOverviewTabProps {
  course: Course
}

export function CourseOverviewTab({ course }: CourseOverviewTabProps) {
  const ratingCount = course.ratingCount || 0
  const ratingValue = ratingCount > 0 ? Number(course.rating || 0) : 0
  const hasRating = ratingCount > 0 && ratingValue > 0
  const studentsCount = course.studentsCount || 0
  const duration =
    course.duration && course.duration !== '0 phút' ? course.duration : ''

  const objectives =
    course.whatYouWillLearn && course.whatYouWillLearn.length > 0
      ? course.whatYouWillLearn
      : course.overview?.whatYouWillLearn &&
          course.overview.whatYouWillLearn.length > 0
        ? course.overview.whatYouWillLearn
        : []

  return (
    <div className="space-y-5 animate-in fade-in duration-200">
      <section className="space-y-4 rounded-[24px] border border-border/85 bg-card p-5 shadow-2xs sm:p-6">
        <div className="space-y-2">
          <h2 className="text-lg font-black tracking-tight text-text-primary sm:text-xl">
            {course.title}
          </h2>
          {course.description && (
            <RichTextContent
              html={course.description}
              className="text-sm text-text-secondary"
            />
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-3">
          <div className="flex items-center gap-3 rounded-2xl border border-amber-200/80 bg-gradient-to-br from-amber-50/75 via-card to-card p-3.5 dark:border-amber-800/50 dark:from-amber-950/35">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-sm">
              <Star size={17} className="fill-white" />
            </span>
            <div>
              <div className="text-sm font-black text-amber-700 tabular-nums dark:text-amber-300">
                {hasRating ? `${ratingValue.toFixed(1)} / 5.0` : tUi('Chưa có đánh giá')}
              </div>
              <div className="text-[11px] font-semibold text-text-secondary">
                {ratingCount.toLocaleString(uiLocale())} {tUi('đánh giá')}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-indigo-200/80 bg-gradient-to-br from-indigo-50/75 via-card to-card p-3.5 dark:border-indigo-800/50 dark:from-indigo-950/35">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#232DC4] to-[#4f46e5] text-white shadow-sm">
              <Users size={17} />
            </span>
            <div>
              <div className="text-sm font-black text-indigo-700 tabular-nums dark:text-indigo-300">
                {studentsCount.toLocaleString(uiLocale())}
              </div>
              <div className="text-[11px] font-semibold text-text-secondary">
                {tUi('Học viên đã đăng ký')}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border border-sky-200/80 bg-gradient-to-br from-sky-50/75 via-card to-card p-3.5 dark:border-sky-800/50 dark:from-sky-950/35">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-sm">
              <Clock size={17} />
            </span>
            <div>
              <div className="text-sm font-black text-sky-700 tabular-nums dark:text-sky-300">
                {duration || tUi('{{v0}} bài giảng', { v0: course.totalLessons })}
              </div>
              <div className="text-[11px] font-semibold text-text-secondary">
                {duration ? tUi('Tổng thời lượng bài giảng') : tUi('{{v0}} chương học', { v0: course.totalChapters })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {course.document_url && (
        <section className="rounded-[24px] border border-violet-200/85 bg-gradient-to-r from-violet-50/80 via-card to-indigo-50/50 p-5 shadow-2xs sm:p-6 dark:border-violet-800/50 dark:from-violet-950/35 dark:via-card dark:to-indigo-950/25">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3.5 sm:items-center">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white shadow-md shadow-violet-600/20">
                <FileText size={22} />
              </div>
              <div className="space-y-0.5">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-violet-700 dark:text-violet-300">
                  {tUi('Giáo trình & Cẩm nang học tập')}
                </span>
                <h4 className="text-sm font-black text-text-primary sm:text-base">
                  {course.document_name ||
                    tUi('Cẩm nang & Tài liệu tổng quan toàn khóa học (PDF)')}
                </h4>
                <p className="text-xs text-text-secondary">
                  {tUi('Tài liệu học tập chính thức do đội ngũ giảng viên biên soạn kèm khóa học.')}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <a
                href={course.document_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 px-4 text-xs font-extrabold text-white shadow-sm transition hover:brightness-105 cursor-pointer"
              >
                <FileText size={14} />
                <span>{tUi('Xem tài liệu')}</span>
                <ExternalLink size={12} className="opacity-80" />
              </a>
              <a
                href={course.document_url}
                download={course.document_name || 'giao-trinh-khoa-hoc'}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-violet-200 bg-card px-4 text-xs font-extrabold text-violet-700 transition hover:bg-violet-50 dark:border-violet-800/60 dark:text-violet-300 dark:hover:bg-violet-950/50 cursor-pointer"
              >
                <Download size={14} />
                <span>{tUi('Tải về')}</span>
              </a>
            </div>
          </div>
        </section>
      )}

      {objectives.length > 0 && (
        <section className="space-y-4 rounded-[24px] border border-border/85 bg-card p-5 shadow-2xs sm:p-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
              <Award size={18} />
            </span>
            <div>
              <h3 className="text-sm font-black text-text-primary sm:text-base">
                {tUi('Mục tiêu kiến thức đạt được trong khóa học')}
              </h3>
              <p className="text-xs text-text-tertiary">
                {tUi('Các kỹ năng và chuẩn đầu ra bạn sẽ làm chủ sau khi hoàn thành')}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {objectives.map((item, idx) => (
              <div
                key={idx}
                className="flex items-start gap-2.5 rounded-xl border border-border/75 bg-surface-subtle/40 p-3 text-xs leading-relaxed text-text-secondary"
              >
                <CheckCircle2
                  className="mt-0.5 shrink-0 text-emerald-600 dark:text-emerald-400"
                  size={15}
                />
                <span className="font-medium text-text-primary">{item}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {course.instructor && (
        <section className="rounded-[24px] border border-border/85 bg-gradient-to-r from-indigo-50/55 via-card to-card p-5 shadow-2xs sm:p-6 dark:from-indigo-950/25">
          <div className="mb-4 flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
              <GraduationCap size={16} />
            </span>
            <h3 className="text-sm font-black text-text-primary sm:text-base">
              {tUi('Giảng viên hướng dẫn')}
            </h3>
          </div>

          <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
            {course.instructor.avatar ? (
              <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-2xl border border-border shadow-sm ring-4 ring-card">
                <Image
                  src={resolveMediaUrl(course.instructor.avatar)}
                  alt={course.instructor.name}
                  fill
                  unoptimized
                  className="object-cover"
                />
              </div>
            ) : (
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#232DC4] to-[#4f46e5] text-xl font-black text-white shadow-md ring-4 ring-card">
                {course.instructor.name?.charAt(0)?.toUpperCase() || (
                  <User size={24} />
                )}
              </div>
            )}

            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-base font-black text-text-primary">
                  {course.instructor.name}
                </span>
                {course.instructor.title && (
                  <span className="rounded-full border border-indigo-200/80 bg-indigo-50 px-2.5 py-0.5 text-[10.5px] font-extrabold text-indigo-700 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-300">
                    {course.instructor.title}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5 text-xs text-text-secondary">
                {course.instructor.ratingCount > 0 && course.instructor.rating > 0 ? (
                  <span className="inline-flex items-center gap-1 font-extrabold text-amber-600 dark:text-amber-400">
                    <Star size={12} className="fill-amber-400 text-amber-500" />
                    <span className="tabular-nums">
                      {course.instructor.rating.toFixed(1)}
                    </span>
                  </span>
                ) : (
                  <span className="text-text-tertiary">{tUi('Chưa có đánh giá')}</span>
                )}
                <span className="text-text-tertiary">•</span>
                <span className="tabular-nums">
                  {course.instructor.coursesCount.toLocaleString(uiLocale())} {tUi('khóa học')}
                </span>
                <span className="text-text-tertiary">•</span>
                <span className="tabular-nums">
                  {course.instructor.studentsCount.toLocaleString(uiLocale())} {tUi('học viên')}
                </span>
              </div>

              {course.instructor.bio && (
                <p className="pt-1 text-xs leading-relaxed text-text-secondary">
                  {course.instructor.bio}
                </p>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  )
}
