// Trang tổng quan và xem trước chi tiết khóa học cho học viên chưa đăng ký chỉ sử dụng dữ liệu thật từ hệ thống.
'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Check, ChevronDown, ChevronUp } from 'lucide-react'
import type { Course, Lesson } from '@/features/courses/types/course'
import { CourseLandingHero } from '@/features/courses/components/course.landing.hero'
import { CourseLandingPurchaseCard } from '@/features/courses/components/course.landing.purchase.card'
import { CourseLandingCurriculum } from '@/features/courses/components/course.landing.curriculum'
import { CourseLandingInstructor } from '@/features/courses/components/course.landing.instructor'
import { CourseLandingPreviewModal } from '@/features/courses/components/course.landing.preview.modal'
import { toast } from '@/store/toast.store'
import { useLanguage } from '@/hooks/use.language'
import { RichTextContent } from '@/components/rich.text.content'
import { stripHtmlTags } from '@/utils/html.utils'
import { tUi, useUiLanguage } from '@/i18n/ui.text'

interface CourseLandingViewProps {
  course: Course
  onEnrollOrBuy: () => void
  onAddToCart: () => void
  isInCart: boolean
  isAddingToCart: boolean
  isAuthenticated?: boolean
}

export function CourseLandingView({
  course,
  onEnrollOrBuy,
  onAddToCart,
  isInCart,
  isAddingToCart,
  isAuthenticated = false,
}: CourseLandingViewProps) {
  useUiLanguage()
  const router = useRouter()
  const { isVietnamese } = useLanguage()
  const [previewLesson, setPreviewLesson] = useState<Lesson | null>(null)
  const [isDescExpanded, setIsDescExpanded] = useState(false)
  const isLongDesc = stripHtmlTags(course.description).length > 400

  const learningOutcomes =
    course.whatYouWillLearn && course.whatYouWillLearn.length > 0
      ? course.whatYouWillLearn
      : course.overview?.whatYouWillLearn &&
          course.overview.whatYouWillLearn.length > 0
        ? course.overview.whatYouWillLearn
        : []

  const requirements =
    course.overview?.requirements && course.overview.requirements.length > 0
      ? course.overview.requirements
      : []

  const firstPreviewLesson = useMemo(() => {
    for (const chapter of course.chapters || []) {
      for (const les of chapter.lessons || []) {
        if (les.is_free_preview || les.is_preview) {
          return les
        }
      }
    }
    return null
  }, [course])

  const handleOpenGeneralPreview = () => {
    if (firstPreviewLesson) {
      setPreviewLesson(firstPreviewLesson)
    } else {
      toast.info(
        isVietnamese
          ? 'Khóa học này hiện chưa có video xem trước miễn phí.'
          : 'This course does not have a free preview video available yet.',
        isVietnamese ? 'Thông báo' : 'Notice',
      )
    }
  }

  const handleBuyNowFromPreview = () => {
    if (!isAuthenticated) {
      onEnrollOrBuy()
      return
    }
    setPreviewLesson(null)
    onEnrollOrBuy()
  }

  return (
    <div className="flex min-h-[calc(100vh-72px)] flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <CourseLandingHero
        course={course}
        onBack={() => router.push('/courses')}
      />

      <div className="mx-auto w-full max-w-[1536px] px-4 py-8 sm:px-6 lg:px-8 lg:py-12 xl:px-12">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 xl:gap-10">
          <div className="order-2 space-y-10 lg:order-1 lg:col-span-8">
            {learningOutcomes.length > 0 && (
              <section className="space-y-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-xs dark:border-slate-800 dark:bg-slate-900 sm:p-8">
                <h2 className="text-xl font-black text-slate-900 dark:text-white sm:text-2xl">
                  {tUi('Bạn sẽ học được gì')}
                </h2>
                <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                  {learningOutcomes.map((item, idx) => (
                    <div key={idx} className="flex items-start gap-3">
                      <div className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-indigo-600 dark:bg-indigo-950/80 dark:text-indigo-400">
                        <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                      </div>
                      <span className="text-xs font-medium leading-relaxed text-slate-700 dark:text-slate-300 sm:text-sm">
                        {item}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            )}

            <section className="space-y-4">
              <h2 className="text-xl font-black text-slate-900 dark:text-white sm:text-2xl">
                {tUi('Nội dung khóa học')}
              </h2>
              <CourseLandingCurriculum
                chapters={course.chapters || []}
                totalLessons={course.totalLessons || 0}
                totalDuration={course.duration || ''}
                onOpenPreviewLesson={(lesson) => setPreviewLesson(lesson)}
              />
            </section>

            {requirements.length > 0 && (
              <section className="space-y-4 pt-2">
                <h2 className="text-xl font-black text-slate-900 dark:text-white sm:text-2xl">
                  {tUi('Yêu cầu')}
                </h2>
                <ul className="space-y-2.5">
                  {requirements.map((req, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 text-xs font-medium text-slate-700 dark:text-slate-300 sm:text-sm"
                    >
                      <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />
                      <span>{req}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {course.description && (
              <section className="space-y-4 pt-2">
                <h2 className="text-xl font-black text-slate-900 dark:text-white sm:text-2xl">
                  {tUi('Mô tả khóa học')}
                </h2>
                <div className="relative">
                  <div
                    className={`text-xs leading-relaxed text-slate-600 transition-all dark:text-slate-300 sm:text-sm ${
                      !isDescExpanded && isLongDesc
                        ? 'mask-fade-bottom max-h-48 overflow-hidden'
                        : ''
                    }`}
                  >
                    <RichTextContent html={course.description} />
                  </div>

                  {isLongDesc && (
                    <button
                      type="button"
                      onClick={() => setIsDescExpanded(!isDescExpanded)}
                      className="mt-3 inline-flex cursor-pointer items-center gap-1 text-xs font-bold text-indigo-600 hover:underline dark:text-indigo-400 sm:text-sm"
                    >
                      <span>{isDescExpanded ? tUi('Thu gọn') : tUi('Xem thêm')}</span>
                      {isDescExpanded ? (
                        <ChevronUp className="h-4 w-4" />
                      ) : (
                        <ChevronDown className="h-4 w-4" />
                      )}
                    </button>
                  )}
                </div>
              </section>
            )}

            <CourseLandingInstructor
              instructor={course.instructor}
              reviews={course.reviews}
              rating={course.rating}
              ratingCount={course.ratingCount}
            />
          </div>

          <div className="relative z-20 order-1 lg:order-2 lg:col-span-4 lg:-mt-72">
            <div className="sticky top-[88px]">
              <CourseLandingPurchaseCard
                course={course}
                onEnrollOrBuy={onEnrollOrBuy}
                onAddToCart={onAddToCart}
                onOpenPreview={handleOpenGeneralPreview}
                isInCart={isInCart}
                isAddingToCart={isAddingToCart}
                isAuthenticated={isAuthenticated}
              />
            </div>
          </div>
        </div>
      </div>

      <CourseLandingPreviewModal
        open={Boolean(previewLesson)}
        onClose={() => setPreviewLesson(null)}
        lesson={previewLesson}
        course={course}
        onBuyNow={handleBuyNowFromPreview}
        onAddToCart={onAddToCart}
        isInCart={isInCart}
        isAddingToCart={isAddingToCart}
        isAuthenticated={isAuthenticated}
      />
    </div>
  )
}
