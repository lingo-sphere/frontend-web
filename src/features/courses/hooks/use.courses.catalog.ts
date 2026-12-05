// Custom hook quản lý danh sách khóa học, lọc theo danh mục, lịch học và wishlist
import { useState, useEffect, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { useMounted } from '@/hooks/use.mounted'
import { useSearchParams } from '@/lib/navigation'
import { userService } from '@/features/user/services/user.service'
import type { CourseCardData, CourseTabType } from '@/features/courses/types/course'
import type { UserScheduleData } from '@/features/courses/components/course.schedule.banner'
import { useWishlist } from '@/features/cart/hooks/use.wishlist.query'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { toast } from '@/store/toast.store'
import { storage, STORAGE_KEYS } from '@/lib/storage'
import { useAllCoursesQuery, useUserEnrollments } from '@/features/courses/hooks/use.courses.query'
import { resolveMediaUrl } from '@/utils/media.utils'

export function useCoursesCatalog() {
  const { i18n } = useTranslation()
  const mounted = useMounted()
  const isVi = mounted ? i18n.language === 'vi' : true
  const searchParams = useSearchParams()
  const { items: wishlistItems, toggleWishlist: toggleItemMutation, isInWishlist } = useWishlist()
  const { isAuthenticated, user } = useAuthStore()
  const { isEnrolled, enrolledCourseIds } = useUserEnrollments(isAuthenticated)

  const tabParam = searchParams.get('tab')
  const activeTab: CourseTabType =
    tabParam === 'my-courses' ? 'my-courses' : tabParam === 'wishlist' ? 'wishlist' : 'all'

  const { data: liveCourses = [], isLoading: loading } = useAllCoursesQuery()
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState<string>('all')
  const [activeMenuId, setActiveMenuId] = useState<string | null>(null)

  const [showScheduleBanner, setShowScheduleBanner] = useState<boolean>(true)
  const [showScheduleModal, setShowScheduleModal] = useState<boolean>(false)
  const [userSchedule, setUserSchedule] = useState<UserScheduleData | null>(null)

  useEffect(() => {
    const dismissedUntil = storage.get<string>(STORAGE_KEYS.BANNER_DISMISSED)
    if (dismissedUntil) {
      const untilTime = parseInt(dismissedUntil, 10)
      if (Date.now() < untilTime) {
        setShowScheduleBanner(false)
      }
    }
  }, [])

  useEffect(() => {
    if (isAuthenticated) {
      userService
        .getMySettings()
        .then((settings) => {
          if (settings) {
            setUserSchedule({
              reminder_time: (settings.reminder_time as string) || undefined,
              reminder_days: (settings.reminder_days as string[]) || [],
              is_reminder_enabled: Boolean(settings.is_reminder_enabled),
              study_duration_minutes: (settings.study_duration_minutes as number) || 30,
              is_email_notification_enabled: Boolean(
                settings.is_email_notification_enabled ?? true
              ),
            })
          }
        })
        .catch(() => {})
    } else {
      setUserSchedule(null)
    }
  }, [isAuthenticated])

  const handleDismissScheduleBanner = () => {
    setShowScheduleBanner(false)
    const twoHoursLater = Date.now() + 2 * 60 * 60 * 1000
    storage.set(STORAGE_KEYS.BANNER_DISMISSED, twoHoursLater.toString())
  }

  const handleOpenScheduleModal = () => {
    if (!isAuthenticated) {
      toast.warning(
        isVi
          ? 'Vui lòng đăng nhập để sử dụng tính năng lên lịch học!'
          : 'Please sign in to schedule study reminders!',
        isVi ? 'Yêu cầu đăng nhập' : 'Authentication required'
      )
      return
    }
    setShowScheduleModal(true)
  }

  const handleCancelScheduleFromBanner = async () => {
    try {
      await userService.updateMySettings({ is_reminder_enabled: false })
      setUserSchedule((prev) => (prev ? { ...prev, is_reminder_enabled: false } : null))
      toast.info(
        isVi ? 'Đã hủy lịch gửi mail nhắc học thành công.' : 'Cancelled study reminder schedule.',
        isVi ? 'Lịch học' : 'Study Schedule'
      )
    } catch {
      toast.error(
        isVi ? 'Không thể hủy lịch nhắc nhở lúc này.' : 'Failed to cancel schedule.',
        isVi ? 'Lỗi' : 'Error'
      )
    }
  }


  const courses = useMemo<CourseCardData[]>(() => {
    if (!Array.isArray(liveCourses)) return []
    return liveCourses.map((c) => {
      const raw = c as unknown as Record<string, unknown>
      const is4Skills = c.category === 'TOEIC_4_SKILLS'
      const totalSeconds = Number(raw.total_duration_seconds || 0)
      const totalMinutes =
        totalSeconds > 0
          ? Math.round(totalSeconds / 60)
          : Number(raw.total_duration_minutes || 0)
      const durationText =
        totalMinutes >= 60
          ? `${Math.floor(totalMinutes / 60)} giờ${totalMinutes % 60 > 0 ? ` ${totalMinutes % 60} phút` : ''}`
          : totalMinutes > 0
            ? `${totalMinutes} phút`
            : ''

      const rawPrice = Number(raw.price ?? 0)
      const rawDiscount = Number(raw.discount_price ?? 0)
      let finalPrice = rawPrice
      let originalPrice = Number(raw.original_price ?? 0)

      if (rawDiscount > 0 && rawPrice > 0 && rawPrice > rawDiscount) {
        finalPrice = rawDiscount
        originalPrice = rawPrice
      } else if (rawDiscount > 0 && rawPrice === 0) {
        finalPrice = rawDiscount
      } else if (rawPrice > 0 && originalPrice === 0 && rawDiscount > rawPrice) {
        originalPrice = rawDiscount
      }

      const ratingCount = Number(raw.rating_count || raw.reviews_count || 0)
      const ratingValue =
        ratingCount > 0 ? Number(raw.rating || raw.rating_avg || 0) : 0

      return {
        id: String(c.id || raw._id || c.slug || ''),
        slug: c.slug,
        title: c.title,
        instructor: String(raw.author_name || raw.instructor_name || '').trim(),
        thumbnail: resolveMediaUrl(c.thumbnail_url) || '',
        category: c.category || 'TOEIC_2_SKILLS',
        description: c.description || '',
        duration: durationText,
        totalLessons: Number(c.total_lessons) || 0,
        chapters:
          Number(raw.total_modules) ||
          (Array.isArray(c.chapters) ? c.chapters.length : 0),
        students: Number(c.students_count ?? raw.students_count ?? 0),
        rating: ratingValue,
        ratingCount,
        price: finalPrice,
        discountPrice: originalPrice > finalPrice ? originalPrice : undefined,
        targetScore: Number(raw.target_score) || 0,
        badge: is4Skills ? 'TOEIC 4 Kỹ Năng' : 'TOEIC 2 Kỹ Năng',
        is_bestseller: Boolean(raw.is_bestseller),
        progress: 0,
        hasCertificate: true,
      }
    })
  }, [liveCourses])

  const filteredCourses = useMemo(() => {
    return courses.filter((c) => {
      const matchesSearch =
        c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.instructor.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.description.toLowerCase().includes(searchQuery.toLowerCase())
      const matchesCategory =
        selectedCategory === 'all' || c.category === selectedCategory

      if (activeTab === 'wishlist') {
        if (!isAuthenticated) return false
        return matchesSearch && isInWishlist(c.id)
      }
      if (activeTab === 'my-courses') {
        if (!isAuthenticated) return false
        const hasAccess =
          isEnrolled(c.id) ||
          (c.slug ? isEnrolled(c.slug) : false) ||
          Boolean(user?.is_premium) ||
          user?.role === 'INSTRUCTOR'
        return matchesSearch && hasAccess
      }

      return matchesSearch && matchesCategory
    })
  }, [
    courses,
    searchQuery,
    selectedCategory,
    activeTab,
    wishlistItems,
    isInWishlist,
    enrolledCourseIds,
    isAuthenticated,
    isEnrolled,
    user,
  ])

  const toggleWishlist = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation()
    if (!isAuthenticated) {
      toast.warning(
        isVi
          ? 'Vui lòng đăng nhập để lưu khóa học vào danh sách yêu thích!'
          : 'Please sign in to add courses to your wishlist!',
        isVi ? 'Yêu cầu đăng nhập' : 'Authentication required'
      )
      setActiveMenuId(null)
      return
    }
    const isAlreadyIn = isInWishlist(id)
    try {
      await toggleItemMutation(id)
      if (!isAlreadyIn) {
        toast.success(
          isVi ? 'Đã thêm khóa học vào danh sách yêu thích!' : 'Added course to wishlist!',
          isVi ? 'Yêu thích' : 'Wishlist'
        )
      } else {
        toast.info(
          isVi ? 'Đã xóa khóa học khỏi danh sách yêu thích.' : 'Removed course from wishlist.',
          isVi ? 'Yêu thích' : 'Wishlist'
        )
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Không thể cập nhật danh sách yêu thích'
      toast.error(msg, isVi ? 'Lỗi' : 'Error')
    }
    setActiveMenuId(null)
  }

  const toggleMenu = (courseId: string, e: React.MouseEvent) => {
    e.stopPropagation()
    setActiveMenuId((prev) => (prev === courseId ? null : courseId))
  }

  return {
    isVi,
    activeTab,
    courses,
    loading,
    searchQuery,
    setSearchQuery,
    selectedCategory,
    setSelectedCategory,
    activeMenuId,
    setActiveMenuId,
    showScheduleBanner,
    showScheduleModal,
    setShowScheduleModal,
    userSchedule,
    setUserSchedule,
    handleDismissScheduleBanner,
    handleOpenScheduleModal,
    handleCancelScheduleFromBanner,
    filteredCourses,
    toggleWishlist,
    toggleMenu,
    isAuthenticated,
    isInWishlist,
  }
}
