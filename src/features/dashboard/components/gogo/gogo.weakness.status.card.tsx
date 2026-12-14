// Component hiển thị lỗi sai & điểm yếu theo Kỹ năng/Grammar và theo Chủ đề trên trang Home.
'use client'

import { useState } from 'react'
import { CheckCircle2, ArrowRight } from 'lucide-react'
import { useLanguage } from '@/hooks/use.language'
import { formatSkillName, formatDimensionName, resolveDimensionLabel } from '@/features/progress/components/progress.helpers'
import type { ContextPerformanceItem } from '@/features/progress/services/progress.service'

export interface HomeWeaknessItem {
  skill?: string
  domain?: string
  weakness_type?: string
  topic_name?: string
  dimension_name?: string
  dimension_id?: string
  target_id?: string
  target_aliases?: string[]
  accuracy?: number
  accuracy_rate?: number
  questions?: number
  total_attempts?: number
  total_mistakes?: number
  root_cause?: string
  diagnosis_source?: string
  ai_insights?: {
    root_cause?: string
    exam_trap?: string
    context_hint?: string
    suggested_fix?: string
  }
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

const KNOWN_SKILLS = new Set([
  'grammar',
  'reading',
  'listening',
  'writing',
  'speaking',
  'pronunciation',
  'vocabulary',
])

function resolveWeaknessSkill(item: HomeWeaknessItem): string {
  const skillCandidate = String(item.skill || item.domain || '').trim().toLowerCase()
  if (KNOWN_SKILLS.has(skillCandidate)) return skillCandidate
  const typeCandidate = String(item.weakness_type || '').trim().toLowerCase()
  if (KNOWN_SKILLS.has(typeCandidate)) return typeCandidate
  return skillCandidate || typeCandidate || 'general'
}

function resolveSkillPracticePath(skill: string, item?: HomeWeaknessItem): string {
  const existingUrl = (item as (HomeWeaknessItem & { practice_action_url?: string }) | undefined)
    ?.practice_action_url
  if (existingUrl && existingUrl.startsWith('/') && existingUrl.includes('?')) {
    return existingUrl
  }
  const s = skill.toLowerCase()
  const rawTarget = String(item?.target_id || item?.dimension_id || '').trim()
  const topicLabel = String(item?.topic_name || item?.dimension_name || '').trim()

  if (s === 'grammar') {
    return rawTarget && rawTarget !== 'general'
      ? `/grammar?grammar_knowledge_id=${encodeURIComponent(rawTarget)}${topicLabel ? `&topic_name=${encodeURIComponent(topicLabel)}` : ''}`
      : '/grammar'
  }
  if (s === 'reading') {
    const normalizedTarget = rawTarget.toUpperCase().replace(/[\s-]+/g, '_')
    const canonicalTarget = normalizedTarget === 'PARAGRAPH_MATCHING' ? 'INFO_MATCHING' : rawTarget
    return canonicalTarget && canonicalTarget !== 'general'
      ? `/reading?exercise_type=${encodeURIComponent(canonicalTarget)}${topicLabel ? `&topic_name=${encodeURIComponent(topicLabel)}` : ''}`
      : '/reading'
  }
  if (s === 'listening') {
    const upper = rawTarget.toUpperCase().replace(/[\s-]+/g, '_')
    if (upper.includes('DICTATION')) return '/listening?tab=DICTATION'
    const partMatch = /^(?:LISTENING_)?PART_?([1-4])$/.exec(upper)
    if (partMatch) return `/listening?tab=PART_${partMatch[1]}`
    return '/listening'
  }
  if (s === 'writing') return '/writing'
  if (s === 'speaking') return '/speaking'
  if (s === 'pronunciation') {
    const cleanSym = rawTarget.replace(/^\/+|\/+$/g, '').trim()
    return cleanSym && cleanSym !== 'general' && cleanSym.length <= 12
      ? `/ipa?phoneme=${encodeURIComponent(cleanSym)}&action=practice`
      : '/ipa'
  }
  if (s === 'vocabulary') return '/vocabulary/learn/wrong-words'
  return '/practice/mistakes'
}

function isGenericRulesBoilerplate(text: string): boolean {
  return text.trim().toLowerCase().startsWith('chưa đủ bằng chứng')
}

function resolveRootCause(item: HomeWeaknessItem): string | undefined {
  const aiCause = item.ai_insights?.root_cause?.trim()
  if (aiCause && !isGenericRulesBoilerplate(aiCause)) return aiCause
  if (item.diagnosis_source === 'RULES') return undefined
  const fallback = item.root_cause?.trim()
  if (!fallback || isGenericRulesBoilerplate(fallback)) return undefined
  return fallback
}

function getWeaknessIdentityKey(item: HomeWeaknessItem): string {
  const skill = resolveWeaknessSkill(item)
  const dimension = String(
    item.dimension_id || item.target_id || item.topic_name || item.dimension_name || '',
  )
    .trim()
    .toLowerCase()
  return `${skill}:${dimension}`
}

function getWeaknessNameKey(item: HomeWeaknessItem): string | null {
  const skill = resolveWeaknessSkill(item)
  const name = String(item.topic_name || item.dimension_name || '').trim().toLowerCase()
  return name ? `${skill}:name:${name}` : null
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

  const skillWeaknesses = weaknesses.filter((item) => {
    const wt = String(item.weakness_type || '').trim().toLowerCase()
    const sk = String(item.skill || item.domain || '').trim().toLowerCase()
    return wt !== 'context' && sk !== 'context'
  })

  const deduplicatedWeaknesses: HomeWeaknessItem[] = []
  const indexByKey = new Map<string, number>()

  for (const item of skillWeaknesses) {
    const skill = resolveWeaknessSkill(item)
    const idKey = getWeaknessIdentityKey(item)
    const nameKey = getWeaknessNameKey(item)
    const aliases = Array.isArray(item.target_aliases)
      ? item.target_aliases
          .map((a) => String(a || '').trim().toLowerCase())
          .filter(Boolean)
          .map((a) => `${skill}:${a}`)
      : []

    const existingIdx =
      indexByKey.get(idKey) ??
      (nameKey ? indexByKey.get(nameKey) : undefined) ??
      aliases.map((a) => indexByKey.get(a)).find((v) => v !== undefined)

    if (existingIdx !== undefined) {
      const existing = deduplicatedWeaknesses[existingIdx]
      const existingSkill = resolveWeaknessSkill(existing)
      const existingAttempts = existing.total_attempts ?? existing.questions ?? 0
      const nextAttempts = item.total_attempts ?? item.questions ?? 0
      const existingRootCause = resolveRootCause(existing)
      const nextRootCause = resolveRootCause(item)
      const preferIncoming =
        nextAttempts > existingAttempts ||
        (!existingRootCause && Boolean(nextRootCause)) ||
        (typeof existing.total_mistakes !== 'number' && typeof item.total_mistakes === 'number')

      deduplicatedWeaknesses[existingIdx] = preferIncoming
        ? {
            ...existing,
            ...item,
            skill: KNOWN_SKILLS.has(skill) ? skill : existingSkill,
            ai_insights: item.ai_insights || existing.ai_insights,
            grammar_knowledge: item.grammar_knowledge || existing.grammar_knowledge,
            root_cause: nextRootCause || existingRootCause,
            total_mistakes:
              typeof item.total_mistakes === 'number'
                ? item.total_mistakes
                : existing.total_mistakes,
          }
        : {
            ...item,
            ...existing,
            skill: KNOWN_SKILLS.has(existingSkill) ? existingSkill : skill,
            ai_insights: existing.ai_insights || item.ai_insights,
            grammar_knowledge: existing.grammar_knowledge || item.grammar_knowledge,
            root_cause: existingRootCause || nextRootCause,
            total_mistakes:
              typeof existing.total_mistakes === 'number'
                ? existing.total_mistakes
                : item.total_mistakes,
          }
      indexByKey.set(idKey, existingIdx)
      if (nameKey) indexByKey.set(nameKey, existingIdx)
      aliases.forEach((a) => indexByKey.set(a, existingIdx))
      continue
    }

    const nextIdx = deduplicatedWeaknesses.length
    deduplicatedWeaknesses.push(item)
    indexByKey.set(idKey, nextIdx)
    if (nameKey) indexByKey.set(nameKey, nextIdx)
    aliases.forEach((a) => indexByKey.set(a, nextIdx))
  }

  const sorted = [...deduplicatedWeaknesses].sort((a, b) => {
    const accA = a.accuracy_rate ?? a.accuracy ?? 100
    const accB = b.accuracy_rate ?? b.accuracy ?? 100
    const attA = a.total_attempts ?? a.questions ?? 0
    const attB = b.total_attempts ?? b.questions ?? 0
    const wrongA =
      typeof a.total_mistakes === 'number'
        ? a.total_mistakes
        : Math.round((attA * Math.max(0, 100 - accA)) / 100)
    const wrongB =
      typeof b.total_mistakes === 'number'
        ? b.total_mistakes
        : Math.round((attB * Math.max(0, 100 - accB)) / 100)
    if (wrongB !== wrongA) return wrongB - wrongA
    return accA - accB
  })
  const picked: HomeWeaknessItem[] = []
  const seenSkills = new Set<string>()
  const pickedItems = new Set<HomeWeaknessItem>()
  for (const item of sorted) {
    const sk = resolveWeaknessSkill(item)
    if (sk && !seenSkills.has(sk)) {
      seenSkills.add(sk)
      pickedItems.add(item)
      picked.push(item)
    }
    if (picked.length >= 6) break
  }
  for (const item of sorted) {
    if (picked.length >= 6) break
    if (!pickedItems.has(item)) {
      pickedItems.add(item)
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
              {picked.map((w, idx) => {
                const rawAcc = w.accuracy_rate ?? w.accuracy ?? 0
                const accuracy = Math.round(rawAcc)
                const errorRate = Math.max(0, 100 - accuracy)
                const rawSkill = resolveWeaknessSkill(w)
                const skillLabel = formatSkillName(rawSkill, isVi)
                const rawTitle = w.grammar_knowledge
                  ? (isVi
                      ? w.grammar_knowledge.name_vi || w.grammar_knowledge.name_en || w.topic_name || w.dimension_name
                      : w.grammar_knowledge.name_en || w.grammar_knowledge.name_vi || w.topic_name || w.dimension_name) ||
                    skillLabel
                  : w.topic_name || w.dimension_name || skillLabel
                const title = formatDimensionName(rawTitle, isVi)
                const attempts = w.total_attempts ?? w.questions ?? 0
                const practicePath = resolveSkillPracticePath(rawSkill, w)
                const rootCause = resolveRootCause(w)

                const itemKey = `${getWeaknessIdentityKey(w)}-${idx}`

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
                    {rootCause && (
                      <p className="text-[11px] text-text-tertiary line-clamp-1">{rootCause}</p>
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
              const topicLabel = resolveDimensionLabel(topic.context_name, topic.context_id, isVi)

              return (
                <div key={topic.context_id} className="py-2.5 first:pt-0 last:pb-0 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-text-primary truncate" title={topicLabel}>
                      {topicLabel}
                    </span>
                    <div className="flex items-center gap-2.5 shrink-0">
                      <span className="text-rose-600 font-bold text-[11px] tabular-nums">
                        {isVi ? `Sai ${errorRate}%` : `${errorRate}% err`} ({wrongCount}/{topic.total_questions})
                      </span>
                      {onPractice && (
                        <button
                          type="button"
                          onClick={() =>
                            onPractice(
                              `/practice/mistakes?topic=${encodeURIComponent(topicLabel)}`,
                            )
                          }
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
