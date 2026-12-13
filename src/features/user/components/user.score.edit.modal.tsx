// Modal cho phép học viên tự điều chỉnh điểm trình độ kèm theo cảnh báo khuyến nghị của hệ thống
'use client'

import { useEffect, useState } from 'react'
import {
  AlertTriangle,
  Award,
  Headphones,
  BookOpen,
  Mic,
  FileEdit,
  Layers,
  X,
} from 'lucide-react'
import { toast } from '@/store/toast.store'
import { ViewportOverlay } from '@/components/viewport.overlay'
import { userService } from '@/features/user/services/user.service'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { useLanguage } from '@/hooks/use.language'
import type { UserScoreData } from '@/features/user/utils/user.score.utils'

interface UserScoreEditModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  currentScores: UserScoreData
  onSuccess: (updatedScores: Partial<UserScoreData>) => void
}

export function UserScoreEditModal({
  open,
  onOpenChange,
  currentScores,
  onSuccess,
}: UserScoreEditModalProps) {
  const { isVietnamese: isVi } = useLanguage()
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated)
  const storedUser = useAuthStore((state) => state.user)

  const [skillsType, setSkillsType] = useState<'2SKILLS' | '4SKILLS'>(
    currentScores.skillsType === '4SKILLS' ? '4SKILLS' : '2SKILLS'
  )

  const [listening2K, setListening2K] = useState<number>(() => {
    if (typeof currentScores.placement_2skills_listening_score === 'number') {
      return currentScores.placement_2skills_listening_score
    }
    if (typeof storedUser?.placement_2skills_listening_score === 'number') {
      return storedUser.placement_2skills_listening_score
    }
    if (currentScores.skillsType !== '4SKILLS' && typeof currentScores.listeningScore === 'number') {
      return currentScores.listeningScore
    }
    return 0
  })

  const [reading2K, setReading2K] = useState<number>(() => {
    if (typeof currentScores.placement_2skills_reading_score === 'number') {
      return currentScores.placement_2skills_reading_score
    }
    if (typeof storedUser?.placement_2skills_reading_score === 'number') {
      return storedUser.placement_2skills_reading_score
    }
    if (currentScores.skillsType !== '4SKILLS' && typeof currentScores.readingScore === 'number') {
      return currentScores.readingScore
    }
    return 0
  })

  const initialTotal2K = listening2K + reading2K

  const [target2K, setTarget2K] = useState<number>(() => {
    const rawExisting =
      typeof currentScores.target_toeic_2skills_score === 'number' && currentScores.target_toeic_2skills_score > 0
        ? currentScores.target_toeic_2skills_score
        : typeof storedUser?.target_toeic_2skills_score === 'number' && storedUser.target_toeic_2skills_score > 0
        ? storedUser.target_toeic_2skills_score
        : currentScores.skillsType !== '4SKILLS' && typeof currentScores.targetScore === 'number' && currentScores.targetScore > 0
        ? currentScores.targetScore
        : typeof storedUser?.target_toeic_score === 'number' && storedUser.target_toeic_score > 0
        ? storedUser.target_toeic_score
        : 0

    const existing = rawExisting > 0 ? Math.min(990, rawExisting) : 0
    if (existing > initialTotal2K && existing <= 990) return existing
    if (initialTotal2K >= 990) return 990
    return Math.min(990, Math.max(450, initialTotal2K > 0 ? Math.ceil((initialTotal2K + 50) / 10) * 10 : 450))
  })

  const [listening4K, setListening4K] = useState<number>(() => {
    if (typeof currentScores.placement_4skills_listening_score === 'number') {
      return Math.min(495, Math.max(0, currentScores.placement_4skills_listening_score))
    }
    if (typeof storedUser?.placement_4skills_listening_score === 'number') {
      return Math.min(495, Math.max(0, storedUser.placement_4skills_listening_score))
    }
    if (currentScores.skillsType === '4SKILLS' && typeof currentScores.listeningScore === 'number') {
      return Math.min(495, Math.max(0, currentScores.listeningScore))
    }
    return 0
  })

  const [reading4K, setReading4K] = useState<number>(() => {
    if (typeof currentScores.placement_4skills_reading_score === 'number') {
      return Math.min(495, Math.max(0, currentScores.placement_4skills_reading_score))
    }
    if (typeof storedUser?.placement_4skills_reading_score === 'number') {
      return Math.min(495, Math.max(0, storedUser.placement_4skills_reading_score))
    }
    if (currentScores.skillsType === '4SKILLS' && typeof currentScores.readingScore === 'number') {
      return Math.min(495, Math.max(0, currentScores.readingScore))
    }
    return 0
  })

  const [speaking4K, setSpeaking4K] = useState<number>(() => {
    if (typeof currentScores.placement_4skills_speaking_score === 'number') {
      return Math.min(200, Math.max(0, currentScores.placement_4skills_speaking_score))
    }
    if (typeof storedUser?.placement_4skills_speaking_score === 'number') {
      return Math.min(200, Math.max(0, storedUser.placement_4skills_speaking_score))
    }
    if (typeof currentScores.speakingScore === 'number') {
      return Math.min(200, Math.max(0, currentScores.speakingScore))
    }
    return 0
  })

  const [writing4K, setWriting4K] = useState<number>(() => {
    if (typeof currentScores.placement_4skills_writing_score === 'number') {
      return Math.min(200, Math.max(0, currentScores.placement_4skills_writing_score))
    }
    if (typeof storedUser?.placement_4skills_writing_score === 'number') {
      return Math.min(200, Math.max(0, storedUser.placement_4skills_writing_score))
    }
    if (typeof currentScores.writingScore === 'number') {
      return Math.min(200, Math.max(0, currentScores.writingScore))
    }
    return 0
  })

  const initialLr4K = listening4K + reading4K

  const [target4K, setTarget4K] = useState<number>(() => {
    const rawExisting =
      typeof currentScores.target_toeic_4skills_score === 'number' && currentScores.target_toeic_4skills_score > 0
        ? currentScores.target_toeic_4skills_score
        : typeof storedUser?.target_toeic_4skills_score === 'number' && storedUser.target_toeic_4skills_score > 0
        ? storedUser.target_toeic_4skills_score
        : currentScores.skillsType === '4SKILLS' && typeof currentScores.targetScore === 'number' && currentScores.targetScore > 0
        ? currentScores.targetScore
        : typeof storedUser?.target_toeic_score === 'number' && storedUser.target_toeic_score > 0
        ? storedUser.target_toeic_score
        : 0

    // Clamp legacy values > 990 to official ETS L&R ceiling (990)
    const existing = rawExisting > 0 ? Math.min(990, rawExisting) : 0
    if (existing > initialLr4K && existing <= 990) return existing
    if (initialLr4K >= 990) return 990
    return Math.min(990, Math.max(650, initialLr4K > 0 ? Math.ceil((initialLr4K + 50) / 10) * 10 : 650))
  })

  // Mục tiêu Nói & Viết (0 - 400) của thang 4 kỹ năng, tách riêng với mục tiêu L&R
  const initialSw4K = speaking4K + writing4K
  const [targetSw4K, setTargetSw4K] = useState<number>(() => {
    const rawExisting =
      typeof currentScores.target_toeic_4skills_sw_score === 'number' && currentScores.target_toeic_4skills_sw_score > 0
        ? currentScores.target_toeic_4skills_sw_score
        : typeof storedUser?.target_toeic_4skills_sw_score === 'number' && storedUser.target_toeic_4skills_sw_score > 0
        ? storedUser.target_toeic_4skills_sw_score
        : 0
    const existing = rawExisting > 0 ? Math.min(400, rawExisting) : 0
    if (existing > initialSw4K) return existing
    if (initialSw4K >= 400) return 400
    return Math.min(400, Math.max(260, Math.ceil((initialSw4K + 40) / 10) * 10))
  })

  const [isSaving, setIsSaving] = useState<boolean>(false)

  // Khóa cuộn trang nền khi modal mở để trang phía sau không trôi theo
  useEffect(() => {
    if (!open) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [open])

  if (!open) return null

  const is4Skills = skillsType === '4SKILLS'
  const maxLrScore = 990
  const maxSwScore = 400
  const calculatedLrTotal = is4Skills
    ? listening4K + reading4K
    : listening2K + reading2K
  const calculatedSwTotal = is4Skills ? speaking4K + writing4K : 0

  const currentTargetScore = is4Skills ? target4K : target2K
  const isLrTargetInvalid =
    (calculatedLrTotal < maxLrScore && currentTargetScore <= calculatedLrTotal) ||
    currentTargetScore > maxLrScore
  const isSwTargetInvalid =
    is4Skills &&
    ((calculatedSwTotal < maxSwScore && targetSw4K <= calculatedSwTotal) || targetSw4K > maxSwScore)
  const isTargetInvalid = isLrTargetInvalid || isSwTargetInvalid
  const suggestedSwTarget = Math.min(maxSwScore, Math.max(calculatedSwTotal + 10, Math.ceil((calculatedSwTotal + 40) / 10) * 10))

  const handleListening2KChange = (val: number) => {
    const clamped = Math.min(495, Math.max(0, val))
    setListening2K(clamped)
    const newTotal = clamped + reading2K
    if (target2K <= newTotal && newTotal < 990) {
      setTarget2K(Math.min(990, Math.max(newTotal + 10, Math.ceil((newTotal + 50) / 10) * 10)))
    }
  }

  const handleReading2KChange = (val: number) => {
    const clamped = Math.min(495, Math.max(0, val))
    setReading2K(clamped)
    const newTotal = listening2K + clamped
    if (target2K <= newTotal && newTotal < 990) {
      setTarget2K(Math.min(990, Math.max(newTotal + 10, Math.ceil((newTotal + 50) / 10) * 10)))
    }
  }

  const handleListening4KChange = (val: number) => {
    const clamped = Math.min(495, Math.max(0, val))
    setListening4K(clamped)
    const newLrTotal = clamped + reading4K
    if (target4K <= newLrTotal && newLrTotal < 990) {
      setTarget4K(Math.min(990, Math.max(newLrTotal + 10, Math.ceil((newLrTotal + 50) / 10) * 10)))
    }
  }

  const handleReading4KChange = (val: number) => {
    const clamped = Math.min(495, Math.max(0, val))
    setReading4K(clamped)
    const newLrTotal = listening4K + clamped
    if (target4K <= newLrTotal && newLrTotal < 990) {
      setTarget4K(Math.min(990, Math.max(newLrTotal + 10, Math.ceil((newLrTotal + 50) / 10) * 10)))
    }
  }

  const handleSpeaking4KChange = (val: number) => {
    const clamped = Math.min(200, Math.max(0, val))
    setSpeaking4K(clamped)
  }

  const handleWriting4KChange = (val: number) => {
    const clamped = Math.min(200, Math.max(0, val))
    setWriting4K(clamped)
  }

  const handleSkillsTypeChange = (newType: '2SKILLS' | '4SKILLS') => {
    setSkillsType(newType)
  }

  const handleSave = async () => {
    if (!isAuthenticated) {
      toast.warning(
        isVi
          ? 'Vui lòng đăng nhập để cập nhật điểm trình độ của bạn.'
          : 'Please log in to update your proficiency score.',
      )
      return
    }

    if (is4Skills) {
      const lrTotal4K = listening4K + reading4K
      if (listening4K < 0 || listening4K > 495) {
        toast.error(
          isVi
            ? 'Điểm Nghe (Listening) phải từ 0 đến 495.'
            : 'Listening score must be between 0 and 495.',
        )
        return
      }
      if (reading4K < 0 || reading4K > 495) {
        toast.error(
          isVi
            ? 'Điểm Đọc (Reading) phải từ 0 đến 495.'
            : 'Reading score must be between 0 and 495.',
        )
        return
      }
      if (speaking4K < 0 || speaking4K > 200) {
        toast.error(
          isVi
            ? 'Điểm Nói (Speaking) phải từ 0 đến 200.'
            : 'Speaking score must be between 0 and 200.',
        )
        return
      }
      if (writing4K < 0 || writing4K > 200) {
        toast.error(
          isVi
            ? 'Điểm Viết (Writing) phải từ 0 đến 200.'
            : 'Writing score must be between 0 and 200.',
        )
        return
      }
      if (lrTotal4K < 990 && target4K <= lrTotal4K) {
        toast.error(
          isVi
            ? `Mục tiêu L&R (${target4K}đ) phải lớn hơn tổng điểm L&R hiện tại (${lrTotal4K}đ).`
            : `L&R target (${target4K}) must be greater than your current L&R total (${lrTotal4K}).`,
        )
        return
      }
      if (target4K > 990) {
        toast.error(
          isVi
            ? 'Mục tiêu L&R không được vượt quá tối đa 990đ.'
            : 'L&R target cannot exceed the maximum of 990.',
        )
        return
      }
      const swTotal4K = speaking4K + writing4K
      if (targetSw4K > 400 || (swTotal4K < 400 && targetSw4K <= swTotal4K)) {
        toast.error(
          isVi
            ? `Mục tiêu S&W phải lớn hơn tổng điểm Nói + Viết hiện tại (${swTotal4K}đ) và tối đa 400đ.`
            : `S&W target must be greater than your current Speaking + Writing total (${swTotal4K}) and at most 400.`,
        )
        return
      }
    } else {
      const total2K = listening2K + reading2K
      if (listening2K < 0 || listening2K > 495) {
        toast.error(
          isVi
            ? 'Điểm Nghe (Listening) phải từ 0 đến 495.'
            : 'Listening score must be between 0 and 495.',
        )
        return
      }
      if (reading2K < 0 || reading2K > 495) {
        toast.error(
          isVi
            ? 'Điểm Đọc (Reading) phải từ 0 đến 495.'
            : 'Reading score must be between 0 and 495.',
        )
        return
      }
      if (total2K < 990 && target2K <= total2K) {
        toast.error(
          isVi
            ? `Mục tiêu L&R (${target2K}đ) phải lớn hơn tổng điểm L&R hiện tại (${total2K}đ).`
            : `L&R target (${target2K}) must be greater than your current L&R total (${total2K}).`,
        )
        return
      }
      if (target2K > 990) {
        toast.error(
          isVi
            ? 'Mục tiêu L&R không được vượt quá tối đa 990đ.'
            : 'L&R target cannot exceed the maximum of 990.',
        )
        return
      }
    }

    setIsSaving(true)
    try {
      const total2K = listening2K + reading2K
      const lrTotal4K = listening4K + reading4K

      const activeTotal = is4Skills ? lrTotal4K : total2K
      const activeTarget = is4Skills ? target4K : target2K
      const activeListening = is4Skills ? listening4K : listening2K
      const activeReading = is4Skills ? reading4K : reading2K
      const activeSpeaking = is4Skills ? speaking4K : undefined
      const activeWriting = is4Skills ? writing4K : undefined

      const payload = {
        placement_test_score: activeTotal,
        placement_listening_score: activeListening,
        placement_reading_score: activeReading,
        placement_speaking_score: activeSpeaking,
        placement_writing_score: activeWriting,
        placement_skills_type: skillsType,
        target_toeic_score: activeTarget > 0 ? activeTarget : undefined,
        current_estimated_score: activeTotal,
        is_score_manually_edited: true,
        placement_tested_at: new Date().toISOString(),
        placement_2skills_test_score: total2K,
        placement_2skills_listening_score: listening2K,
        placement_2skills_reading_score: reading2K,
        target_toeic_2skills_score: target2K > 0 ? target2K : undefined,
        placement_4skills_test_score: lrTotal4K,
        placement_4skills_listening_score: listening4K,
        placement_4skills_reading_score: reading4K,
        placement_4skills_speaking_score: speaking4K,
        placement_4skills_writing_score: writing4K,
        target_toeic_4skills_score: target4K > 0 ? target4K : undefined,
        target_toeic_4skills_sw_score: targetSw4K > 0 ? targetSw4K : undefined,
      }

      const updatedUser = await userService.updateProfile(payload)
      const { user, setUser } = useAuthStore.getState()
      if (user) {
        setUser({
          ...user,
          ...payload,
          ...(updatedUser || {}),
        })
      }
      toast.success(
        isVi
          ? 'Cập nhật điểm trình độ thành công!'
          : 'Proficiency score updated successfully!',
      )
      onSuccess({
        ...payload,
        totalScore: activeTotal,
        listeningScore: activeListening,
        readingScore: activeReading,
        speakingScore: activeSpeaking ?? 0,
        writingScore: activeWriting ?? 0,
        targetScore: activeTarget,
        skillsType,
        isManuallyEdited: true,
        testedAt: payload.placement_tested_at,
      })
      onOpenChange(false)
    } catch (err: unknown) {
      const message =
        err instanceof Error
          ? err.message
          : isVi
            ? 'Không thể cập nhật điểm. Vui lòng thử lại.'
            : 'Unable to update score. Please try again.'
      toast.error(message)
    } finally {
      setIsSaving(false)
    }
  }

  // Gắn modal ra body để phủ toàn màn hình; phần thân tự cuộn khi màn hình thấp
  return (
    <ViewportOverlay
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-black/25 dark:bg-black/35 backdrop-blur-[2px] animate-in fade-in duration-150"
    >
      <div
        className="bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 rounded-3xl w-full max-w-lg max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain shadow-2xl ring-1 ring-black/5 dark:ring-white/10 p-6 sm:p-7 space-y-5 animate-in zoom-in-95 duration-150 relative"
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3.5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                {isVi ? 'Cập Nhật Điểm Trình Độ Năng Lực' : 'Update Proficiency Score'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {isVi
                  ? 'Tự điều chỉnh điểm thi hoặc mức điểm thực tế của bạn'
                  : 'Manually enter your exam score or estimated level'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="p-1.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {!isAuthenticated && (
          <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-[11.5px] text-amber-800 dark:text-amber-300 flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold">{isVi ? 'Yêu cầu đăng nhập: ' : 'Login required: '}</span>
              <span>
                {isVi
                  ? 'Bạn cần đăng nhập tài khoản LingoSphere để lưu và cập nhật điểm trình độ vào hệ thống.'
                  : 'Please sign in to your LingoSphere account to save and update your proficiency score.'}
              </span>
            </div>
          </div>
        )}

        <div className="p-3.5 rounded-2xl bg-amber-50/90 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/80 space-y-2">
          <div className="flex items-center gap-2 text-xs font-bold text-amber-800 dark:text-amber-300">
            <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>
              {isVi
                ? 'Khuyến Nghị Quan Trọng Từ Hệ Thống'
                : 'Important System Recommendation'}
            </span>
          </div>
          <p className="text-[11px] text-amber-700 dark:text-amber-400 leading-relaxed">
            {isVi
              ? 'Hệ thống khuyên bạn nên làm bài kiểm tra đầu vào trên hệ thống để đo lường chính xác nhất. TOEIC 2 kỹ năng và TOEIC 4 kỹ năng là 2 thang đánh giá riêng biệt. Điểm số giữa 2 hình thức thi này hoàn toàn độc lập và không dùng chung điểm Nghe & Đọc của nhau.'
              : 'We recommend taking an official placement test for the most accurate assessment. TOEIC 2-Skill and 4-Skill are tracked separately and do not share Listening & Reading scores.'}
          </p>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
              {isVi ? 'Hình thức bài thi bạn có điểm:' : 'Test format:'}
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleSkillsTypeChange('2SKILLS')}
                className={`flex items-center justify-center gap-1.5 p-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                  skillsType === '2SKILLS'
                    ? 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-500 text-indigo-700 dark:text-indigo-300 ring-1 ring-indigo-500/20'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>{isVi ? '2 Kỹ Năng (LR)' : '2 Skills (L&R)'}</span>
              </button>
              <button
                type="button"
                onClick={() => handleSkillsTypeChange('4SKILLS')}
                className={`flex items-center justify-center gap-1.5 p-2.5 rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                  skillsType === '4SKILLS'
                    ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-500 text-blue-700 dark:text-blue-300 ring-1 ring-blue-500/20'
                    : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>{isVi ? '4 Kỹ Năng (Toàn diện)' : '4 Skills (Full)'}</span>
              </button>
            </div>
          </div>

          {!is4Skills ? (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1.5">
                  <Headphones className="w-3.5 h-3.5 text-indigo-500" />
                  <span>{isVi ? 'Điểm Nghe (0 - 495):' : 'Listening (0 - 495):'}</span>
                </label>
                <input
                  type="number"
                  min={0}
                  max={495}
                  value={listening2K}
                  onChange={(e) => handleListening2KChange(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 text-indigo-500" />
                  <span>{isVi ? 'Điểm Đọc (0 - 495):' : 'Reading (0 - 495):'}</span>
                </label>
                <input
                  type="number"
                  min={0}
                  max={495}
                  value={reading2K}
                  onChange={(e) => handleReading2KChange(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1.5">
                    <Headphones className="w-3.5 h-3.5 text-blue-500" />
                    <span>{isVi ? 'Điểm Nghe 4KN (0 - 495):' : 'Listening 4S (0 - 495):'}</span>
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={495}
                    value={listening4K}
                    onChange={(e) => handleListening4KChange(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5 text-blue-500" />
                    <span>{isVi ? 'Điểm Đọc 4KN (0 - 495):' : 'Reading 4S (0 - 495):'}</span>
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={495}
                    value={reading4K}
                    onChange={(e) => handleReading4KChange(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1.5">
                    <Mic className="w-3.5 h-3.5 text-blue-500" />
                    <span>{isVi ? 'Điểm Nói (0 - 200):' : 'Speaking (0 - 200):'}</span>
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={200}
                    value={speaking4K}
                    onChange={(e) => handleSpeaking4KChange(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1 flex items-center gap-1.5">
                    <FileEdit className="w-3.5 h-3.5 text-blue-500" />
                    <span>{isVi ? 'Điểm Viết (0 - 200):' : 'Writing (0 - 200):'}</span>
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={200}
                    value={writing4K}
                    onChange={(e) => handleWriting4KChange(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
              </div>
            </div>
          )}

          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs text-slate-600 dark:text-slate-400 font-medium">
              {is4Skills
                ? isVi
                  ? 'Điểm TOEIC 4 Kỹ Năng (Chuẩn ETS):'
                  : 'TOEIC 4-Skill Score (ETS Standard):'
                : isVi
                  ? 'Tổng điểm TOEIC L&R (2 Kỹ Năng):'
                  : 'Total TOEIC L&R Score (2 Skills):'}
            </span>
            {is4Skills ? (
              <div className="flex items-center gap-2 text-xs sm:text-sm font-extrabold tabular-nums">
                <span className="text-indigo-600 dark:text-indigo-400">
                  L&R {calculatedLrTotal}/{maxLrScore}
                </span>
                <span className="text-slate-400">•</span>
                <span className="text-violet-600 dark:text-violet-400">
                  S&W {calculatedSwTotal}/{maxSwScore}
                </span>
              </div>
            ) : (
              <span className="text-sm font-extrabold text-indigo-600 dark:text-indigo-400 tabular-nums">
                L&R {calculatedLrTotal} / {maxLrScore}
              </span>
            )}
          </div>

          {/* Mục tiêu: 2 kỹ năng chỉ có L&R; 4 kỹ năng có thêm mục tiêu S&W riêng (TOEIC chấm 2 bài tách biệt) */}
          <div className={is4Skills ? 'grid grid-cols-1 sm:grid-cols-2 gap-3' : ''}>
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                  {isVi ? 'Mục tiêu L&R:' : 'L&R Target:'}
                </label>
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                  {isVi ? `Tối đa ${maxLrScore}đ` : `Max ${maxLrScore}`}
                </span>
              </div>
              <input
                type="number"
                min={Math.min(maxLrScore, calculatedLrTotal + 5)}
                max={maxLrScore}
                step={5}
                value={currentTargetScore}
                onChange={(e) => {
                  const val = Math.min(maxLrScore, Math.max(0, Number(e.target.value)))
                  if (is4Skills) {
                    setTarget4K(val)
                  } else {
                    setTarget2K(val)
                  }
                }}
                className={`w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border rounded-xl text-xs font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 transition-all ${
                  isLrTargetInvalid
                    ? 'border-rose-400 dark:border-rose-600 focus:ring-rose-500/20 text-rose-600 dark:text-rose-400'
                    : 'border-slate-200 dark:border-slate-700 focus:ring-indigo-500/20'
                }`}
              />
            </div>
            {is4Skills && (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                    {isVi ? 'Mục tiêu S&W:' : 'S&W Target:'}
                  </label>
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                    {isVi ? `Tối đa ${maxSwScore}đ` : `Max ${maxSwScore}`}
                  </span>
                </div>
                <input
                  type="number"
                  min={Math.min(maxSwScore, calculatedSwTotal + 10)}
                  max={maxSwScore}
                  step={10}
                  value={targetSw4K}
                  onChange={(e) => setTargetSw4K(Math.min(maxSwScore, Math.max(0, Number(e.target.value))))}
                  className={`w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border rounded-xl text-xs font-bold text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 transition-all ${
                  isSwTargetInvalid
                    ? 'border-rose-400 dark:border-rose-600 focus:ring-rose-500/20 text-rose-600 dark:text-rose-400'
                    : 'border-slate-200 dark:border-slate-700 focus:ring-indigo-500/20'
                }`}
                />
              </div>
            )}
          </div>
          <div className="-mt-2 space-y-1">
            {isLrTargetInvalid ? (
              <p className="text-[11px] font-bold text-rose-500">
                {isVi
                  ? `Mục tiêu L&R phải lớn hơn điểm L&R hiện tại (${calculatedLrTotal}đ) và tối đa ${maxLrScore}đ. Gợi ý: ${Math.min(maxLrScore, Math.max(calculatedLrTotal + 10, Math.ceil((calculatedLrTotal + 50) / 10) * 10))}đ`
                  : `L&R target must be higher than your current L&R score (${calculatedLrTotal}) and at most ${maxLrScore}. Suggested: ${Math.min(maxLrScore, Math.max(calculatedLrTotal + 10, Math.ceil((calculatedLrTotal + 50) / 10) * 10))}`}
              </p>
            ) : null}
            {isSwTargetInvalid ? (
              <p className="text-[11px] font-bold text-rose-500">
                {isVi
                  ? `Mục tiêu S&W phải lớn hơn điểm Nói + Viết hiện tại (${calculatedSwTotal}đ) và tối đa ${maxSwScore}đ. Gợi ý: ${suggestedSwTarget}đ`
                  : `S&W target must be higher than your current Speaking + Writing score (${calculatedSwTotal}) and at most ${maxSwScore}. Suggested: ${suggestedSwTarget}`}
              </p>
            ) : null}
            {!isTargetInvalid ? (
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {is4Skills
                  ? isVi
                    ? `TOEIC 4 kỹ năng gồm 2 bài thi riêng: Nghe & Đọc (tối đa 990) và Nói & Viết (tối đa 400). Mục tiêu cần cao hơn điểm hiện tại (L&R ${calculatedLrTotal}đ • S&W ${calculatedSwTotal}đ).`
                    : `4-skill TOEIC has two separate tests: L&R (max 990) and S&W (max 400). Targets should be higher than your current scores (L&R ${calculatedLrTotal} • S&W ${calculatedSwTotal}).`
                  : isVi
                    ? `Mục tiêu L&R cần cao hơn điểm L&R hiện tại (${calculatedLrTotal}đ) để hệ thống xây dựng lộ trình cải thiện.`
                    : `Your L&R target should be higher than your current L&R score (${calculatedLrTotal}) so we can build an improvement roadmap.`}
              </p>
            ) : null}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100 dark:border-slate-800">
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            {isVi ? 'Hủy bỏ' : 'Cancel'}
          </button>
          {!isAuthenticated ? (
            <button
              type="button"
              onClick={() => {
                toast.warning(
                  isVi
                    ? 'Vui lòng đăng nhập để cập nhật điểm trình độ của bạn.'
                    : 'Please log in to update your proficiency score.',
                )
              }}
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-bold hover:shadow-md transition-all cursor-pointer flex items-center gap-2"
            >
              {isVi ? 'Đăng nhập để cập nhật điểm' : 'Log in to update score'}
            </button>
          ) : (
            <button
              type="button"
              disabled={isSaving || isTargetInvalid}
              onClick={handleSave}
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 text-white text-xs font-bold hover:shadow-md transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {isSaving
                ? isVi
                  ? 'Đang lưu...'
                  : 'Saving...'
                : isVi
                  ? 'Xác nhận cập nhật điểm'
                  : 'Confirm Score Update'}
            </button>
          )}
        </div>
      </div>
    </ViewportOverlay>
  )
}
