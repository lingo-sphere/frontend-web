import type { User } from '@/types/api.types'
import type { WritingExercise } from '@/features/practice/types/writing'

export const WRITING_DRAFT_PREFIX = 'writing-review-draft:'
const WRITING_DRAFT_META_PREFIX = 'writing-draft-meta:'
export const WRITING_DRAFT_EVENT = 'writing-review-draft-change'

export const FREE_WRITING_DRAFT_LIMIT = 3
export const VIP_WRITING_DRAFT_LIMIT = 10

export interface WritingDraftSummary {
  key: string
  exerciseId: string
  title: string
  level?: string
  wordCount: number
  updatedAt: number
  url: string
}

export function isWritingVipUser(user?: Pick<User, 'is_premium' | 'subscription_expires_at' | 'role'> | null): boolean {
  if (!user) return false
  return Boolean(
    user.is_premium ||
      (user.subscription_expires_at && new Date(user.subscription_expires_at) > new Date()) ||
      user.role === 'INSTRUCTOR' ||
      user.role === 'ADMIN',
  )
}

export function getWritingDraftLimit(user?: Pick<User, 'is_premium' | 'subscription_expires_at' | 'role'> | null): number {
  return isWritingVipUser(user) ? VIP_WRITING_DRAFT_LIMIT : FREE_WRITING_DRAFT_LIMIT
}

function parseDraftKey(key: string): { userId: string; scope: string; exerciseId: string } | null {
  if (!key.startsWith(WRITING_DRAFT_PREFIX)) return null
  const withoutPrefix = key.slice(WRITING_DRAFT_PREFIX.length)
  const firstColon = withoutPrefix.indexOf(':')
  const lastColon = withoutPrefix.lastIndexOf(':')
  if (firstColon <= 0 || lastColon <= firstColon) return null
  const userId = withoutPrefix.slice(0, firstColon)
  const scope = withoutPrefix.slice(firstColon + 1, lastColon)
  const exerciseId = withoutPrefix.slice(lastColon + 1)
  if (!userId || !scope || !exerciseId) return null
  return { userId, scope, exerciseId }
}

function readMeta(userId: string): Record<string, number> {
  if (typeof window === 'undefined') return {}
  try {
    const raw = localStorage.getItem(`${WRITING_DRAFT_META_PREFIX}${userId}`)
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? parsed : {}
  } catch {
    return {}
  }
}

function writeMeta(userId: string, meta: Record<string, number>) {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(`${WRITING_DRAFT_META_PREFIX}${userId}`, JSON.stringify(meta))
  } catch {
    // Ignore quota errors on metadata
  }
}

export function recordWritingDraftMeta(key: string, maxDrafts: number) {
  if (typeof window === 'undefined') return
  const parsed = parseDraftKey(key)
  if (!parsed) return
  const { userId } = parsed
  const meta = readMeta(userId)
  meta[key] = Date.now()

  const userPrefix = `${WRITING_DRAFT_PREFIX}${userId}:`
  const activeEntries: Array<{ key: string; updatedAt: number }> = []
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i)
    if (!k || !k.startsWith(userPrefix)) continue
    const content = localStorage.getItem(k) || ''
    if (!content.trim()) continue
    activeEntries.push({ key: k, updatedAt: meta[k] ?? 0 })
  }

  if (activeEntries.length > maxDrafts) {
    activeEntries.sort((a, b) => b.updatedAt - a.updatedAt)
    for (const stale of activeEntries.slice(maxDrafts)) {
      try {
        localStorage.removeItem(stale.key)
      } catch {
        // Ignore storage errors
      }
      delete meta[stale.key]
    }
  }

  writeMeta(userId, meta)
}

export function removeWritingDraftMeta(key: string) {
  if (typeof window === 'undefined') return
  const parsed = parseDraftKey(key)
  try {
    localStorage.removeItem(key)
  } catch {
    // Ignore storage errors
  }
  if (parsed) {
    const meta = readMeta(parsed.userId)
    if (key in meta) {
      delete meta[key]
      writeMeta(parsed.userId, meta)
    }
  }
  window.dispatchEvent(new Event(WRITING_DRAFT_EVENT))
}

function buildWorkspaceUrl(exerciseId: string, scope: string): string {
  if (scope === 'practice') return `/writing/workspace/${exerciseId}`
  if (scope.startsWith('attempt:')) {
    const attemptId = scope.slice('attempt:'.length)
    return `/writing/workspace/${exerciseId}?attempt=${encodeURIComponent(attemptId)}`
  }
  return `/writing/workspace/${exerciseId}?review_session=${encodeURIComponent(scope)}`
}

export function listWritingDrafts(
  userId: string | undefined,
  exercises: WritingExercise[],
  maxDrafts: number,
): WritingDraftSummary[] {
  if (typeof window === 'undefined' || !userId) return []
  const userPrefix = `${WRITING_DRAFT_PREFIX}${userId}:`
  const meta = readMeta(userId)
  let metaDirty = false
  const exerciseMap = new Map(exercises.map((ex) => [ex.id, ex]))
  const drafts: WritingDraftSummary[] = []

  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i)
    if (!key || !key.startsWith(userPrefix)) continue
    const raw = localStorage.getItem(key) || ''
    const trimmed = raw.trim()
    if (!trimmed) continue

    const parsed = parseDraftKey(key)
    if (!parsed) continue
    const ex = exerciseMap.get(parsed.exerciseId)
    if (!ex) continue

    if (!meta[key]) {
      meta[key] = Date.now()
      metaDirty = true
    }

    drafts.push({
      key,
      exerciseId: parsed.exerciseId,
      title: ex.title,
      level: ex.cefr_level || ex.writing_level,
      wordCount: trimmed.split(/\s+/).filter(Boolean).length,
      updatedAt: meta[key],
      url: buildWorkspaceUrl(parsed.exerciseId, parsed.scope),
    })
  }

  if (metaDirty) writeMeta(userId, meta)

  drafts.sort((a, b) => b.updatedAt - a.updatedAt)
  return drafts.slice(0, maxDrafts)
}
