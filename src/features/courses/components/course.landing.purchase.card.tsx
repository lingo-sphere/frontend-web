// Card đăng ký và mua khóa học sticky bên phải trang tổng quan chỉ hiển thị số liệu thật từ khóa học.
'use client'

import { useRef, useState } from 'react'
import Image from 'next/image'
import {
  Award,
  BookOpen,
  FileText,
  Layers,
  Play,
  Share2,
  ShieldCheck,
  ShoppingCart,
  Sparkles,
  Tag,
  Target,
  Video,
} from 'lucide-react'
import type { Course } from '@/features/courses/types/course'
import { getCourseEffectivePrice } from '@/features/courses/helpers/course.workspace.adapter'
import { resolveMediaUrl } from '@/utils/media.utils'
import { triggerFlyToCart } from '@/store/fly.animation.store'
import { tUi, useUiLanguage, uiLocale } from '@/i18n/ui.text'

interface CourseLandingPurchaseCardProps {
  course: Course
  onEnrollOrBuy: () => void
  onAddToCart: () => void
  onOpenPreview: () => void
  isInCart: boolean
  isAddingToCart: boolean
  isAuthenticated?: boolean
}

export function CourseLandingPurchaseCard({
  course,
  onEnrollOrBuy,
  onAddToCart,
  onOpenPreview,
  isInCart,
  isAddingToCart,
  isAuthenticated = false,
}: CourseLandingPurchaseCardProps) {
  useUiLanguage()
  const [isCopied, setIsCopied] = useState(false)
  const thumbnailRef = useRef<HTMLDivElement>(null)

  const effectivePrice = getCourseEffectivePrice(course)
  const originalPrice =
    (course.price || 0) > effectivePrice ? course.price || 0 : 0
  const savingsAmount =
    originalPrice > effectivePrice ? originalPrice - effectivePrice : 0
  const discountPercent =
    originalPrice > 0
      ? Math.max(
          0,
          Math.round(((originalPrice - effectivePrice) / originalPrice) * 100),
        )
      : 0

  const rawThumbnail =
    (course.thumbnail && course.thumbnail.trim()) ||
    (course.thumbnail_url && course.thumbnail_url.trim()) ||
    ''
  const thumbnailSrc = rawThumbnail !== '' ? resolveMediaUrl(rawThumbnail) : ''

  const hasDuration =
    Boolean(course.duration && course.duration.trim() !== '' && course.duration !== '0 phút')
  const chapterChallengeCount = (course.chapters || []).filter(
    (ch) =>
      (ch.challenge_questions && ch.challenge_questions.length > 0) ||
      (ch.test_questions && ch.test_questions.length > 0) ||
      (ch.post_mini_questions && ch.post_mini_questions.length > 0),
  ).length
  const hasFinalTest = Boolean(
    (course.final_test_questions && course.final_test_questions.length > 0) ||
      course.final_test_speaking_prompt ||
      course.final_test_writing_prompt,
  )
  const hasPreviewLesson = (course.chapters || []).some((ch) =>
    (ch.lessons || []).some((l) => Boolean(l.is_free_preview || l.is_preview)),
  )

  const handleShare = () => {
    if (typeof window !== 'undefined') {
      navigator.clipboard.writeText(window.location.href)
      setIsCopied(true)
      setTimeout(() => setIsCopied(false), 2000)
    }
  }

  const handleAddToCartClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (isAuthenticated && !isInCart && !isAddingToCart) {
      triggerFlyToCart({
        sourceEl: thumbnailRef.current ?? e.currentTarget,
        thumbnailUrl: thumbnailSrc,
        title: course.title,
      })
    }
    onAddToCart()
  }

  return (
    <div className="w-full space-y-5 overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl transition-all duration-200 dark:border-slate-800 dark:bg-slate-900">
      <div
        ref={thumbnailRef}
        onClick={onOpenPreview}
        className="group relative aspect-video w-full cursor-pointer overflow-hidden bg-gradient-to-br from-[#161542] via-[#232DC4] to-[#4f46e5]"
      >
        {thumbnailSrc ? (
          <Image
            src={thumbnailSrc}
            alt={course.title}
            fill
            unoptimized
            className="object-cover opacity-90 transition-transform duration-300 group-hover:scale-105 group-hover:opacity-75"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center p-6 text-center">
            <span className="line-clamp-2 text-sm font-black text-white/90">
              {course.title}
            </span>
          </div>
        )}
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/30 transition-colors group-hover:bg-black/40">
          <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white/95 text-slate-900 shadow-2xl transition-transform group-hover:scale-110">
            <Play className="ml-1 h-7 w-7 fill-slate-900" />
          </div>
          <span className="text-xs font-bold tracking-wide text-white drop-shadow-md">
            {hasPreviewLesson ? tUi('Xem trước khóa học này') : tUi('Thông tin xem trước')}
          </span>
        </div>
      </div>

      <div className="space-y-5 p-6 pt-0">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-baseline gap-2.5">
            <span className="text-3xl font-black text-slate-900 tabular-nums dark:text-slate-100">
              {effectivePrice > 0
                ? `₫${effectivePrice.toLocaleString(uiLocale())}`
                : tUi('Miễn phí')}
            </span>
            {originalPrice > effectivePrice && (
              <span className="text-sm font-semibold text-slate-400 line-through tabular-nums">
                ₫{originalPrice.toLocaleString(uiLocale())}
              </span>
            )}
            {discountPercent > 0 && (
              <span className="rounded-lg border border-rose-200 bg-rose-50 px-2 py-0.5 text-xs font-black text-rose-600 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-400">
                {tUi('Giảm')} {discountPercent}%
              </span>
            )}
          </div>
          {savingsAmount > 0 && (
            <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
              <Tag className="h-3.5 w-3.5" />
              <span>
                {tUi('Tiết kiệm ₫')}{savingsAmount.toLocaleString(uiLocale())} {tUi('so với giá gốc')}
              </span>
            </div>
          )}
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={onEnrollOrBuy}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-600 via-purple-600 to-violet-600 px-6 py-3.5 text-sm font-extrabold text-white shadow-lg shadow-indigo-600/25 transition-all hover:from-indigo-700 hover:to-violet-700"
          >
            <Sparkles className="h-4 w-4" />
            <span>
              {effectivePrice > 0 ? tUi('Mua ngay / Đăng ký học') : tUi('Đăng ký học miễn phí')}
            </span>
          </button>

          <div className="flex items-center gap-2">
            {effectivePrice > 0 && (
              <button
                type="button"
                onClick={handleAddToCartClick}
                disabled={isAddingToCart || isInCart}
                className={`flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-2xl border px-4 py-3 text-xs font-bold transition-all ${
                  isInCart
                    ? 'border-indigo-500 bg-indigo-50 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-400'
                    : 'border-slate-300 bg-white text-slate-800 hover:border-indigo-600 hover:text-indigo-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                }`}
              >
                <ShoppingCart className="h-4 w-4" />
                <span>
                  {isInCart ? tUi('Đã có trong giỏ hàng') : tUi('Thêm vào giỏ hàng')}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={handleShare}
              className="cursor-pointer rounded-2xl border border-slate-300 p-3 text-slate-600 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              title={tUi('Sao chép liên kết chia sẻ khóa học')}
            >
              <Share2 className="h-4 w-4" />
            </button>
          </div>
          {isCopied && (
            <p className="text-center text-[11px] font-semibold text-indigo-600 dark:text-indigo-400">
              {tUi('Đã sao chép liên kết khóa học!')}
            </p>
          )}
        </div>

        <div className="space-y-3 border-t border-slate-100 pt-4 dark:border-slate-800">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100">
            {tUi('Khóa học này bao gồm:')}
          </h4>

          <ul className="space-y-2.5 text-xs text-slate-600 dark:text-slate-300">
            {hasDuration && (
              <li className="flex items-center gap-2.5">
                <Video className="h-4 w-4 shrink-0 text-indigo-500" />
                <span>{course.duration} {tUi('thời lượng bài giảng')}</span>
              </li>
            )}

            <li className="flex items-center gap-2.5">
              <Layers className="h-4 w-4 shrink-0 text-indigo-500" />
              <span>
                {course.totalChapters} {tUi('chương học •')} {course.totalLessons} {tUi('bài giảng')}
              </span>
            </li>

            {course.document_url && (
              <li className="flex items-center gap-2.5">
                <FileText className="h-4 w-4 shrink-0 text-indigo-500" />
                <span className="truncate">
                  {course.document_name || tUi('Tài liệu & giáo trình đính kèm')}
                </span>
              </li>
            )}

            {chapterChallengeCount > 0 && (
              <li className="flex items-center gap-2.5">
                <ShieldCheck className="h-4 w-4 shrink-0 text-indigo-500" />
                <span>{chapterChallengeCount} {tUi('bài kiểm tra đánh giá chặng chương')}</span>
              </li>
            )}

            {hasFinalTest && (
              <li className="flex items-center gap-2.5">
                <Award className="h-4 w-4 shrink-0 text-indigo-500" />
                <span>{tUi('Bài thi tổng kết cuối khóa (Exit Test)')}</span>
              </li>
            )}

            {course.target_score ? (
              <li className="flex items-center gap-2.5">
                <Target className="h-4 w-4 shrink-0 text-indigo-500" />
                <span>{tUi('Mục tiêu đầu ra')} {course.target_score}+ TOEIC</span>
              </li>
            ) : null}

            {course.skills && course.skills.length > 0 && (
              <li className="flex items-center gap-2.5">
                <BookOpen className="h-4 w-4 shrink-0 text-indigo-500" />
                <span>{tUi('Kỹ năng:')} {course.skills.join(', ')}</span>
              </li>
            )}
          </ul>
        </div>
      </div>
    </div>
  )
}
