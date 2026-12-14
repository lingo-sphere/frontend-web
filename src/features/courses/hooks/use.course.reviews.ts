// Custom hook quản lý gửi đánh giá số sao và nhận xét khóa học.
import { type Dispatch, type SetStateAction } from 'react'
import { useTranslation } from 'react-i18next'
import { courseService } from '@/features/courses/services/course.service'
import { toast } from '@/store/toast.store'
import type { Course, CourseReviewItem } from '@/features/courses/types/course'
import type { User } from '@/types/api.types'

interface UseCourseReviewsParams {
  course: Course | null
  setCourse: Dispatch<SetStateAction<Course | null>>
  isAuthenticated: boolean
  user: User | null
  isEnrolled: boolean
}

export function useCourseReviews({
  course,
  setCourse,
  isAuthenticated,
  user,
  isEnrolled,
}: UseCourseReviewsParams) {
  const { t, i18n } = useTranslation()
  const isVietnamese = i18n.language === 'vi'

  const handleAddReview = async (rating: number, content: string) => {
    if (!course) return
    if (!isAuthenticated || !user) {
      toast.error(
        t('courses.reviewLoginRequired'),
        isVietnamese ? 'Chưa đăng nhập' : 'Not signed in'
      )
      return
    }
    if (!isEnrolled) {
      toast.error(
        t('courses.reviewEnrollRequired'),
        isVietnamese ? 'Chưa sở hữu khóa học' : 'Course not enrolled'
      )
      return
    }
    const alreadyReviewed = (course.reviews || []).some(
      (review) => review.userId && String(review.userId) === String(user.user_id)
    )
    if (alreadyReviewed) {
      toast.info(
        isVietnamese
          ? 'Bạn đã đánh giá khóa học này rồi. Mỗi tài khoản chỉ được đánh giá một lần.'
          : 'You have already reviewed this course. Each account can review a course only once.',
        isVietnamese ? 'Đã đánh giá' : 'Already reviewed'
      )
      return
    }
    try {
      const res = await courseService.createCourseReview(String(course.id), {
        rating,
        content,
      })

      const newRev: CourseReviewItem = {
        id: res.review._id,
        userId: user.user_id ? String(user.user_id) : undefined,
        author: isVietnamese ? 'Bạn (Học viên)' : 'You (Learner)',
        rating,
        date: isVietnamese ? 'Vừa xong' : 'Just now',
        content,
      }

      setCourse((prev) => {
        if (!prev) return prev
        return {
          ...prev,
          rating: res.rating,
          ratingCount: res.rating_count,
          reviews: [newRev, ...(prev.reviews || []).filter((review) => review.id !== newRev.id)],
        }
      })
      toast.success(
        t('courses.reviewThanks'),
        isVietnamese ? 'Đánh giá thành công' : 'Review submitted'
      )
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : (isVietnamese ? 'Không thể gửi đánh giá' : 'Could not submit review')
      toast.error(msg, isVietnamese ? 'Lỗi đánh giá' : 'Review error')
    }
  }

  return {
    handleAddReview,
  }
}
