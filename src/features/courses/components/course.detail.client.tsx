// Component giao diện không gian học tập trực tuyến Client cho học viên LingoSphere
'use client'

import { useState, useCallback, useMemo, useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from '@/lib/navigation'
import { ExternalLink, FileText, FolderDown, HelpCircle, Lock } from 'lucide-react'
import { AppResult } from '@/components/status/app.result'
import { CourseWorkspaceHeader } from '@/features/courses/components/course.workspace.header'
import { CourseRatingModal } from '@/features/courses/components/course.rating.modal'
import { CourseLoadingState } from '@/features/courses/components/course.loading.state'
import { LessonPlayer } from '@/features/courses/components/lesson.player'
import { CourseLockedPlayer } from '@/features/courses/components/course.locked.player'
import { CourseCheckoutModal } from '@/features/courses/components/course.checkout.modal'
import { CoursePlacementPromptModal } from '@/features/courses/components/course.placement.prompt.modal'
import { LessonPracticeQuizModal } from '@/features/courses/components/lesson.practice.quiz.modal'
import { UpgradeModal } from '@/features/upgrade/components/upgrade.modal'
import { getQueryClient } from '@/config/query.config'
import { courseKeys } from '@/features/courses/keys/course.keys'
import { toast } from '@/store/toast.store'
import { CourseWorkspaceTabs } from '@/features/courses/components/course.workspace.tabs'
import { CourseWorkspaceSidebar } from '@/features/courses/components/course.workspace.sidebar'
import { CourseScheduleBanner } from '@/features/courses/components/course.schedule.banner'
import { CourseScheduleModal } from '@/features/courses/components/course.schedule.modal'
import { CourseLandingView } from '@/features/courses/components/course.landing.view'
import { CourseLandingLoadingState } from '@/features/courses/components/course.landing.loading.state'
import { LandingFooter } from '@/features/landing/components/landing.footer'
import { landingLocales } from '@/features/landing/components/landing.locales'
import { courseService } from '@/features/courses/services/course.service'
import { courseMiniPlayerStore } from '@/features/courses/store/course.mini.player.store'
import { useCourseWorkspace } from '@/features/courses/hooks/use.course.workspace'
import { getCourseEffectivePrice } from '@/features/courses/helpers/course.workspace.adapter'
import type { Chapter, Lesson } from '@/features/courses/types/course'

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
  const [showPracticeModal, setShowPracticeModal] = useState(false)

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

  const handleOpenPracticeQuiz = useCallback(
    (chapter?: Chapter, lesson?: Lesson) => {
      const targetLesson = lesson || currentLesson
      const targetChapter =
        chapter || course?.chapters.find((ch) => ch.lessons.some((l) => l.id === targetLesson?.id))
      const isLocked =
        (targetChapter && lockedChapterIdSet.has(targetChapter.id)) ||
        (!hasFullAccess && !Boolean(targetLesson?.is_free_preview || targetLesson?.is_preview))

      if (isLocked) {
        toast.warning(
          targetChapter && lockedChapterIdSet.has(targetChapter.id)
            ? 'Chương này đang bị khóa! Vui lòng vượt qua bài kiểm tra của chương trước để mở khóa bài luyện tập.'
            : 'Vui lòng đăng ký khóa học để làm bài luyện tập!',
          'Chương đang khóa'
        )
        return
      }

      if (chapter && lesson) {
        handleSelectLesson(chapter, lesson)
      }
      setActiveBottomTab('quiz')
      setShowPracticeModal(true)
    },
    [handleSelectLesson, setActiveBottomTab, currentLesson, course, lockedChapterIdSet, hasFullAccess]
  )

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
    <div className="min-h-[calc(100vh-72px)] bg-background text-text-primary flex flex-col antialiased">
      <CourseWorkspaceHeader
        courseTitle={course.title}
        onBack={handleBack}
        onOpenRating={() => setShowRatingModal(true)}
        isSidebarOpen={isSidebarOpen}
        onToggleSidebar={() => setIsSidebarOpen((prev) => !prev)}
      />

      <div className="flex-1 flex flex-col lg:flex-row w-full overflow-hidden relative">
        <div className="flex-1 flex flex-col overflow-y-auto scroll-smooth lg:max-h-[calc(100vh-7.5rem)] transition-all duration-300">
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
              <div className="bg-surface border-b border-border/80 px-4 sm:px-6 lg:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="text-xs font-bold text-text-secondary truncate">
                    {isVietnamese ? 'Bài' : 'Lesson'} {currentLesson.order || 1}: <strong className="text-text-primary">{currentLesson.title}</strong>
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {(() => {
                    const currentChapter = course?.chapters.find((ch) =>
                      ch.lessons.some((l) => l.id === currentLesson.id)
                    )
                    const isCurrentChapterLocked = currentChapter
                      ? lockedChapterIdSet.has(currentChapter.id)
                      : false
                    const isCurrentLessonLocked =
                      isCurrentChapterLocked ||
                      (!isEnrolled &&
                        !Boolean(currentLesson.is_free_preview || currentLesson.is_preview))

                    return (
                      <>
                        {currentLesson.theory_file_url &&
                          (isCurrentLessonLocked ? (
                            <span
                              onClick={() => {
                                toast.warning(
                                  isCurrentChapterLocked
                                    ? 'Chương này đang bị khóa! Vui lòng hoàn thành bài test của chương trước để mở khóa tài liệu lý thuyết.'
                                    : 'Vui lòng đăng ký khóa học để xem tài liệu lý thuyết!',
                                  'Chương đang khóa'
                                )
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-200/80 dark:bg-slate-800 text-text-tertiary text-xs font-bold border border-border/50 cursor-not-allowed opacity-70 shadow-2xs"
                              title="Tài liệu lý thuyết bị khóa"
                            >
                              <Lock size={13} className="text-text-tertiary" />
                              <span>{t('courses.theoryPdf')}</span>
                            </span>
                          ) : (
                            <a
                              href={currentLesson.theory_file_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-500/10 hover:bg-blue-500/20 text-blue-700 dark:text-blue-300 text-xs font-bold border border-blue-500/30 transition-all cursor-pointer shadow-2xs"
                              title={
                                currentLesson.theory_file_name ||
                                (isVietnamese
                                  ? 'Xem file đề lý thuyết của bài học'
                                  : 'View lesson theory file')
                              }
                            >
                              <FileText size={13} className="text-blue-600 dark:text-blue-400" />
                              <span>{t('courses.theoryPdf')}</span>
                              <ExternalLink size={11} className="opacity-70" />
                            </a>
                          ))}

                        {Array.isArray(currentLesson.questions) &&
                          currentLesson.questions.length > 0 &&
                          (isCurrentLessonLocked ? (
                            <span
                              onClick={() => {
                                toast.warning(
                                  isCurrentChapterLocked
                                    ? 'Chương này đang bị khóa! Vui lòng hoàn thành bài test của chương trước để mở khóa bài luyện tập.'
                                    : 'Vui lòng đăng ký khóa học để làm bài luyện tập!',
                                  'Chương đang khóa'
                                )
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-200/80 dark:bg-slate-800 text-text-tertiary text-xs font-bold border border-border/50 cursor-not-allowed opacity-70 shadow-2xs"
                              title="Bài luyện tập bị khóa"
                            >
                              <Lock size={13} className="text-text-tertiary" />
                              <span>
                                {t('courses.practiceQuizCount', {
                                  count: currentLesson.questions.length,
                                })}
                              </span>
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleOpenPracticeQuiz()}
                              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-2xs border ${
                                activeBottomTab === 'quiz'
                                  ? 'bg-indigo-600 text-white border-indigo-600'
                                  : 'bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 border-indigo-500/30'
                              }`}
                            >
                              <HelpCircle
                                size={13}
                                className={
                                  activeBottomTab === 'quiz'
                                    ? 'text-white'
                                    : 'text-indigo-600 dark:text-indigo-400'
                                }
                              />
                              <span>
                                {t('courses.practiceQuizCount', {
                                  count: currentLesson.questions.length,
                                })}
                              </span>
                            </button>
                          ))}
                      </>
                    )
                  })()}

                  <button
                    type="button"
                    onClick={() => {
                      setActiveSidebarTab('documents')
                      setIsSidebarOpen(true)
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-surface-subtle hover:bg-surface-hover text-text-secondary hover:text-text-primary text-xs font-bold border border-border transition-all cursor-pointer shadow-2xs"
                  >
                    <FolderDown size={13} className="text-primary" />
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
            <div className="px-4 sm:px-6 lg:px-8 pt-4 w-full max-w-7xl">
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
                  navigate(`/course/${course.id}/exam?type=challenge&chapterId=${targetModId || ''}&retry=true`)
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
            progressDetail={progressDetail}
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
          onOpenPracticeQuiz={(chapter, lesson) => {
            handleOpenPracticeQuiz(chapter, lesson)
          }}
        />
      </div>

      <LandingFooter t={landingLocales[isVietnamese ? 'vi' : 'en']} />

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

      {showPracticeModal && currentLesson && (
        <LessonPracticeQuizModal
          open={showPracticeModal}
          onClose={() => setShowPracticeModal(false)}
          lesson={currentLesson}
        />
      )}
    </div>
  )
}
