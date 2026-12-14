// Component giao diện không gian học tập trực tuyến Client cho học viên LingoSphere
'use client'

import { useState, useMemo, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from '@/lib/navigation'
import { FolderDown } from 'lucide-react'
import { AppResult } from '@/components/status/app.result'
import { CourseWorkspaceHeader } from '@/features/courses/components/course.workspace.header'
import { CourseRatingModal } from '@/features/courses/components/course.rating.modal'
import { CourseLoadingState } from '@/features/courses/components/course.loading.state'
import { LessonPlayer } from '@/features/courses/components/lesson.player'
import { CourseLockedPlayer } from '@/features/courses/components/course.locked.player'
import { CourseCheckoutModal } from '@/features/courses/components/course.checkout.modal'
import { CoursePlacementPromptModal } from '@/features/courses/components/course.placement.prompt.modal'
import { UpgradeModal } from '@/features/upgrade/components/upgrade.modal'
import { getQueryClient } from '@/config/query.config'
import { courseKeys } from '@/features/courses/keys/course.keys'
import { toast } from '@/store/toast.store'
import { CourseWorkspaceTabs } from '@/features/courses/components/course.workspace.tabs'
import { CourseWorkspaceSidebar } from '@/features/courses/components/course.workspace.sidebar'
import { CourseTestStartPrompt } from '@/features/courses/components/course.test.start.prompt'
import { CourseScheduleBanner } from '@/features/courses/components/course.schedule.banner'
import { CourseScheduleModal } from '@/features/courses/components/course.schedule.modal'
import { CourseLandingView } from '@/features/courses/components/course.landing.view'
import { CourseLandingLoadingState } from '@/features/courses/components/course.landing.loading.state'
import { courseService } from '@/features/courses/services/course.service'
import { courseMiniPlayerStore } from '@/features/courses/store/course.mini.player.store'
import { useCourseWorkspace } from '@/features/courses/hooks/use.course.workspace'
import { getCourseEffectivePrice } from '@/features/courses/helpers/course.workspace.adapter'

export interface CourseDetailClientProps {
  rawParam: string
  courseId: string
  initialIsEnrolled: boolean
}

export function CourseDetailClient({
  courseId,
  initialIsEnrolled,
}: CourseDetailClientProps) {
  const { t, i18n } = useTranslation()
  const isVietnamese = i18n.language === 'vi'
  const navigate = useNavigate()

  const {
    course,
    currentLesson,
    isLoading,
    isError,
    isEnrolled,
    setIsEnrolled,
    expandedChapters,
    activeBottomTab,
    setActiveBottomTab,
    activeSidebarTab,
    setActiveSidebarTab,
    isSidebarOpen,
    setIsSidebarOpen,
    playerCurrentTime,
    setPlayerCurrentTime,
    showRatingModal,
    setShowRatingModal,
    showUpgradeModal,
    setShowUpgradeModal,
    showCourseCheckoutModal,
    setShowCourseCheckoutModal,
    showPlacementPromptModal,
    setShowPlacementPromptModal,
    isAddingToCart,
    progressDetail,
    courseSchedule,
    setCourseSchedule,
    courseLockState,
    refreshCourseProgress,
    lockedChapterIdSet,
    hasNextLesson,
    hasPrevLesson,
    toggleChapter,
    handleSelectLesson,
    handleToggleLessonComplete,
    handleLessonProgress,
    handleNextLesson,
    handlePrevLesson,
    handleLessonDurationChange,
    handleAddNoteAtTimestamp,
    handleDeleteNote,
    handleCreateQnA,
    handleAddQnAAnswer,
    handleUpvoteQnA,
    handleAddReview,
    handleAddToCart,
    handleTakeTest,
    pendingTestStart,
    confirmPendingTestStart,
    cancelPendingTestStart,
    user,
    isAuthenticated,
    isInCart,
  } = useCourseWorkspace(courseId)

  const isVipUser = Boolean(
    user?.is_premium ||
      (user?.subscription_expires_at && new Date(user.subscription_expires_at) > new Date()) ||
      user?.role === 'INSTRUCTOR' ||
      user?.role === 'ADMIN'
  )
  const hasFullAccess = isEnrolled || isVipUser

  const [showScheduleBanner, setShowScheduleBanner] = useState(true)
  const [showScheduleModal, setShowScheduleModal] = useState(false)

  const coursePlaylist = useMemo(() => {
    if (!course?.chapters) return []
    const list: Array<{ id: string; title: string; videoUrl: string; duration?: number; thumbnail?: string; chapterTitle?: string }> = []
    course.chapters.forEach((ch) => {
      ch.lessons.forEach((l) => {
        list.push({
          id: l.id,
          title: l.title,
          videoUrl: l.videoUrl || l.content?.videoUrl || '',
          duration: l.duration,
          thumbnail: course.thumbnail,
          chapterTitle: ch.title,
        })
      })
    })
    return list
  }, [course])

  useEffect(() => {
    if (!currentLesson?.id || coursePlaylist.length === 0) return
    const miniState = courseMiniPlayerStore.getState()
    if (miniState.isOpen && miniState.courseId === courseId) {
      const idx = coursePlaylist.findIndex((item) => item.id === currentLesson.id)
      if (idx >= 0) {
        miniState.updatePlayback({
          playlist: coursePlaylist,
          currentLessonIndex: idx,
          hasNextLesson: idx < coursePlaylist.length - 1,
          hasPrevLesson: idx > 0,
          lesson: currentLesson,
          effectiveVideoUrl: currentLesson.videoUrl || currentLesson.content?.videoUrl || '',
          duration: currentLesson.duration || miniState.duration,
        })
      }
    }
  }, [currentLesson, coursePlaylist, courseId])

  const handleBack = () => {
    courseMiniPlayerStore.getState().setIsPlaying(false)
    navigate(hasFullAccess ? '/courses?tab=my-courses' : '/courses')
  }

  const handleInitiateEnrollOrBuy = () => {
    if (!isAuthenticated) {
      toast.warning(
        isVietnamese
          ? 'Vui lòng đăng nhập để đăng ký hoặc mua khóa học.'
          : 'Please log in to purchase or enroll in this course.',
        isVietnamese ? 'Yêu cầu đăng nhập' : 'Authentication required'
      )
      return
    }

    const hasPlacementScore = Boolean(
      (user?.placement_test_score && Number(user.placement_test_score) > 0) ||
      (user?.current_estimated_score && Number(user.current_estimated_score) > 0) ||
      (user?.target_toeic_score && Number(user.target_toeic_score) > 0) ||
      user?.placement_tested_at
    )

    if (!hasPlacementScore) {
      setShowPlacementPromptModal(true)
    } else {
      setShowCourseCheckoutModal(true)
    }
  }

  if (isLoading) {
    if (hasFullAccess || (isAuthenticated && initialIsEnrolled)) {
      return <CourseLoadingState onBack={handleBack} />
    }
    return <CourseLandingLoadingState />
  }

  if (isError || !course) {
    return (
      <div className="min-h-[calc(100vh-72px)] bg-surface-secondary text-text-primary flex flex-col items-center justify-center p-4 antialiased">
        <AppResult
          status="404"
          title="404"
          subTitle={isVietnamese ? 'Khóa học bạn yêu cầu không tồn tại hoặc đã ngừng xuất bản trên hệ thống.' : 'The requested course does not exist or has been unpublished.'}
          onBack={handleBack}
          backText={isVietnamese ? 'Quay lại danh sách khóa học' : 'Back to courses'}
        />
      </div>
    )
  }

  if (!hasFullAccess) {
    return (
      <>
        <CourseLandingView
          course={course}
          onEnrollOrBuy={handleInitiateEnrollOrBuy}
          onAddToCart={handleAddToCart}
          isInCart={isInCart(course.id)}
          isAddingToCart={isAddingToCart}
          isAuthenticated={isAuthenticated}
        />

        {showRatingModal && (
          <CourseRatingModal
            courseTitle={course.title}
            onClose={() => setShowRatingModal(false)}
            onSubmit={handleAddReview}
          />
        )}

        {showUpgradeModal && (
          <UpgradeModal
            open={showUpgradeModal}
            onOpenChange={setShowUpgradeModal}
          />
        )}

        {showCourseCheckoutModal && course && (
          <CourseCheckoutModal
            open={showCourseCheckoutModal}
            onOpenChange={setShowCourseCheckoutModal}
            courses={[
              {
                id: course.id,
                title: course.title,
                price: getCourseEffectivePrice(course),
                thumbnail: course.thumbnail,
              },
            ]}
            onSuccess={() => {
              setIsEnrolled(true)
              getQueryClient().invalidateQueries({ queryKey: courseKeys.enrollments() })
              toast.success(t('courses.unlockSuccess'), isVietnamese ? 'Đã mở khóa' : 'Unlocked')
              setShowScheduleModal(true)
            }}
          />
        )}

        {showPlacementPromptModal && (
          <CoursePlacementPromptModal
            open={showPlacementPromptModal}
            onOpenChange={setShowPlacementPromptModal}
            onProceedPurchase={() => setShowCourseCheckoutModal(true)}
            courseTitle={course?.title}
            courseCategory={course?.category}
            courseSkills={course?.skills}
            courseTargetScore={course?.target_score}
          />
        )}
      </>
    )
  }

  if (!currentLesson) {
    return <CourseLoadingState onBack={handleBack} />
  }

  return (
    <div className="flex min-h-[calc(100dvh-72px)] min-w-0 flex-col bg-surface-subtle/40 text-text-primary antialiased lg:h-[calc(100dvh-72px)] lg:overflow-hidden">
      <CourseWorkspaceHeader
        courseTitle={course.title}
        onBack={handleBack}
        onOpenRating={() => {
          const alreadyReviewed = Boolean(
            user?.user_id &&
              (course.reviews || []).some((r) => r.userId && String(r.userId) === String(user.user_id))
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
          setShowRatingModal(true)
        }}
        isSidebarOpen={isSidebarOpen}
        onToggleSidebar={() => setIsSidebarOpen((prev) => !prev)}
      />

      <div className="relative flex min-h-0 w-full flex-1 flex-col lg:flex-row lg:overflow-hidden">
        <div className="min-h-0 min-w-0 flex-1 scroll-smooth lg:overflow-y-auto">
          {hasFullAccess || Boolean(currentLesson?.is_free_preview || currentLesson?.is_preview) ? (
            <div className="flex flex-col">
              {!hasFullAccess && Boolean(currentLesson?.is_free_preview || currentLesson?.is_preview) && (
                <div className="bg-gradient-to-r from-indigo-600 via-blue-600 to-indigo-600 text-white px-4 py-2 text-xs font-bold flex flex-wrap items-center justify-between gap-2 shadow-md">
                  <div className="flex items-center gap-2">
                    <span className="text-sm">✨</span>
                    <span>{t('courses.trialBanner', { title: currentLesson?.title })}</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleInitiateEnrollOrBuy}
                    className="px-3 py-1 rounded-lg bg-white dark:bg-slate-900 text-indigo-800 dark:text-indigo-300 hover:bg-indigo-50 dark:hover:bg-slate-800 text-[11px] font-extrabold shadow-xs transition-all cursor-pointer"
                  >
                    {t('courses.buyToUnlockAll')}
                  </button>
                </div>
              )}
              <div className="px-3 pt-3 sm:px-6 sm:pt-5">
                <LessonPlayer
                  lesson={currentLesson}
                  courseId={course.id}
                  courseTitle={course.title}
                  courseThumbnail={course.thumbnail}
                  isTrial={!hasFullAccess}
                  activeTab={activeBottomTab}
                  activeSidebarTab={activeSidebarTab}
                  playlist={coursePlaylist}
                  onOpenCheckout={handleInitiateEnrollOrBuy}
                  onProgress={handleLessonProgress}
                  onTimeUpdate={(t) => setPlayerCurrentTime(t)}
                  onNextLesson={handleNextLesson}
                  onPrevLesson={handlePrevLesson}
                  hasNextLesson={hasNextLesson}
                  hasPrevLesson={hasPrevLesson}
                  onAddNoteAtTimestamp={handleAddNoteAtTimestamp}
                  onDurationChange={handleLessonDurationChange}
                />
              </div>
              <div className="mx-3 mt-3 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border/80 bg-card p-4 shadow-sm sm:mx-6 sm:p-5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="inline-flex shrink-0 items-center rounded-lg bg-indigo-50 px-2.5 py-1 text-[11px] font-black text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                    {isVietnamese ? 'Bài' : 'Lesson'} {currentLesson.order || 1}
                  </span>
                  <span className="line-clamp-2 text-sm font-bold leading-relaxed text-text-primary sm:text-base">
                    {currentLesson.title}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSidebarTab('documents')
                      setIsSidebarOpen(true)
                    }}
                    className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-border/90 bg-card px-3.5 text-xs font-bold text-text-secondary shadow-2xs transition hover:border-indigo-300 hover:bg-surface-subtle hover:text-text-primary cursor-pointer"
                  >
                    <FolderDown size={13} className="text-indigo-600 dark:text-indigo-400" />
                    <span>{t('courses.documents')}</span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <CourseLockedPlayer
              course={course}
              currentLesson={currentLesson}
              isAuthenticated={isAuthenticated}
              isAlreadyInCart={isInCart(course.id)}
              isAddingToCart={isAddingToCart}
              onBuyNow={handleInitiateEnrollOrBuy}
              onAddToCart={handleAddToCart}
              onGoToCart={() => navigate('/cart')}
              onOpenUpgrade={() => setShowUpgradeModal(true)}
              onOpenAuth={() => window.dispatchEvent(new CustomEvent('lingosphere:open-auth-modal'))}
            />
          )}

          {hasFullAccess && (showScheduleBanner || courseLockState?.is_locked) && (
            <div className="mx-auto w-full max-w-[1440px] px-4 pt-5 sm:px-6">
              <CourseScheduleBanner
                schedule={courseSchedule}
                lockState={courseLockState}
                onOpenModal={() => setShowScheduleModal(true)}
                onDismiss={() => setShowScheduleBanner(false)}
                onCancelSchedule={
                  courseSchedule?.is_reminder_enabled
                    ? async () => {
                        try {
                          await courseService.updateCourseSchedule(course.id, { is_reminder_enabled: false })
                          setCourseSchedule((prev) => (prev ? { ...prev, is_reminder_enabled: false } : null))
                          toast.info(t('courses.cancelReminderSuccess'), isVietnamese ? 'Đã hủy lịch' : 'Cancelled')
                        } catch {
                          toast.error(t('courses.cancelReminderError'), isVietnamese ? 'Lỗi' : 'Error')
                        }
                      }
                    : undefined
                }
                onRetest={() => {
                  const retestOrder =
                    courseLockState?.retest_chapter_order || ((courseLockState?.locked_chapter_order || 2) - 1)
                  const retestChapter = course.chapters.find(
                    (ch, idx) => Number(ch.order || idx + 1) === retestOrder
                  )
                  const targetModId = courseLockState?.retest_module_id || retestChapter?.id
                  const targetChapter =
                    course.chapters.find((ch) => String(ch.id) === String(targetModId)) || retestChapter
                  if (targetChapter) {
                    handleTakeTest(targetChapter, 'challenge', true)
                  } else {
                    navigate(`/course/${course.id}/exam?type=challenge&chapterId=${targetModId || ''}&retry=true`)
                  }
                }}
              />
            </div>
          )}

          <CourseWorkspaceTabs
            course={course}
            currentLesson={currentLesson}
            activeTab={activeBottomTab}
            isEnrolled={hasFullAccess}
            isAuthenticated={isAuthenticated}
            currentUserId={user?.user_id}
            currentUserRole={user?.role}
            playerCurrentTime={playerCurrentTime}
            onTabChange={setActiveBottomTab}
            onInitiateEnrollOrBuy={handleInitiateEnrollOrBuy}
            onCreateQnA={handleCreateQnA}
            onAddQnAAnswer={handleAddQnAAnswer}
            onUpvoteQnA={handleUpvoteQnA}
            onAddNote={handleAddNoteAtTimestamp}
            onDeleteNote={handleDeleteNote}
            onAddReview={handleAddReview}
          />
        </div>

        <CourseWorkspaceSidebar
          isOpen={isSidebarOpen}
          course={course}
          currentLesson={currentLesson}
          activeTab={activeSidebarTab}
          expandedChapters={expandedChapters}
          isEnrolled={hasFullAccess}
          lockedChapterIds={lockedChapterIdSet}
          progressDetail={progressDetail}
          onTabChange={setActiveSidebarTab}
          onCloseSidebar={() => setIsSidebarOpen(false)}
          onToggleChapter={toggleChapter}
          onSelectLesson={handleSelectLesson}
          onToggleLessonComplete={handleToggleLessonComplete}
          onTakeTest={handleTakeTest}
        />
      </div>

      <CourseTestStartPrompt
        course={course}
        pending={pendingTestStart}
        onCancel={cancelPendingTestStart}
        onConfirm={confirmPendingTestStart}
      />

      {showRatingModal && (
        <CourseRatingModal
          courseTitle={course.title}
          onClose={() => setShowRatingModal(false)}
          onSubmit={handleAddReview}
        />
      )}

      {showUpgradeModal && (
        <UpgradeModal
          open={showUpgradeModal}
          onOpenChange={setShowUpgradeModal}
        />
      )}

      {showCourseCheckoutModal && course && (
        <CourseCheckoutModal
          open={showCourseCheckoutModal}
          onOpenChange={setShowCourseCheckoutModal}
          courses={[
            {
              id: course.id,
              title: course.title,
              price: getCourseEffectivePrice(course),
              thumbnail: course.thumbnail,
            },
          ]}
          onSuccess={() => {
            setIsEnrolled(true)
            getQueryClient().invalidateQueries({ queryKey: courseKeys.enrollments() })
            toast.success(t('courses.unlockSuccess'), isVietnamese ? 'Đã mở khóa' : 'Unlocked')
            setShowScheduleModal(true)
          }}
        />
      )}

      {showPlacementPromptModal && (
        <CoursePlacementPromptModal
          open={showPlacementPromptModal}
          onOpenChange={setShowPlacementPromptModal}
          onProceedPurchase={() => setShowCourseCheckoutModal(true)}
          courseTitle={course?.title}
          courseCategory={course?.category}
          courseSkills={course?.skills}
          courseTargetScore={course?.target_score}
        />
      )}

      {showScheduleModal && course && (
        <CourseScheduleModal
          courseId={course.id}
          courseTitle={course.title}
          initialSchedule={courseSchedule}
          onClose={() => setShowScheduleModal(false)}
          onSaved={(newSched) => {
            setCourseSchedule((prev) => ({
              is_reminder_enabled: true,
              reminder_time: newSched.reminder_time || prev?.reminder_time || '20:00',
              reminder_days: newSched.reminder_days || prev?.reminder_days || ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'],
              study_duration_minutes: newSched.study_duration_minutes || prev?.study_duration_minutes || 30,
              is_email_notification_enabled: newSched.is_email_notification_enabled ?? true,
            }))
            refreshCourseProgress()
          }}
          onCancelled={() => {
            setCourseSchedule((prev) => (prev ? { ...prev, is_reminder_enabled: false } : null))
            refreshCourseProgress()
          }}
        />
      )}
    </div>
  )
}
