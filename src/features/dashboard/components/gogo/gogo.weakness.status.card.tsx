// Component hiển thị lỗi sai & điểm yếu theo Kỹ năng/Grammar và theo Chủ đề trên trang Home.
'use client'

import { useState } from 'react'
import { CheckCircle2, ArrowRight } from 'lucide-react'
import { useLanguage } from '@/hooks/use.language'
import { formatSkillName, formatDimensionName } from '@/features/progress/components/progress.helpers'
import type { ContextPerformanceItem } from '@/features/progress/services/progress.service'

export interface HomeWeaknessItem {
  skill?: string
  weakness_type?: string
  topic_name?: string
  dimension_name?: string
  dimension_id?: string
  target_id?: string
  accuracy?: number
  accuracy_rate?: number
  questions?: number
  total_attempts?: number
  root_cause?: string
  grammar_knowledge?: {
    name_vi?: string
    name_en?: string
  }
}

interface GogoWeaknessStatusCardProps {
  weaknesses?: HomeWeaknessItem[]
  contextPerformance?: ContextPerformanceItem[]
  onViewAll?: () => void
  onPractice?: (path?: string) => void
}

function resolveSkillPracticePath(skill: string): string {
  const s = skill.toLowerCase()
  if (s === 'grammar') return '/grammar'
  if (s === 'reading') return '/reading'
  if (s === 'listening') return '/listening'
  if (s === 'writing') return '/writing'
  if (s === 'speaking') return '/speaking'
  if (s === 'pronunciation') return '/ipa'
  return '/practice/mistakes'
}

function getWeaknessIdentityKey(item: HomeWeaknessItem): string {
  const skill = String(item.skill || item.weakness_type || 'general').trim().toLowerCase()
  const dimension = String(
    item.dimension_id || item.target_id || item.dimension_name || item.topic_name || '',
  )
    .trim()
    .toLowerCase()
  return `${skill}-${dimension}`
}

export function GogoWeaknessStatusCard({
  weaknesses = [],
  contextPerformance = [],
  onViewAll,
  onPractice,
}: GogoWeaknessStatusCardProps) {
  const { isVietnamese } = useLanguage()
  const isVi = isVietnamese
  const [mode, setMode] = useState<'skill' | 'topic'>('skill')

  const deduplicatedWeaknesses = Array.from(
    weaknesses.reduce((map, item) => {
      const key = getWeaknessIdentityKey(item)
      const existing = map.get(key)
      if (!existing) {
        map.set(key, item)
        return map
      }
      const existingAttempts = existing.total_attempts ?? existing.questions ?? 0
      const nextAttempts = item.total_attempts ?? item.questions ?? 0
      const existingHasRootCause = Boolean(existing.root_cause)
      const nextHasRootCause = Boolean(item.root_cause)
      if (nextAttempts > existingAttempts || (!existingHasRootCause && nextHasRootCause)) {
        map.set(key, item)
      }
      return map
    }, new Map<string, HomeWeaknessItem>()).values(),
  )

  const sorted = [...deduplicatedWeaknesses].sort((a, b) => {
    const accA = a.accuracy_rate ?? a.accuracy ?? 100
    const accB = b.accuracy_rate ?? b.accuracy ?? 100
    const attA = a.total_attempts ?? a.questions ?? 0
    const attB = b.total_attempts ?? b.questions ?? 0
    const wrongA = Math.round(attA * Math.max(0, 100 - accA) / 100)
    const wrongB = Math.round(attB * Math.max(0, 100 - accB) / 100)
    if (wrongB !== wrongA) return wrongB - wrongA
    return accA - accB
  })
  const picked: HomeWeaknessItem[] = []
  const seenSkills = new Set<string>()
  const pickedKeys = new Set<string>()
  for (const item of sorted) {
    const sk = String(item.skill || item.weakness_type || '').toLowerCase()
    const identityKey = getWeaknessIdentityKey(item)
    if (sk && !seenSkills.has(sk)) {
      seenSkills.add(sk)
      pickedKeys.add(identityKey)
      picked.push(item)
    }
    if (picked.length >= 6) break
  }
  for (const item of sorted) {
    if (picked.length >= 6) break
    const identityKey = getWeaknessIdentityKey(item)
    if (!pickedKeys.has(identityKey)) {
      pickedKeys.add(identityKey)
      picked.push(item)
    }
  }

  const isUnclassifiedContext = (c: ContextPerformanceItem) => {
    const id = String(c.context_id || '').trim().toLowerCase()
    const name = String(c.context_name || '').trim().toLowerCase()
    return (
      !id ||
      id === 'general' ||
      id === 'unknown' ||
      id === 'unclassified' ||
      name.includes('chưa phân loại') ||
      name === 'unclassified'
    )
  }

  const weakTopics = [...contextPerformance]
    .filter((c) => !isUnclassifiedContext(c) && c.total_questions > 0 && c.accuracy < 100)
    .sort((a, b) => {
      const wrongA = Math.max(0, a.total_questions - a.correct_count)
      const wrongB = Math.max(0, b.total_questions - b.correct_count)
      if (wrongB !== wrongA) return wrongB - wrongA
      return a.accuracy - b.accuracy
    })
    .slice(0, 6)

  return (
    <div className="space-y-3 h-full flex flex-col">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h2 className="text-sm font-bold text-text-secondary uppercase tracking-wider">
          {isVi ? 'Lỗi sai cần ôn tập' : 'Mistakes to Review'}
        </h2>
        <div className="flex items-center gap-2">
          <div className="grid grid-cols-2 rounded-lg bg-surface-subtle p-0.5 border border-border/60">
            <button
              type="button"
              onClick={() => setMode('skill')}
              className={`px-3 py-1 text-[11px] font-semibold text-center whitespace-nowrap rounded-md cursor-pointer transition-colors ${
                mode === 'skill' ? 'bg-surface text-text-primary shadow-2xs' : 'text-text-tertiary hover:text-text-primary'
              }`}
            >
              {isVi ? 'Grammar & Kỹ năng' : 'Grammar & Skills'}
            </button>
            <button
              type="button"
              onClick={() => setMode('topic')}
              className={`px-3 py-1 text-[11px] font-semibold text-center whitespace-nowrap rounded-md cursor-pointer transition-colors ${
                mode === 'topic' ? 'bg-surface text-text-primary shadow-2xs' : 'text-text-tertiary hover:text-text-primary'
              }`}
            >
              {isVi ? 'Theo chủ đề' : 'By Topic'}
            </button>
          </div>
        </div>
      </div>

      <div className="rounded-3xl bg-surface border border-border p-5 sm:p-6 shadow-xs flex-1 flex flex-col justify-between space-y-4">
        {mode === 'skill' ? (
          picked.length > 0 ? (
            <div className="divide-y divide-border/60 flex-1">
              {picked.map((w) => {
                const rawAcc = w.accuracy_rate ?? w.accuracy ?? 0
                const accuracy = Math.round(rawAcc)
                const errorRate = Math.max(0, 100 - accuracy)
                const rawSkill = String(w.skill || w.weakness_type || '')
                const skillLabel = formatSkillName(rawSkill, isVi)
                const rawTitle = w.topic_name || w.dimension_name || w.target_id || w.dimension_id || skillLabel
                const title = formatDimensionName(rawTitle, isVi)
                const attempts = w.total_attempts ?? w.questions ?? 0
                const practicePath = resolveSkillPracticePath(rawSkill)

                const itemKey = getWeaknessIdentityKey(w)

                return (
                  <div key={itemKey} className="py-2.5 first:pt-0 last:pb-0 space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-surface-subtle text-text-secondary border border-border/60 shrink-0">
                          {skillLabel}
                        </span>
                        <span className="font-semibold text-text-primary truncate" title={title}>
                          {title}
                        </span>
                      </div>
                      <div className="flex items-center gap-2.5 shrink-0">
                        <span className="text-rose-600 font-bold text-[11px] tabular-nums">
                          {isVi ? `Sai ${errorRate}%` : `${errorRate}% err`}
                          {attempts > 0 ? ` (${attempts})` : ''}
                        </span>
                        {onPractice && (
                          <button
                            type="button"
                            onClick={() => onPractice(practicePath)}
                            className="text-[11px] font-semibold text-primary hover:underline cursor-pointer"
                          >
                            {isVi ? 'Ôn' : 'Review'}
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-surface-subtle overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          errorRate >= 50 ? 'bg-rose-500' : 'bg-amber-400 dark:bg-amber-500'
                        }`}
                        style={{ width: `${Math.min(100, Math.max(8, errorRate))}%` }}
                      />
                    </div>
                    {w.root_cause && (
                      <p className="text-[11px] text-text-tertiary line-clamp-1">{w.root_cause}</p>
                    )}
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="flex-1 min-h-[180px] flex flex-col items-center justify-center text-center p-6 space-y-3">
              <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6 stroke-[1.8]" />
              </div>
              <div className="space-y-1 max-w-xs">
                <h3 className="text-sm font-bold text-text-primary">
                  {isVi ? 'Chưa ghi nhận lỗi Grammar & Kỹ năng' : 'No Grammar & Skill mistakes recorded'}
                </h3>
                <p className="text-xs text-text-tertiary leading-relaxed">
                  {isVi
                    ? 'Hãy luyện tập các kỹ năng để hệ thống tổng hợp điểm yếu cần ôn tại đây.'
                    : 'Practice across skills so the system can highlight areas to review.'}
                </p>
              </div>
            </div>
          )
        ) : weakTopics.length > 0 ? (
          <div className="divide-y divide-border/60 flex-1">
            {weakTopics.map((topic) => {
              const errorRate = Math.max(0, 100 - Math.round(topic.accuracy))
              const wrongCount = Math.max(0, topic.total_questions - topic.correct_count)

              return (
                <div key={topic.context_id} className="py-2.5 first:pt-0 last:pb-0 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-text-primary truncate" title={topic.context_name}>
                      {topic.context_name}
                    </span>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <span className="text-rose-600 font-bold text-[11px] tabular-nums">
                        {isVi ? `Sai ${errorRate}%` : `${errorRate}% err`} ({wrongCount}/{topic.total_questions})
                      </span>
                      {onPractice && (
                        <button
                          type="button"
                          onClick={() => onPractice('/practice/mistakes')}
                          className="text-[11px] font-semibold text-primary hover:underline cursor-pointer"
                        >
                          {isVi ? 'Ôn' : 'Review'}
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-surface-subtle overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        errorRate >= 50 ? 'bg-rose-500' : 'bg-amber-400 dark:bg-amber-500'
                      }`}
                      style={{ width: `${Math.min(100, Math.max(8, errorRate))}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          <div className="flex-1 min-h-[180px] flex flex-col items-center justify-center text-center p-6 space-y-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6 stroke-[1.8]" />
            </div>
            <div className="space-y-1 max-w-xs">
              <h3 className="text-sm font-bold text-text-primary">
                {isVi ? 'Chưa ghi nhận lỗi theo chủ đề' : 'No topic mistakes recorded'}
              </h3>
              <p className="text-xs text-text-tertiary leading-relaxed">
                {isVi
                  ? 'Hoàn thành thêm bài luyện tập gắn chủ đề để xem thống kê lỗi tại đây.'
                  : 'Complete topic-tagged exercises to see topic mistake breakdowns.'}
              </p>
            </div>
          </div>
        )}

        {onViewAll && (
          <div className="pt-2.5 border-t border-border/60 flex items-center justify-end text-xs">
            <button
              type="button"
              onClick={onViewAll}
              className="font-semibold text-primary hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <span>{isVi ? 'Xem đầy đủ phân tích AI & từng kỹ năng' : 'View full AI & skill analysis'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
