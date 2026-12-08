// Thẻ Bento hiển thị điểm đánh giá năng lực đầu vào, tiến độ mục tiêu TOEIC và lưới 4 kỹ năng.
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  AlertCircle,
  ArrowRight,
  Award,
  BookOpen,
  FileEdit,
  Layers,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from 'lucide-react'
import { UserScoreEditModal } from '@/features/user/components/user.score.edit.modal'
import { UserSkillScoreGrid } from '@/features/user/components/user.skill.score.grid'
import {
  getUserScoreLevelInfo,
  type UserScoreData,
} from '@/features/user/utils/user.score.utils'
import { userService } from '@/features/user/services/user.service'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { useActivePlacementExamsQuery } from '@/features/toeic/hooks/use.toeic.query'
import { useLanguage } from '@/hooks/use.language'

interface UserScoreCardProps {
  userScores: UserScoreData
  onScoresUpdated?: (newScores: Partial<UserScoreData>) => void
}

function resolveScoresByMode(userScores: UserScoreData, is4Skills: boolean) {
  const isStored4Skills = userScores.skillsType === '4SKILLS'

  if (is4Skills) {
    const listening =
      (userScores.placement_4skills_listening_score ??
        (isStored4Skills ? userScores.listeningScore : 0)) ||
      0
    const reading =
      (userScores.placement_4skills_reading_score ??
        (isStored4Skills ? userScores.readingScore : 0)) ||
      0
    const speaking =
      (userScores.placement_4skills_speaking_score ??
        (isStored4Skills ? userScores.speakingScore : 0)) ||
      0
    const writing =
      (userScores.placement_4skills_writing_score ??
        (isStored4Skills ? userScores.writingScore : 0)) ||
      0
    const explicitScore =
      (userScores.placement_4skills_test_score ??
        (isStored4Skills ? userScores.totalScore : 0)) ||
      0
    const lrTotal =
      listening + reading > 0
        ? Math.min(990, listening + reading)
        : Math.min(990, Math.max(0, explicitScore))
    const swTotal = Math.min(400, Math.max(0, speaking + writing))
    const rawTarget =
      (userScores.target_toeic_4skills_score ??
        (isStored4Skills ? userScores.targetScore : 0)) ||
      0
    const target = Math.min(990, Math.max(0, rawTarget))

    return {
      lrTotal,
      swTotal,
      listening,
      reading,
      speaking,
      writing,
      target,
    }
  }

  const listening =
    (userScores.placement_2skills_listening_score ??
      (!isStored4Skills ? userScores.listeningScore : 0)) ||
    0
  const reading =
    (userScores.placement_2skills_reading_score ??
      (!isStored4Skills ? userScores.readingScore : 0)) ||
    0
  const explicitScore =
    (userScores.placement_2skills_test_score ??
      (!isStored4Skills ? userScores.totalScore : 0)) ||
    0
  const lrTotal =
    listening + reading > 0
      ? Math.min(990, listening + reading)
      : Math.min(990, Math.max(0, explicitScore))
  const rawTarget =
    (userScores.target_toeic_2skills_score ??
      (!isStored4Skills ? userScores.targetScore : 0)) ||
    0
  const target = Math.min(990, Math.max(0, rawTarget))

  return {
    lrTotal,
    swTotal: 0,
    listening,
    reading,
    speaking: 0,
    writing: 0,
    target,
  }
}

export function UserScoreCard({
  userScores,
  onScoresUpdated,
}: UserScoreCardProps) {
  const { isVietnamese: isVi } = useLanguage()
  const router = useRouter()
  const [showEditModal, setShowEditModal] = useState<boolean>(false)
  const { data: activePlacements = [] } = useActivePlacementExamsQuery()

  const has2Skills = activePlacements.some(
    (p) =>
      p.is_published !== false &&
      (p.skills_enabled === 'LR' || p.placement_type === '2SKILLS'),
  )
  const has4Skills = activePlacements.some(
    (p) =>
      p.is_published !== false &&
      (p.skills_enabled === 'ALL' || p.placement_type === '4SKILLS'),
  )

  const baseSkillsType: '2SKILLS' | '4SKILLS' =
    userScores.skillsType === '4SKILLS' ? '4SKILLS' : '2SKILLS'
  const [skillsSelection, setSkillsSelection] = useState<{
    base: '2SKILLS' | '4SKILLS'
    value: '2SKILLS' | '4SKILLS'
  }>({ base: baseSkillsType, value: baseSkillsType })

  const selectedSkillsType =
    skillsSelection.base === baseSkillsType
      ? skillsSelection.value
      : baseSkillsType

  const is4Skills = selectedSkillsType === '4SKILLS'
  const maxLrScore = 990
  const maxSwScore = 400

  const {
    lrTotal: resolvedLrTotal,
    swTotal: resolvedSwTotal,
    listening: listeningScore,
    reading: readingScore,
    speaking: speakingScore,
    writing: writingScore,
    target: displayTarget,
  } = resolveScoresByMode(userScores, is4Skills)

  const isManuallyEdited = userScores.isManuallyEdited ?? false
  const isStoredSelectedMode = selectedSkillsType === baseSkillsType
  const hasTested = Boolean(
    resolvedLrTotal > 0 ||
      resolvedSwTotal > 0 ||
      listeningScore > 0 ||
      readingScore > 0 ||
      speakingScore > 0 ||
      writingScore > 0 ||
      (isStoredSelectedMode && userScores.testedAt),
  )
  const lrScore = hasTested ? resolvedLrTotal : 0
  const swScore = hasTested && is4Skills ? resolvedSwTotal : 0

  const hasTargetScore = Boolean(
    displayTarget > 0 && (hasTested || isManuallyEdited),
  )

  const scoreRatio = Math.min(100, Math.round((lrScore / maxLrScore) * 100))
  const targetRatio =
    hasTargetScore && displayTarget > 0
      ? Math.min(100, Math.round((lrScore / displayTarget) * 100))
      : 0
  const gaugeRadius = 25
  const gaugeCircumference = 2 * Math.PI * gaugeRadius
  const gaugeOffset =
    gaugeCircumference - (scoreRatio / 100) * gaugeCircumference

  const handleSelectSkillsType = async (type: '2SKILLS' | '4SKILLS') => {
    setSkillsSelection({ base: baseSkillsType, value: type })
    const isNow4 = type === '4SKILLS'
    const nextScores = resolveScoresByMode(userScores, isNow4)

    const updatePayload = {
      placement_skills_type: type,
      placement_test_score: nextScores.lrTotal,
      placement_listening_score: nextScores.listening,
      placement_reading_score: nextScores.reading,
      placement_speaking_score: isNow4 ? nextScores.speaking : undefined,
      placement_writing_score: isNow4 ? nextScores.writing : undefined,
      target_toeic_score: nextScores.target > 0 ? nextScores.target : undefined,
      current_estimated_score: nextScores.lrTotal,
    }

    try {
      await userService.updateProfile(updatePayload)
      const { user, setUser } = useAuthStore.getState()
      if (user) {
        setUser({
          ...user,
          ...updatePayload,
        })
      }
      if (onScoresUpdated) {
        onScoresUpdated({
          ...userScores,
          ...updatePayload,
          skillsType: type,
          totalScore: nextScores.lrTotal,
          listeningScore: nextScores.listening,
          readingScore: nextScores.reading,
          speakingScore: nextScores.speaking,
          writingScore: nextScores.writing,
          targetScore: nextScores.target,
        })
      }
    } catch (err) {
      console.error(err)
    }
  }

  const level = getUserScoreLevelInfo(lrScore, hasTested, maxLrScore, isVi)

  return (
    <>
      <section className="flex flex-col overflow-hidden rounded-2xl border border-border/85 bg-card shadow-xs lg:h-full lg:max-h-[500px] lg:min-h-0">
        <div className="h-[3px] w-full shrink-0 bg-gradient-to-r from-[#232DC4] via-[#4f46e5] to-[#7c3aed]" />

        <div className="flex shrink-0 flex-col justify-between gap-2.5 border-b border-border/75 bg-gradient-to-r from-indigo-50/65 via-violet-50/35 to-card px-5 py-2.5 sm:flex-row sm:items-center lg:px-6 dark:from-indigo-950/35 dark:via-violet-950/20 dark:to-card">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#232DC4] via-[#4f46e5] to-[#7c3aed] text-white shadow-sm shadow-indigo-600/20">
              <Award className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="truncate text-sm font-black tracking-tight text-text-primary sm:text-base">
                  {isVi
                    ? 'Điểm Đánh Giá Năng Lực Đầu Vào'
                    : 'Placement Assessment Score'}
                </h3>
                {!hasTested ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-border bg-surface-subtle px-2 py-0.5 text-[10px] font-bold text-text-secondary">
                    <AlertCircle className="h-3 w-3 text-text-tertiary" />
                    <span>
                      {isVi ? 'Chưa có điểm kiểm tra' : 'No test score yet'}
                    </span>
                  </span>
                ) : isManuallyEdited ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700 dark:border-amber-800/60 dark:bg-amber-950/60 dark:text-amber-300">
                    <AlertCircle className="h-3 w-3 text-amber-500" />
                    <span>{isVi ? 'Học viên tự cập nhật' : 'Self-reported'}</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200/90 bg-indigo-50 px-2 py-0.5 text-[10px] font-extrabold text-indigo-700 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-300">
                    <ShieldCheck className="h-3 w-3 text-indigo-600 dark:text-indigo-400" />
                    <span>
                      {isVi ? 'Đã kiểm chứng hệ thống' : 'Verified test'}
                    </span>
                  </span>
                )}
              </div>
              <p className="truncate text-[11.5px] text-text-secondary">
                {isVi
                  ? 'Định hướng lộ trình học tập & mở khóa gợi ý khóa học tối ưu'
                  : 'Personalizes your study roadmap and unlocks course recommendations'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
            <div className="inline-grid grid-cols-2 rounded-xl border border-border/90 bg-surface-subtle/80 p-0.5">
              <button
                type="button"
                onClick={() => void handleSelectSkillsType('2SKILLS')}
                className={`inline-flex items-center justify-center gap-1.5 rounded-[10px] px-3 py-1.5 text-[11.5px] font-extrabold transition-all cursor-pointer ${
                  selectedSkillsType === '2SKILLS'
                    ? 'bg-gradient-to-r from-[#232DC4] to-[#4f46e5] text-white shadow-xs'
                    : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                <BookOpen className="h-3.5 w-3.5 shrink-0" />
                <span>{isVi ? '2 Kỹ Năng' : '2 Skills'}</span>
              </button>
              <button
                type="button"
                onClick={() => void handleSelectSkillsType('4SKILLS')}
                className={`inline-flex items-center justify-center gap-1.5 rounded-[10px] px-3 py-1.5 text-[11.5px] font-extrabold transition-all cursor-pointer ${
                  selectedSkillsType === '4SKILLS'
                    ? 'bg-gradient-to-r from-[#232DC4] to-[#4f46e5] text-white shadow-xs'
                    : 'text-text-secondary hover:text-text-primary'
                }`}
              >
                <Layers className="h-3.5 w-3.5 shrink-0" />
                <span>{isVi ? '4 Kỹ Năng' : '4 Skills'}</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowEditModal(true)}
              className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-border/90 bg-card px-3.5 text-xs font-extrabold text-text-primary shadow-2xs transition hover:border-indigo-300 hover:bg-indigo-50/50 hover:text-indigo-700 dark:hover:bg-indigo-950/40 dark:hover:text-indigo-300 cursor-pointer"
            >
              <FileEdit className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
              <span>{isVi ? 'Chỉnh sửa điểm' : 'Edit Score'}</span>
            </button>
          </div>
        </div>

        <div className="grid flex-1 min-h-0 grid-cols-1 gap-3.5 p-3.5 lg:grid-cols-12 lg:p-4">
          <div className="flex flex-col gap-3 lg:col-span-5 lg:min-h-0">
            <div className="flex flex-1 items-center justify-between gap-3 rounded-2xl border border-indigo-200/80 bg-gradient-to-br from-indigo-50/70 via-card to-card px-4 py-3 shadow-2xs dark:border-indigo-800/50 dark:from-indigo-950/35">
              <div className="min-w-0 space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-text-tertiary">
                  {is4Skills
                    ? isVi
                      ? 'Điểm TOEIC hiện tại (ETS)'
                      : 'Current TOEIC Score (ETS)'
                    : isVi
                      ? 'Điểm L&R hiện tại'
                      : 'Current L&R Score'}
                </span>
                {hasTested ? (
                  is4Skills ? (
                    <div className="flex flex-wrap items-baseline gap-x-4 gap-y-0.5 tabular-nums">
                      <div className="flex items-baseline gap-1">
                        <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-indigo-600/80 dark:text-indigo-400">
                          L&R
                        </span>
                        <span className="text-2xl font-black tracking-tight text-indigo-700 dark:text-indigo-300">
                          {lrScore}
                        </span>
                        <span className="text-xs font-semibold text-text-tertiary">
                          /{maxLrScore}
                        </span>
                      </div>
                      <div className="flex items-baseline gap-1">
                        <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-violet-600/80 dark:text-violet-400">
                          S&W
                        </span>
                        <span className="text-xl font-black tracking-tight text-violet-700 dark:text-violet-300">
                          {swScore}
                        </span>
                        <span className="text-xs font-semibold text-text-tertiary">
                          /{maxSwScore}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="text-2xl font-black tracking-tight text-indigo-700 dark:text-indigo-300 tabular-nums sm:text-3xl">
                      <span className="mr-1.5 text-xs font-extrabold uppercase tracking-wider text-indigo-600/80 dark:text-indigo-400">
                        L&R
                      </span>
                      {lrScore}
                      <span className="ml-1 text-xs font-semibold text-text-tertiary">
                        / {maxLrScore}
                      </span>
                    </div>
                  )
                ) : (
                  <div className="text-base font-extrabold text-text-tertiary">
                    {isVi ? 'Chưa thiết lập' : 'Not set'}
                  </div>
                )}
                <span className="inline-flex items-center rounded-lg border border-indigo-200/70 bg-indigo-50 px-2.5 py-0.5 text-[10.5px] font-bold text-indigo-700 dark:border-indigo-800/50 dark:bg-indigo-950/60 dark:text-indigo-300">
                  {level.name}
                </span>
              </div>

              <div className="relative flex h-[60px] w-[60px] shrink-0 items-center justify-center">
                <svg
                  className="h-full w-full -rotate-90"
                  viewBox="0 0 60 60"
                  aria-hidden="true"
                >
                  <circle
                    cx="30"
                    cy="30"
                    r={gaugeRadius}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="5"
                    className="text-indigo-100 dark:text-indigo-950/80"
                  />
                  <circle
                    cx="30"
                    cy="30"
                    r={gaugeRadius}
                    fill="none"
                    stroke="#4f46e5"
                    strokeWidth="5"
                    strokeLinecap="round"
                    strokeDasharray={gaugeCircumference}
                    strokeDashoffset={gaugeOffset}
                    className="transition-all duration-700 ease-out"
                  />
                </svg>
                <span className="absolute text-[11px] font-black text-indigo-700 dark:text-indigo-300 tabular-nums">
                  {scoreRatio}%
                </span>
              </div>
            </div>

            <div className="flex flex-1 flex-col justify-between gap-1.5 rounded-2xl border border-violet-200/80 bg-gradient-to-br from-violet-50/70 via-card to-card px-4 py-3 shadow-2xs dark:border-violet-800/50 dark:from-violet-950/35">
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-0.5">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-text-tertiary">
                    <TrendingUp className="h-3.5 w-3.5 text-violet-600 dark:text-violet-400" />
                    <span>
                      {isVi ? 'Mục tiêu TOEIC L&R' : 'TOEIC L&R Target'}
                    </span>
                  </span>
                  <div className="text-2xl font-black tracking-tight text-violet-700 dark:text-violet-300 tabular-nums">
                    {hasTargetScore ? (
                      <>
                        {displayTarget}
                        <span className="ml-1 text-xs font-semibold text-text-tertiary">
                          / {maxLrScore}
                        </span>
                      </>
                    ) : (
                      <span className="text-base font-extrabold text-text-tertiary">
                        {isVi ? 'Chưa thiết lập' : 'Not set'}
                      </span>
                    )}
                  </div>
                </div>
                {hasTargetScore && hasTested && (
                  <span className="rounded-lg bg-violet-100 px-2 py-0.5 text-[11px] font-extrabold text-violet-700 dark:bg-violet-950/70 dark:text-violet-300 tabular-nums">
                    {targetRatio}%
                  </span>
                )}
              </div>

              <div className="space-y-1.5">
                {hasTargetScore && hasTested && (
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-violet-100 dark:bg-violet-950/70">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-violet-500 to-indigo-600 transition-all duration-500"
                      style={{ width: `${targetRatio}%` }}
                    />
                  </div>
                )}
                <p className="text-[11.5px] font-medium text-text-secondary">
                  {hasTargetScore ? (
                    hasTested ? (
                      <>
                        {isVi
                          ? 'Cần tích lũy thêm (L&R):'
                          : 'Points to go (L&R):'}{' '}
                        <strong className="font-extrabold text-violet-700 dark:text-violet-300 tabular-nums">
                          {Math.max(0, displayTarget - lrScore)}{' '}
                          {isVi ? 'điểm' : 'pts'}
                        </strong>
                      </>
                    ) : (
                      <span>
                        {isVi
                          ? 'Mục tiêu đầu ra L&R dự kiến'
                          : 'Expected L&R target score'}
                      </span>
                    )
                  ) : (
                    <span>
                      {isVi
                        ? 'Nhấn Chỉnh sửa điểm để đặt mục tiêu đầu ra L&R'
                        : 'Click Edit Score to set your L&R target'}
                    </span>
                  )}
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7 lg:min-h-0">
            <UserSkillScoreGrid
              listeningScore={listeningScore}
              readingScore={readingScore}
              speakingScore={speakingScore}
              writingScore={writingScore}
              hasTested={hasTested}
              selectedSkillsType={selectedSkillsType}
            />
          </div>
        </div>

        {(has2Skills || has4Skills) && (
          <div className="relative shrink-0 border-t border-indigo-200/70 bg-gradient-to-r from-indigo-50/75 via-violet-50/45 to-sky-50/55 px-5 py-2.5 lg:px-6 dark:border-indigo-800/50 dark:from-indigo-950/40 dark:via-violet-950/25 dark:to-sky-950/25">
            <div className="flex flex-col items-start justify-between gap-2.5 sm:flex-row sm:items-center">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#232DC4] to-[#7c3aed] text-white shadow-xs">
                  <Sparkles className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-xs font-extrabold text-text-primary sm:text-[13px]">
                    {isVi
                      ? 'Đo lường lại năng lực thực tế qua bài test chính thức'
                      : 'Re-evaluate your proficiency with an official placement test'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                {has2Skills && (
                  <button
                    type="button"
                    onClick={() =>
                      router.push('/toeic/exam/placement_2skills')
                    }
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#232DC4] to-[#4f46e5] px-3.5 text-[11.5px] font-extrabold text-white shadow-sm shadow-indigo-600/20 transition hover:brightness-105 cursor-pointer whitespace-nowrap"
                  >
                    <span>{isVi ? 'Test 2 Kỹ Năng' : '2-Skill Test'}</span>
                    <ArrowRight size={13} />
                  </button>
                )}
                {has4Skills && (
                  <button
                    type="button"
                    onClick={() =>
                      router.push('/toeic/exam/placement_4skills')
                    }
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-indigo-200/90 bg-card px-3.5 text-[11.5px] font-extrabold text-indigo-700 shadow-2xs transition hover:border-indigo-400 hover:bg-indigo-50 dark:border-indigo-800/60 dark:text-indigo-300 dark:hover:bg-indigo-950/60 cursor-pointer whitespace-nowrap"
                  >
                    <span>{isVi ? 'Test 4 Kỹ Năng' : '4-Skill Test'}</span>
                    <ArrowRight size={13} />
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </section>

      {showEditModal && (
        <UserScoreEditModal
          open={showEditModal}
          onOpenChange={setShowEditModal}
          currentScores={{
            ...userScores,
            totalScore: lrScore,
            listeningScore,
            readingScore,
            speakingScore,
            writingScore,
            targetScore: displayTarget,
            skillsType: selectedSkillsType,
          }}
          onSuccess={(updated) => {
            if (onScoresUpdated) onScoresUpdated(updated)
          }}
        />
      )}
    </>
  )
}
