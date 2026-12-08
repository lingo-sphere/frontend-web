// Lưới 2x2 thẻ điểm chi tiết Listening, Reading, Speaking và Writing có thanh tiến độ trực quan.
'use client'

import {
  BookOpen,
  FileEdit,
  Headphones,
  Mic,
  type LucideIcon,
} from 'lucide-react'
import { useLanguage } from '@/hooks/use.language'

interface UserSkillScoreGridProps {
  listeningScore: number
  readingScore: number
  speakingScore: number
  writingScore: number
  hasTested: boolean
  selectedSkillsType: '2SKILLS' | '4SKILLS'
}

interface SkillCardConfig {
  id: string
  name: string
  max: number
  score: number
  isFourSkillOnly: boolean
  icon: LucideIcon
  cardActive: string
  iconBoxActive: string
  barColor: string
  scoreText: string
}

export function UserSkillScoreGrid({
  listeningScore,
  readingScore,
  speakingScore,
  writingScore,
  hasTested,
  selectedSkillsType,
}: UserSkillScoreGridProps) {
  const { isVietnamese: isVi } = useLanguage()
  const is4Skills = selectedSkillsType === '4SKILLS'

  const skills: SkillCardConfig[] = [
    {
      id: 'listening',
      name: 'Listening',
      max: 495,
      score: listeningScore,
      isFourSkillOnly: false,
      icon: Headphones,
      cardActive:
        'border-indigo-200/80 bg-gradient-to-br from-indigo-50/60 via-card to-card hover:border-indigo-300 dark:border-indigo-800/50 dark:from-indigo-950/30',
      iconBoxActive:
        'border-indigo-200/70 bg-indigo-50 text-indigo-600 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-400',
      barColor: 'bg-indigo-600',
      scoreText: 'text-indigo-700 dark:text-indigo-300',
    },
    {
      id: 'reading',
      name: 'Reading',
      max: 495,
      score: readingScore,
      isFourSkillOnly: false,
      icon: BookOpen,
      cardActive:
        'border-sky-200/80 bg-gradient-to-br from-sky-50/60 via-card to-card hover:border-sky-300 dark:border-sky-800/50 dark:from-sky-950/30',
      iconBoxActive:
        'border-sky-200/70 bg-sky-50 text-sky-600 dark:border-sky-800/60 dark:bg-sky-950/60 dark:text-sky-400',
      barColor: 'bg-sky-500',
      scoreText: 'text-sky-700 dark:text-sky-300',
    },
    {
      id: 'speaking',
      name: 'Speaking',
      max: 200,
      score: speakingScore,
      isFourSkillOnly: true,
      icon: Mic,
      cardActive:
        'border-violet-200/80 bg-gradient-to-br from-violet-50/60 via-card to-card hover:border-violet-300 dark:border-violet-800/50 dark:from-violet-950/30',
      iconBoxActive:
        'border-violet-200/70 bg-violet-50 text-violet-600 dark:border-violet-800/60 dark:bg-violet-950/60 dark:text-violet-400',
      barColor: 'bg-violet-600',
      scoreText: 'text-violet-700 dark:text-violet-300',
    },
    {
      id: 'writing',
      name: 'Writing',
      max: 200,
      score: writingScore,
      isFourSkillOnly: true,
      icon: FileEdit,
      cardActive:
        'border-emerald-200/80 bg-gradient-to-br from-emerald-50/60 via-card to-card hover:border-emerald-300 dark:border-emerald-800/50 dark:from-emerald-950/30',
      iconBoxActive:
        'border-emerald-200/70 bg-emerald-50 text-emerald-600 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-400',
      barColor: 'bg-emerald-500',
      scoreText: 'text-emerald-700 dark:text-emerald-300',
    },
  ]

  return (
    <div className="flex h-full min-h-0 flex-col gap-2.5">
      <div className="flex shrink-0 items-center justify-between gap-2">
        <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-text-secondary">
          {isVi ? 'Chi tiết điểm từng kỹ năng' : 'Skill Breakdown'}
        </h4>
        <span className="inline-flex items-center gap-1 rounded-full border border-border/80 bg-surface-subtle/70 px-2.5 py-0.5 text-[10.5px] font-semibold text-text-secondary">
          <span>{isVi ? 'Thang điểm:' : 'Scale:'}</span>
          <strong className="font-extrabold text-primary">
            {is4Skills
              ? isVi
                ? 'L&R 990 + S&W 400'
                : 'L&R 990 + S&W 400'
              : isVi
                ? 'L&R 990'
                : 'L&R 990'}
          </strong>
        </span>
      </div>

      <div className="grid flex-1 min-h-0 grid-cols-1 gap-3 sm:grid-cols-2">
        {skills.map((skill) => {
          const SkillIcon = skill.icon
          const isMuted = skill.isFourSkillOnly && !is4Skills
          const hasScore = hasTested && skill.score > 0
          const percent = hasScore
            ? Math.min(100, Math.round((skill.score / skill.max) * 100))
            : 0

          return (
            <div
              key={skill.id}
              className={`flex flex-col justify-between gap-1.5 rounded-2xl border px-3.5 py-2.5 shadow-2xs transition-all duration-200 ${
                isMuted
                  ? 'border-dashed border-border/85 bg-surface-subtle/40 opacity-75'
                  : `hover:-translate-y-0.5 hover:shadow-sm ${skill.cardActive}`
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2.5">
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border ${
                      isMuted
                        ? 'border-border bg-card text-text-tertiary'
                        : skill.iconBoxActive
                    }`}
                  >
                    <SkillIcon size={15} />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-sm font-extrabold text-text-primary">
                        {skill.name}
                      </span>
                      {skill.isFourSkillOnly && (
                        <span className="rounded-md bg-indigo-100 px-1.5 py-0.5 text-[9px] font-black tracking-wider text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300">
                          {isVi ? '4KN' : '4S'}
                        </span>
                      )}
                    </div>
                    <span className="block text-[10.5px] font-medium text-text-tertiary">
                      {isVi ? `Tối đa ${skill.max} điểm` : `Max ${skill.max} pts`}
                    </span>
                  </div>
                </div>

                {hasScore && (
                  <span className="shrink-0 text-[11px] font-extrabold text-text-tertiary tabular-nums">
                    {percent}%
                  </span>
                )}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-2">
                  {hasScore ? (
                    <div className="flex items-baseline gap-1 tabular-nums">
                      <span
                        className={`text-lg font-black tracking-tight ${skill.scoreText}`}
                      >
                        {skill.score}
                      </span>
                      <span className="text-[11px] font-semibold text-text-tertiary">
                        / {skill.max}
                      </span>
                    </div>
                  ) : (
                    <span className="text-xs font-bold text-text-tertiary">
                      {isMuted
                        ? isVi
                          ? 'Chỉ mở ở chế độ 4 kỹ năng'
                          : '4-Skills mode only'
                        : isVi
                          ? 'Chưa có điểm'
                          : 'No score yet'}
                    </span>
                  )}
                </div>

                <div className="h-1.5 w-full overflow-hidden rounded-full bg-border/65">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      isMuted ? 'bg-border' : skill.barColor
                    }`}
                    style={{ width: `${percent}%` }}
                  />
                </div>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
