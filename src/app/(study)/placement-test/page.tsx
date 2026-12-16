// Trang danh sách đề thi đánh giá năng lực đầu vào và quản lý trình độ học viên.
'use client'

import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from '@/lib/navigation'
import {
  Headphones,
  BookOpen,
  Mic,
  Sparkles,
  HelpCircle,
  Award,
  FileEdit,
  Target,
} from 'lucide-react'
import { Button } from '@/components/button'
import { TabIndicator, TabPanelContent } from '@/components/motion/tab.transition'
import { useActivePlacementExamsQuery } from '@/features/toeic/hooks/use.toeic.query'
import type { BackendToeicExam } from '@/features/toeic/services/exam.service'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { toast } from '@/store/toast.store'
import { UserScoreEditModal } from '@/features/user/components/user.score.edit.modal'
import { getUserScoreLevelInfo } from '@/features/user/utils/user.score.utils'
import { userService } from '@/features/user/services/user.service'
import { formatDate } from '@/lib/format'
import { PlacementExamCard } from '@/features/toeic/components/placement.exam.card'
import { TestRunnerStartConfirmModal } from '@/features/courses/components/test.runner.confirm.modal'

export default function PlacementTestPage() {
  const { i18n } = useTranslation()
  const navigate = useNavigate()
  const isVietnamese = i18n.language === 'vi'
  const user = useAuthStore((s) => s.user)
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)

  const [showEditScoreModal, setShowEditScoreModal] = useState(false)
  const [pendingConfirmExam, setPendingConfirmExam] = useState<BackendToeicExam | null>(null)
  const [isEnteringExam, setIsEnteringExam] = useState(false)
  const [selectedTab, setSelectedTab] = useState<'2SKILLS' | '4SKILLS' | null>(null)
  const activeTab: '2SKILLS' | '4SKILLS' =
    selectedTab ?? (user?.placement_skills_type === '4SKILLS' ? '4SKILLS' : '2SKILLS')

  const { data: rawExams = [], isLoading, refetch: refetchPlacementExams } = useActivePlacementExamsQuery()

  const placementExams = (Array.isArray(rawExams) ? rawExams : []).filter(
    (e: BackendToeicExam) => e.is_published !== false
  )

  const listening2K = typeof user?.placement_2skills_listening_score === 'number'
    ? user.placement_2skills_listening_score
    : (user?.placement_skills_type !== '4SKILLS' && typeof user?.placement_listening_score === 'number')
    ? user.placement_listening_score
    : (user?.placement_listening_score ?? 0)

  const reading2K = typeof user?.placement_2skills_reading_score === 'number'
    ? user.placement_2skills_reading_score
    : (user?.placement_skills_type !== '4SKILLS' && typeof user?.placement_reading_score === 'number')
    ? user.placement_reading_score
    : (user?.placement_reading_score ?? 0)

  const explicitScore2K = typeof user?.placement_2skills_test_score === 'number' && user.placement_2skills_test_score > 0
    ? user.placement_2skills_test_score
    : (user?.placement_skills_type !== '4SKILLS' && typeof user?.placement_test_score === 'number' && user.placement_test_score > 0)
    ? user.placement_test_score
    : 0

  const score2K =
    listening2K + reading2K > 0
      ? Math.min(990, listening2K + reading2K)
      : Math.min(990, Math.max(0, explicitScore2K))

  const rawTarget2K = typeof user?.target_toeic_2skills_score === 'number' && user.target_toeic_2skills_score > 0
    ? user.target_toeic_2skills_score
    : (user?.placement_skills_type !== '4SKILLS' && typeof user?.target_toeic_score === 'number' && user.target_toeic_score > 0)
    ? user.target_toeic_score
    : 0
  const target2K = Math.min(990, Math.max(0, rawTarget2K))

  const hasTested2K = Boolean(
    score2K > 0 ||
    user?.placement_2skills_test_score != null ||
    (user?.placement_skills_type !== '4SKILLS' && user?.placement_tested_at)
  )
  const levelInfo2K = getUserScoreLevelInfo(score2K, hasTested2K, 990)

  const listening4K = typeof user?.placement_4skills_listening_score === 'number'
    ? user.placement_4skills_listening_score
    : (user?.placement_skills_type === '4SKILLS' && typeof user?.placement_listening_score === 'number')
    ? user.placement_listening_score
    : (user?.placement_listening_score ?? 0)

  const reading4K = typeof user?.placement_4skills_reading_score === 'number'
    ? user.placement_4skills_reading_score
    : (user?.placement_skills_type === '4SKILLS' && typeof user?.placement_reading_score === 'number')
    ? user.placement_reading_score
    : (user?.placement_reading_score ?? 0)

  const speaking4K = typeof user?.placement_4skills_speaking_score === 'number'
    ? user.placement_4skills_speaking_score
    : (user?.placement_speaking_score ?? 0)

  const writing4K = typeof user?.placement_4skills_writing_score === 'number'
    ? user.placement_4skills_writing_score
    : (user?.placement_writing_score ?? 0)

  const explicitScore4K = typeof user?.placement_4skills_test_score === 'number' && user.placement_4skills_test_score > 0
    ? user.placement_4skills_test_score
    : (user?.placement_skills_type === '4SKILLS' && typeof user?.placement_test_score === 'number' && user.placement_test_score > 0)
    ? user.placement_test_score
    : 0

  const lrTotal4K =
    listening4K + reading4K > 0
      ? Math.min(990, listening4K + reading4K)
      : Math.min(990, Math.max(0, explicitScore4K))

  const swTotal4K = Math.min(400, Math.max(0, speaking4K + writing4K))

  const rawTarget4K = typeof user?.target_toeic_4skills_score === 'number' && user.target_toeic_4skills_score > 0
    ? user.target_toeic_4skills_score
    : (user?.placement_skills_type === '4SKILLS' && typeof user?.target_toeic_score === 'number' && user.target_toeic_score > 0)
    ? user.target_toeic_score
    : 0
  const target4K = Math.min(990, Math.max(0, rawTarget4K))
  // Mục tiêu Nói & Viết (thang 4 kỹ năng, tối đa 400)
  const targetSw4K = Math.min(400, Math.max(0, Number(user?.target_toeic_4skills_sw_score) || 0))

  const hasTested4K = Boolean(
    lrTotal4K > 0 ||
    swTotal4K > 0 ||
    user?.placement_4skills_test_score != null ||
    (user?.placement_skills_type === '4SKILLS' && user?.placement_tested_at)
  )
  const levelInfo4K = getUserScoreLevelInfo(lrTotal4K, hasTested4K, 990)

  const is4Skills = activeTab === '4SKILLS'
  const currentLrScore = is4Skills ? lrTotal4K : score2K
  const currentHasTested = is4Skills ? hasTested4K : hasTested2K
  const currentLevelInfo = is4Skills ? levelInfo4K : levelInfo2K
  const currentListening = is4Skills ? listening4K : listening2K
  const currentReading = is4Skills ? reading4K : reading2K
  const currentSpeaking = speaking4K
  const currentWriting = writing4K
  const currentTargetScore = is4Skills ? target4K : target2K

  const handleTabChange = async (tab: '2SKILLS' | '4SKILLS') => {
    setSelectedTab(tab)
    if (isAuthenticated) {
      try {
        const updated = await userService.updateProfile({
          placement_skills_type: tab,
        })
        const { user: curUser, setUser } = useAuthStore.getState()
        if (curUser) {
          setUser({
            ...curUser,
            placement_skills_type: tab,
            ...(updated || {}),
          })
        }
      } catch {
      }
    }
  }

  const handleStartExam = async (examId: string) => {
    if (!isAuthenticated) {
      toast.info(
        isVietnamese
          ? 'Vui lòng đăng nhập để bắt đầu làm bài thi đánh giá năng lực đầu vào'
          : 'Please log in to start your entrance placement exam'
      )
      navigate(`/login?returnUrl=/toeic/exam/${examId}`)
      return
    }
    const refreshed = await refetchPlacementExams()
    const freshList = Array.isArray(refreshed.data) ? refreshed.data : placementExams
    const targetExam = freshList.find((item) => item._id === examId) || placementExams.find((item) => item._id === examId)
    if (!targetExam) {
      navigate(`/toeic/exam/${examId}`)
      return
    }
    if (targetExam.is_being_edited) {
      toast.warning(
        isVietnamese
          ? 'Bài thi này chưa sẵn sàng vì đang được chỉnh sửa bởi quản trị viên.'
          : 'This exam is not ready because it is currently being edited by an administrator.'
      )
      return
    }
    setPendingConfirmExam(targetExam)
  }

  const pendingExamIs4Skills = Boolean(
    pendingConfirmExam &&
      (pendingConfirmExam.skills_enabled === 'ALL' ||
        pendingConfirmExam.skills_enabled === 'LRSW' ||
        pendingConfirmExam.placement_type === '4SKILLS' ||
        pendingConfirmExam.code?.includes('4skills'))
  )

  const handleConfirmStartExam = () => {
    if (!pendingConfirmExam || isEnteringExam) return
    const latestExam = placementExams.find((item) => item._id === pendingConfirmExam._id) || pendingConfirmExam
    if (latestExam.is_being_edited) {
      setPendingConfirmExam(null)
      toast.warning(
        isVietnamese
          ? 'Bài thi này chưa sẵn sàng vì đang được chỉnh sửa bởi quản trị viên.'
          : 'This exam is not ready because it is currently being edited by an administrator.'
      )
      return
    }
    const targetExamId = latestExam._id
    setIsEnteringExam(true)
    navigate(`/toeic/exam/${targetExamId}?autostart=1`)
  }

  return (
    <>
      <main className="w-full px-4 py-5 sm:px-6 sm:py-7 lg:px-8 space-y-6">
        <h1 className="sr-only">
          {isVietnamese ? 'Đề thi đánh giá năng lực' : 'Placement Test'}
        </h1>

        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white p-5 sm:p-7 border border-indigo-500/30 shadow-xl shadow-indigo-950/20">
          <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-4 max-w-2xl">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black bg-indigo-500/20 text-indigo-300 border border-indigo-400/30">
                  <Sparkles size={14} className="text-amber-400" />
                  <span>{isVietnamese ? 'Hồ Sơ Năng Lực Baseline' : 'Baseline Profile'}</span>
                </span>
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border ${currentLevelInfo.badgeColor}`}
                >
                  <Award size={13} />
                  <span>{currentLevelInfo.name}</span>
                </span>
              </div>

              <div role="tablist" aria-label={isVietnamese ? 'Chọn chuẩn điểm TOEIC' : 'TOEIC score track'} className="inline-flex gap-1.5 rounded-2xl border border-white/10 bg-black/40 p-1 backdrop-blur-md">
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === '2SKILLS'}
                  onClick={() => handleTabChange('2SKILLS')}
                  className={`relative flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-colors duration-150 sm:text-sm cursor-pointer ${
                    activeTab === '2SKILLS'
                      ? 'text-white'
                      : 'text-indigo-100/70 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {activeTab === '2SKILLS' && (
                    <TabIndicator
                      layoutId="placement-skills-tab"
                      className="bg-indigo-500 shadow-lg shadow-indigo-950/50 ring-1 ring-indigo-300/40"
                    />
                  )}
                  <span className="relative z-10 inline-flex items-center gap-2">
                    <BookOpen size={15} />
                    <span>{isVietnamese ? 'Điểm 2 kỹ năng' : '2 Skills Score'}</span>
                    <span
                      className={`rounded-lg px-2 py-0.5 text-[11px] font-black ${
                        activeTab === '2SKILLS'
                          ? 'bg-black/25 text-white'
                          : 'bg-white/10 text-indigo-200'
                      }`}
                    >
                      {score2K > 0 ? `L&R ${score2K}/990` : '990'}
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === '4SKILLS'}
                  onClick={() => handleTabChange('4SKILLS')}
                  className={`relative flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-colors duration-150 sm:text-sm cursor-pointer ${
                    activeTab === '4SKILLS'
                      ? 'text-white'
                      : 'text-indigo-100/70 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  {activeTab === '4SKILLS' && (
                    <TabIndicator
                      layoutId="placement-skills-tab"
                      className="bg-indigo-500 shadow-lg shadow-indigo-950/50 ring-1 ring-indigo-300/40"
                    />
                  )}
                  <span className="relative z-10 inline-flex items-center gap-2">
                    <Mic size={15} />
                    <span>{isVietnamese ? 'Điểm 4 kỹ năng' : '4 Skills Score'}</span>
                    <span
                      className={`rounded-lg px-2 py-0.5 text-[11px] font-black ${
                        activeTab === '4SKILLS'
                          ? 'bg-black/25 text-white'
                          : 'bg-white/10 text-indigo-200'
                      }`}
                    >
                      {hasTested4K && (lrTotal4K > 0 || swTotal4K > 0)
                        ? `${lrTotal4K}/990 + ${swTotal4K}/400`
                        : '990 + 400'}
                    </span>
                  </span>
                </button>
              </div>

              <TabPanelContent activeKey={activeTab} className="space-y-4">
                <div>
                  <h3 className="text-lg sm:text-2xl font-black text-white tracking-tight">
                    {currentHasTested
                      ? is4Skills
                        ? isVietnamese
                          ? `Trình độ hiện tại: L&R ${lrTotal4K}/990 • S&W ${swTotal4K}/400`
                          : `Current Level: L&R ${lrTotal4K}/990 • S&W ${swTotal4K}/400`
                        : isVietnamese
                          ? `Trình độ hiện tại: L&R ${score2K} / 990 TOEIC`
                          : `Current Level: L&R ${score2K} / 990 TOEIC`
                      : isVietnamese
                      ? activeTab === '2SKILLS'
                        ? 'Bạn chưa có điểm đánh giá TOEIC 2 kỹ năng'
                        : 'Bạn chưa có điểm đánh giá TOEIC 4 kỹ năng'
                      : 'You have not taken this entrance test yet'}
                  </h3>
                  <p className="text-xs sm:text-sm text-indigo-100/90 leading-relaxed mt-1">
                    {currentHasTested
                      ? currentLevelInfo.desc
                      : isVietnamese
                      ? 'Làm bài kiểm tra đầu vào rút gọn miễn phí ngay bên dưới để AI cá nhân hóa lộ trình học và gợi ý khóa học sát nhất với mục tiêu của bạn.'
                      : 'Take a quick free placement test below so our AI can personalize your study roadmap to reach your target band.'}
                  </p>
                </div>

                {currentHasTested && (
                  <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
                    <div className="px-3 py-1.5 rounded-xl bg-white/10 backdrop-blur-sm border border-white/10 flex items-center gap-2">
                      <Headphones size={14} className="text-sky-300" />
                      <span>
                        {isVietnamese ? 'Nghe:' : 'Listening:'}{' '}
                        <strong className="text-white">
                          {currentListening}/495
                        </strong>
                      </span>
                    </div>
                    <div className="px-3 py-1.5 rounded-xl bg-white/10 backdrop-blur-sm border border-white/10 flex items-center gap-2">
                      <BookOpen size={14} className="text-indigo-300" />
                      <span>
                        {isVietnamese ? 'Đọc:' : 'Reading:'}{' '}
                        <strong className="text-white">
                          {currentReading}/495
                        </strong>
                      </span>
                    </div>
                    {is4Skills && (
                      <>
                        <div className="px-3 py-1.5 rounded-xl bg-white/10 backdrop-blur-sm border border-white/10 flex items-center gap-2">
                          <Mic size={14} className="text-blue-300" />
                          <span>
                            {isVietnamese ? 'Nói:' : 'Speaking:'}{' '}
                            <strong className="text-white">
                              {currentSpeaking}/200
                            </strong>
                          </span>
                        </div>
                        <div className="px-3 py-1.5 rounded-xl bg-white/10 backdrop-blur-sm border border-white/10 flex items-center gap-2">
                          <FileEdit size={14} className="text-purple-300" />
                          <span>
                            {isVietnamese ? 'Viết:' : 'Writing:'}{' '}
                            <strong className="text-white">
                              {currentWriting}/200
                            </strong>
                          </span>
                        </div>
                      </>
                    )}
                    {currentTargetScore > 0 && (
                      <div className="px-3 py-1.5 rounded-xl bg-amber-500/20 backdrop-blur-sm border border-amber-400/30 flex items-center gap-2 text-amber-200">
                        <Target size={14} className="text-amber-400" />
                        <span>
                          {isVietnamese ? 'Mục tiêu L&R:' : 'L&R Target:'}{' '}
                          <strong className="text-white">
                            {currentTargetScore} / 990
                          </strong>
                          {is4Skills && targetSw4K > 0 && (
                            <>
                              <span className="mx-1.5 text-amber-300/60">•</span>
                              {isVietnamese ? 'S&W:' : 'S&W:'}{' '}
                              <strong className="text-white">{targetSw4K} / 400</strong>
                            </>
                          )}
                        </span>
                      </div>
                    )}
                    {user?.placement_tested_at && (
                      <span className="text-[11px] text-indigo-300/80">
                        {isVietnamese ? 'Cập nhật:' : 'Updated:'}{' '}
                        {formatDate(user.placement_tested_at, isVietnamese)}
                      </span>
                    )}
                  </div>
                )}
              </TabPanelContent>
            </div>

            <div className="flex flex-col sm:flex-row lg:flex-col gap-2.5 shrink-0">
              <Button
                variant="outline"
                onClick={() => {
                  if (!isAuthenticated) {
                    toast.warning(
                      isVietnamese
                        ? 'Vui lòng đăng nhập để cập nhật điểm trình độ'
                        : 'Please log in to update your score'
                    )
                    return
                  }
                  setShowEditScoreModal(true)
                }}
                className="rounded-xl border-white/20 bg-white/10 hover:bg-white/20 text-white font-bold text-xs px-4 py-2.5 cursor-pointer flex items-center justify-center gap-2 transition-all"
              >
                <FileEdit size={14} />
                <span>{isVietnamese ? 'Nhập điểm thi thật' : 'Enter Official Score'}</span>
              </Button>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-text-primary">
                {isVietnamese
                  ? 'Danh sách đề thi đầu vào hệ thống'
                  : 'System Placement Tests'}
              </h3>
              <p className="text-xs text-text-secondary">
                {isVietnamese
                  ? 'Chọn đề thi kiểm tra đầu vào để bắt đầu đánh giá'
                  : 'Select an entrance test below to start your diagnostic session'}
              </p>
            </div>
            <span className="text-xs font-bold px-2.5 py-1 rounded-xl bg-surface-subtle border border-border text-text-secondary">
              {placementExams.length}{' '}
              {isVietnamese ? 'đề thi sẵn sàng' : 'tests available'}
            </span>
          </div>

          {isLoading ? (
            <div className="grid gap-6 grid-cols-1 xl:grid-cols-2">
              {[1, 2].map((idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border border-border bg-surface p-5 space-y-4 animate-pulse"
                >
                  <div className="h-6 w-28 rounded-full bg-surface-subtle" />
                  <div className="h-5 w-3/4 rounded-md bg-surface-subtle" />
                  <div className="h-12 w-full rounded-md bg-surface-subtle" />
                  <div className="h-10 w-full rounded-xl bg-surface-subtle" />
                </div>
              ))}
            </div>
          ) : placementExams.length === 0 ? (
            <div className="py-16 text-center rounded-2xl border border-border bg-surface p-6 space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center mx-auto">
                <HelpCircle size={24} />
              </div>
              <h4 className="text-sm font-bold text-text-primary">
                {isVietnamese
                  ? 'Hiện tại chưa có đề thi đầu vào nào được xuất bản'
                  : 'No placement tests are currently published'}
              </h4>
              <p className="text-xs text-text-secondary max-w-md mx-auto">
                {isVietnamese
                  ? 'Vui lòng quay lại sau hoặc liên hệ ban quản trị để được hỗ trợ kiểm tra năng lực.'
                  : 'Please check back later or contact administrators for assistance.'}
              </p>
            </div>
          ) : (
            <div className="grid gap-6 grid-cols-1 xl:grid-cols-2">
              {placementExams.map((exam) => (
                <PlacementExamCard
                  key={exam._id}
                  exam={exam}
                  onStartExam={handleStartExam}
                  isVietnamese={isVietnamese}
                />
              ))}
            </div>
          )}
        </div>
      </main>

      {pendingConfirmExam && (
        <TestRunnerStartConfirmModal
          isOpen={Boolean(pendingConfirmExam)}
          title={pendingConfirmExam.title}
          description={pendingConfirmExam.description}
          durationMinutes={
            pendingConfirmExam.duration_minutes || (pendingExamIs4Skills ? 60 : 40)
          }
          totalQuestions={
            pendingConfirmExam.total_questions || (pendingExamIs4Skills ? 60 : 40)
          }
          is4Skills={pendingExamIs4Skills}
          skillsText={
            pendingExamIs4Skills
              ? isVietnamese
                ? '4 Kỹ năng (Nghe, Đọc, Nói, Viết)'
                : '4 Skills (L, R, S, W)'
              : isVietnamese
                ? '2 Kỹ năng (Nghe & Đọc)'
                : '2 Skills (Listening & Reading)'
          }
          isLoading={isEnteringExam}
          onCancel={() => {
            if (!isEnteringExam) setPendingConfirmExam(null)
          }}
          onConfirmStart={handleConfirmStartExam}
        />
      )}

      {showEditScoreModal && (
        <UserScoreEditModal
          open={showEditScoreModal}
          onOpenChange={setShowEditScoreModal}
          currentScores={{
            totalScore: currentLrScore,
            listeningScore: currentListening,
            readingScore: currentReading,
            speakingScore: currentSpeaking,
            writingScore: currentWriting,
            skillsType: activeTab,
            targetScore: currentTargetScore,
            placement_2skills_test_score: user?.placement_2skills_test_score ?? undefined,
            placement_2skills_listening_score: user?.placement_2skills_listening_score ?? undefined,
            placement_2skills_reading_score: user?.placement_2skills_reading_score ?? undefined,
            target_toeic_2skills_score: user?.target_toeic_2skills_score ?? undefined,
            placement_4skills_test_score: user?.placement_4skills_test_score ?? undefined,
            placement_4skills_listening_score: user?.placement_4skills_listening_score ?? undefined,
            placement_4skills_reading_score: user?.placement_4skills_reading_score ?? undefined,
            placement_4skills_speaking_score: user?.placement_4skills_speaking_score ?? undefined,
            placement_4skills_writing_score: user?.placement_4skills_writing_score ?? undefined,
            target_toeic_4skills_score: user?.target_toeic_4skills_score ?? undefined,
          }}
          // Modal đã tự hiện thông báo thành công, không báo lần nữa
          onSuccess={() => setShowEditScoreModal(false)}
        />
      )}
    </>
  )
}

