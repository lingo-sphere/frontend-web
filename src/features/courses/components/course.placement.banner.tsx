// Banner gọn hiển thị điểm số baseline đầu vào hoặc gợi ý làm bài kiểm tra năng lực
'use client'

import { useState, useMemo, useEffect } from 'react'
import { useNavigate } from '@/lib/navigation'
import {
  Sparkles,
  ArrowRight,
  Headphones,
  Mic,
  RotateCcw,
  CheckCircle2,
  Compass,
} from 'lucide-react'
import { Button } from '@/components/button'
import { toast } from '@/store/toast.store'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { UserScoreEditModal } from '@/features/user/components/user.score.edit.modal'
import { useMounted } from '@/hooks/use.mounted'
import { useLanguage } from '@/hooks/use.language'
import { useActivePlacementExamsQuery } from '@/features/toeic/hooks/use.toeic.query'

interface PlacementData {
  lrScore: number
  swScore?: number
  listening?: number
  reading?: number
  speaking?: number
  writing?: number
  skillsType?: '2SKILLS' | '4SKILLS'
  testedAt?: string
}

function resolvePlacementData(
  user: ReturnType<typeof useAuthStore.getState>['user'],
  skillsTypePreference?: '2SKILLS' | '4SKILLS'
): PlacementData | null {
  if (user) {
    const is4 = (skillsTypePreference || user.placement_skills_type) === '4SKILLS'

    const listening = is4
      ? (user.placement_4skills_listening_score ?? (user.placement_skills_type === '4SKILLS' ? user.placement_listening_score : undefined) ?? user.placement_listening_score)
      : (user.placement_2skills_listening_score ?? (user.placement_skills_type !== '4SKILLS' ? user.placement_listening_score : undefined) ?? user.placement_listening_score)

    const reading = is4
      ? (user.placement_4skills_reading_score ?? (user.placement_skills_type === '4SKILLS' ? user.placement_reading_score : undefined) ?? user.placement_reading_score)
      : (user.placement_2skills_reading_score ?? (user.placement_skills_type !== '4SKILLS' ? user.placement_reading_score : undefined) ?? user.placement_reading_score)

    const speaking = is4
      ? (user.placement_4skills_speaking_score ?? user.placement_speaking_score)
      : undefined

    const writing = is4
      ? (user.placement_4skills_writing_score ?? user.placement_writing_score)
      : undefined

    const listeningNum = typeof listening === 'number' ? listening : 0
    const readingNum = typeof reading === 'number' ? reading : 0
    const speakingNum = typeof speaking === 'number' ? speaking : 0
    const writingNum = typeof writing === 'number' ? writing : 0

    const explicitRawScore = is4
      ? (user.placement_4skills_test_score ?? (user.placement_skills_type === '4SKILLS' ? user.placement_test_score : undefined) ?? 0)
      : (user.placement_2skills_test_score ?? (user.placement_skills_type !== '4SKILLS' ? user.placement_test_score : undefined) ?? 0)

    const explicitScoreNum = Number(explicitRawScore) || 0

    const lrScore =
      listeningNum + readingNum > 0
        ? Math.min(990, listeningNum + readingNum)
        : Math.min(990, Math.max(0, explicitScoreNum))

    const swScore = is4 ? Math.min(400, Math.max(0, speakingNum + writingNum)) : 0

    if (lrScore > 0 || swScore > 0) {
      return {
        lrScore,
        swScore: is4 ? swScore : undefined,
        listening: typeof listening === 'number' ? listening : undefined,
        reading: typeof reading === 'number' ? reading : undefined,
        speaking: typeof speaking === 'number' ? speaking : undefined,
        writing: typeof writing === 'number' ? writing : undefined,
        skillsType: is4 ? '4SKILLS' : '2SKILLS',
        testedAt: typeof user.placement_tested_at === 'string' ? user.placement_tested_at : undefined,
      }
    }
  }

  return null
}

export function CoursePlacementBannerSkeleton() {
  return (
    <div className="rounded-2xl bg-slate-900/40 p-3 sm:p-3.5 border border-indigo-500/20 shadow-sm animate-pulse h-14 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <div className="w-8 h-8 rounded-xl bg-indigo-500/20 shrink-0" />
        <div className="space-y-1">
          <div className="h-3.5 w-36 sm:w-48 rounded-md bg-white/10" />
          <div className="h-2.5 w-48 sm:w-80 rounded-md bg-white/10 hidden sm:block" />
        </div>
      </div>
      <div className="hidden sm:flex items-center gap-2">
        <div className="h-8 w-28 rounded-xl bg-indigo-500/20" />
        <div className="h-8 w-28 rounded-xl bg-white/10" />
      </div>
    </div>
  )
}

export function CoursePlacementBanner() {
  const navigate = useNavigate()
  const mounted = useMounted()
  const { isVietnamese: isVi } = useLanguage()
  const { user } = useAuthStore()
  const [showEditScoreModal, setShowEditScoreModal] = useState(false)
  const [customPlacementData, setCustomPlacementData] = useState<PlacementData | null>(null)
  const [selectedSkillsType, setSelectedSkillsType] = useState<'2SKILLS' | '4SKILLS'>(
    user?.placement_skills_type === '4SKILLS' ? '4SKILLS' : '2SKILLS'
  )

  useEffect(() => {
    if (user?.placement_skills_type === '4SKILLS' || user?.placement_skills_type === '2SKILLS') {
      setSelectedSkillsType(user.placement_skills_type)
    }
  }, [user?.placement_skills_type])

  const { data: activePlacements = [] } = useActivePlacementExamsQuery(mounted)

  const has2Skills = useMemo(() => {
    return activePlacements.some(
      (p) =>
        p.is_published !== false &&
        (p.skills_enabled === 'LR' || p.placement_type === '2SKILLS')
    )
  }, [activePlacements])

  const has4Skills = useMemo(() => {
    return activePlacements.some(
      (p) =>
        p.is_published !== false &&
        (p.skills_enabled === 'ALL' || p.placement_type === '4SKILLS')
    )
  }, [activePlacements])

  const placementData = useMemo(() => {
    if (!mounted) return null
    if (customPlacementData) return customPlacementData
    return resolvePlacementData(user, selectedSkillsType)
  }, [mounted, customPlacementData, user, selectedSkillsType])

  if (!mounted) {
    return <CoursePlacementBannerSkeleton />
  }

  if (placementData && (placementData.lrScore > 0 || (placementData.swScore ?? 0) > 0)) {
    const is4Skills = placementData.skillsType === '4SKILLS'
    const currentTarget = Math.min(
      990,
      Number(
        is4Skills
          ? (user?.target_toeic_4skills_score ?? user?.target_toeic_score)
          : (user?.target_toeic_2skills_score ?? user?.target_toeic_score)
      ) || 0
    )

    return (
      <>
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white px-4 sm:px-5 py-2.5 sm:py-3 border border-indigo-500/30 shadow-md shadow-indigo-950/20 animate-in fade-in duration-200">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-[11px] font-bold">
                <CheckCircle2 size={12} />
                <span>Baseline</span>
              </span>
              <div className="inline-flex p-0.5 bg-black/40 rounded-xl border border-white/10 text-[11px]">
                <button
                  type="button"
                  onClick={() => {
                    setCustomPlacementData(null)
                    setSelectedSkillsType('2SKILLS')
                  }}
                  className={`px-2.5 py-0.5 rounded-lg font-bold transition-all cursor-pointer ${
                    selectedSkillsType === '2SKILLS'
                      ? 'bg-indigo-500 text-white shadow-xs'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {isVi ? '2 Kỹ Năng' : '2 Skills'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCustomPlacementData(null)
                    setSelectedSkillsType('4SKILLS')
                  }}
                  className={`px-2.5 py-0.5 rounded-lg font-bold transition-all cursor-pointer ${
                    selectedSkillsType === '4SKILLS'
                      ? 'bg-indigo-500 text-white shadow-xs'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {isVi ? '4 Kỹ Năng' : '4 Skills'}
                </button>
              </div>
              <span className="text-xs sm:text-sm font-bold text-white">
                {isVi ? 'Trình độ:' : 'Level:'}{' '}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-blue-300 font-extrabold">
                  {is4Skills
                    ? `L&R ${placementData.lrScore}/990 • S&W ${placementData.swScore ?? 0}/400`
                    : `L&R ${placementData.lrScore} / 990 TOEIC`}
                </span>
              </span>
              <span className="text-slate-400 text-xs hidden md:inline">•</span>
              <div className="hidden md:flex items-center gap-2 text-xs text-slate-300">
                <span>
                  🎧 {isVi ? 'Nghe:' : 'Listening:'}{' '}
                  <strong className="text-slate-100">
                    {placementData.listening != null ? `${placementData.listening}/495` : '--'}
                  </strong>
                </span>
                <span>•</span>
                <span>
                  📖 {isVi ? 'Đọc:' : 'Reading:'}{' '}
                  <strong className="text-slate-100">
                    {placementData.reading != null ? `${placementData.reading}/495` : '--'}
                  </strong>
                </span>
                {is4Skills && (
                  <>
                    <span>•</span>
                    <span className="text-blue-300">
                      🗣️ {isVi ? 'Nói:' : 'Speaking:'}{' '}
                      <strong>
                        {placementData.speaking != null ? `${placementData.speaking}/200` : '--'}
                      </strong>
                    </span>
                    <span>•</span>
                    <span className="text-blue-300">
                      ✍️ {isVi ? 'Viết:' : 'Writing:'}{' '}
                      <strong>
                        {placementData.writing != null ? `${placementData.writing}/200` : '--'}
                      </strong>
                    </span>
                  </>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Button
                type="button"
                onClick={() => navigate('/toeic')}
                className="rounded-xl bg-gradient-to-r from-indigo-500 to-blue-600 hover:from-indigo-600 hover:to-blue-700 text-white font-bold text-xs px-3.5 py-1.5 h-8 shadow-sm cursor-pointer flex items-center gap-1.5 transition-all hover:scale-102"
              >
                <Compass size={14} />
                <span>{isVi ? 'Luyện đề TOEIC' : 'TOEIC Practice'}</span>
                <ArrowRight size={13} />
              </Button>

              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  if (!user) {
                    toast.warning(
                      isVi
                        ? 'Vui lòng đăng nhập để cập nhật điểm trình độ.'
                        : 'Please sign in to update your proficiency score.'
                    )
                    return
                  }
                  setShowEditScoreModal(true)
                }}
                className="rounded-xl bg-white/10 hover:bg-white/20 text-white border-white/20 font-bold text-xs px-3 py-1.5 h-8 cursor-pointer flex items-center gap-1"
              >
                <RotateCcw size={13} />
                <span>{isVi ? 'Test lại' : 'Retest'}</span>
              </Button>
            </div>
          </div>
        </div>

        {showEditScoreModal && (
          <UserScoreEditModal
            open={showEditScoreModal}
            onOpenChange={setShowEditScoreModal}
            currentScores={{
              totalScore: placementData.lrScore,
              listeningScore: placementData.listening,
              readingScore: placementData.reading,
              speakingScore: placementData.speaking,
              writingScore: placementData.writing,
              skillsType: selectedSkillsType,
              targetScore: currentTarget,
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
            onSuccess={(updated) => {
              if (updated) {
                const nextType: '2SKILLS' | '4SKILLS' =
                  updated.placement_skills_type === '4SKILLS' ? '4SKILLS' : '2SKILLS'
                const nextListening = updated.placement_listening_score ?? 0
                const nextReading = updated.placement_reading_score ?? 0
                const nextSpeaking = updated.placement_speaking_score ?? 0
                const nextWriting = updated.placement_writing_score ?? 0
                const nextLr =
                  nextListening + nextReading > 0
                    ? Math.min(990, nextListening + nextReading)
                    : Math.min(990, Number(updated.placement_test_score) || placementData.lrScore)
                const nextSw =
                  nextType === '4SKILLS'
                    ? Math.min(400, Math.max(0, nextSpeaking + nextWriting))
                    : undefined

                setSelectedSkillsType(nextType)
                setCustomPlacementData({
                  lrScore: nextLr,
                  swScore: nextSw,
                  listening: updated.placement_listening_score,
                  reading: updated.placement_reading_score,
                  speaking: updated.placement_speaking_score,
                  writing: updated.placement_writing_score,
                  skillsType: nextType,
                  testedAt: updated.placement_tested_at || new Date().toISOString(),
                })
              }
              setShowEditScoreModal(false)
            }}
          />
        )}
      </>
    )
  }

  if (!has2Skills && !has4Skills) {
    return null
  }

  return (
    <>
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-indigo-900 via-indigo-950 to-slate-900 text-white px-4 sm:px-5 py-3 sm:py-3.5 border border-indigo-400/30 shadow-md shadow-indigo-950/20 animate-in fade-in duration-200">
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-3 sm:gap-4">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center shrink-0 text-amber-300">
              <Sparkles size={16} />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-xs sm:text-sm font-extrabold text-white tracking-tight">
                  {isVi ? 'Chưa Rõ Trình Độ Của Mình?' : 'Unsure About Your Current Level?'}
                </h2>
                <span className="px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 text-[10px] font-extrabold border border-indigo-500/30">
                  {isVi ? 'Miễn phí' : 'Free'}
                </span>
              </div>
              <p className="text-[11.5px] text-indigo-200/90 line-clamp-1 sm:line-clamp-none mt-0.5">
                {isVi
                  ? 'Làm bài test rút gọn chuẩn ETS để hệ thống AI định vị trình độ và gợi ý khóa học sát nhất.'
                  : 'Take a quick ETS-aligned placement test so our AI can evaluate your level and recommend the best courses.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {has2Skills && (
              <button
                type="button"
                onClick={() => navigate('/toeic/exam/placement_2skills')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white font-bold text-xs shadow-md shadow-indigo-500/20 transition-all hover:scale-102 cursor-pointer"
              >
                <Headphones size={14} />
                <span>{isVi ? 'Test 2 Kỹ Năng' : '2-Skill Test'}</span>
              </button>
            )}

            {has4Skills && (
              <button
                type="button"
                onClick={() => navigate('/toeic/exam/placement_4skills')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white border border-white/20 font-bold text-xs transition-all hover:scale-102 cursor-pointer"
              >
                <Mic size={14} />
                <span>{isVi ? 'Test 4 Kỹ Năng' : '4-Skill Test'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                if (!user) {
                  toast.warning(
                    isVi
                      ? 'Vui lòng đăng nhập để cập nhật điểm trình độ.'
                      : 'Please sign in to update your proficiency score.'
                  )
                  return
                }
                setShowEditScoreModal(true)
              }}
              className="text-[11.5px] font-bold text-indigo-200 hover:text-white underline underline-offset-4 cursor-pointer px-2 py-1"
            >
              {isVi ? 'Nhập điểm thi thật' : 'Enter official score'}
            </button>
          </div>
        </div>
      </div>

      {showEditScoreModal && (
        <UserScoreEditModal
          open={showEditScoreModal}
          onOpenChange={setShowEditScoreModal}
          currentScores={{
            totalScore: 0,
            listeningScore: 0,
            readingScore: 0,
            speakingScore: 0,
            writingScore: 0,
            skillsType: selectedSkillsType,
            targetScore: Math.min(990, Number(user?.target_toeic_score) || 0),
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
          onSuccess={(updated) => {
            if (updated) {
              const nextType: '2SKILLS' | '4SKILLS' =
                updated.placement_skills_type === '4SKILLS' ? '4SKILLS' : '2SKILLS'
              const nextListening = updated.placement_listening_score ?? 0
              const nextReading = updated.placement_reading_score ?? 0
              const nextSpeaking = updated.placement_speaking_score ?? 0
              const nextWriting = updated.placement_writing_score ?? 0
              const nextLr =
                nextListening + nextReading > 0
                  ? Math.min(990, nextListening + nextReading)
                  : Math.min(990, Number(updated.placement_test_score) || 0)
              const nextSw =
                nextType === '4SKILLS'
                  ? Math.min(400, Math.max(0, nextSpeaking + nextWriting))
                  : undefined

              setSelectedSkillsType(nextType)
              setCustomPlacementData({
                lrScore: nextLr,
                swScore: nextSw,
                listening: updated.placement_listening_score,
                reading: updated.placement_reading_score,
                speaking: updated.placement_speaking_score,
                writing: updated.placement_writing_score,
                skillsType: nextType,
                testedAt: updated.placement_tested_at || '',
              })
            }
            setShowEditScoreModal(false)
          }}
        />
      )}
    </>
  )
}
