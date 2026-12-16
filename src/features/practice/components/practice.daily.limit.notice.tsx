'use client'
import Link from 'next/link'
import { Crown, Sparkles, AlertTriangle } from 'lucide-react'
import { useLanguage } from '@/hooks/use.language'
import {
  usePracticeDailyLimit,
  type PracticeLimitCounter,
  type PracticeSkill,
} from '../hooks/use.practice.daily.limit'

export function PracticeDailyLimitNotice({ skill }: { skill: PracticeSkill }) {
  const counter = usePracticeDailyLimit(skill)
  const { isVietnamese: vi } = useLanguage()
  if (!counter) return null

  if (counter.is_unlimited) {
    return (
      <div
        role="status"
        className="my-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/25 bg-amber-500/5 px-4 py-2.5 text-sm text-text-secondary"
      >
        <span className="inline-flex items-center gap-2 font-medium text-text-primary">
          <Crown className="h-4 w-4 text-amber-500 shrink-0" />
          {vi ? 'Gói VIP: Không giới hạn lượt luyện tập hôm nay.' : 'VIP Plan: Unlimited practice today.'}
        </span>
      </div>
    )
  }

  const remaining = Math.max(0, counter.remaining ?? 0)
  const limit = counter.limit ?? 5
  const exhausted = remaining === 0
  const low = remaining === 1

  const boxTone = exhausted
    ? 'border-destructive/35 bg-destructive/10'
    : low
      ? 'border-amber-500/35 bg-amber-500/10'
      : 'border-border bg-surface-subtle'

  const pillTone = exhausted
    ? 'bg-destructive/15 text-destructive border-destructive/30'
    : low
      ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30'
      : 'bg-primary/10 text-primary border-primary/20'

  return (
    <div
      role="status"
      className={`my-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-sm ${boxTone}`}
    >
      <div className="flex flex-wrap items-center gap-2.5">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-bold tabular-nums ${pillTone}`}
        >
          {exhausted ? (
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
          ) : (
            <Sparkles className="h-3.5 w-3.5 shrink-0" />
          )}
          {exhausted
            ? vi
              ? `Hết lượt hôm nay (0/${limit})`
              : `Out of attempts today (0/${limit})`
            : vi
              ? `Còn ${remaining}/${limit} lượt hôm nay`
              : `${remaining}/${limit} left today`}
        </span>
        <span className="text-xs text-text-secondary">
          {skill === 'READING'
            ? vi
              ? 'Tính chung mọi dạng bài & giải thích lỗi AI · Làm mới lúc 0h (giờ Việt Nam).'
              : 'Includes all exercise types & AI error explanations · Resets at midnight (Vietnam time).'
            : vi
              ? 'Tính chung mọi dạng bài · Làm mới lúc 0h (giờ Việt Nam).'
              : 'Shared across exercise types · Resets at midnight (Vietnam time).'}
        </span>
      </div>
      <Link
        href="/upgrade"
        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold transition-colors ${
          exhausted
            ? 'bg-amber-500 text-white hover:bg-amber-600'
            : 'text-amber-600 dark:text-amber-400 hover:underline'
        }`}
      >
        <Crown className="h-3.5 w-3.5 shrink-0" />
        {vi ? 'Nâng cấp VIP' : 'Upgrade VIP'}
      </Link>
    </div>
  )
}

export function PracticeDailyLimitPill({
  counter,
  isVietnamese,
}: {
  counter?: PracticeLimitCounter
  isVietnamese: boolean
}) {
  if (!counter) return null
  if (counter.is_unlimited) {
    return (
      <span className="mt-1.5 inline-flex items-center gap-1 rounded-full border border-amber-500/25 bg-amber-500/10 px-2 py-0.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
        <Crown className="h-3 w-3 shrink-0" />
        {isVietnamese ? 'VIP · Không giới hạn' : 'VIP · Unlimited'}
      </span>
    )
  }
  const remaining = Math.max(0, counter.remaining ?? 0)
  const limit = counter.limit ?? 5
  const tone =
    remaining === 0
      ? 'border-destructive/30 bg-destructive/10 text-destructive'
      : remaining === 1
        ? 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300'
        : 'border-primary/20 bg-primary/10 text-primary'

  return (
    <span
      className={`mt-1.5 inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold tabular-nums ${tone}`}
    >
      {remaining === 0
        ? isVietnamese
          ? `Hết lượt hôm nay (0/${limit})`
          : `0/${limit} left today`
        : isVietnamese
          ? `Còn ${remaining}/${limit} lượt hôm nay`
          : `${remaining}/${limit} left today`}
    </span>
  )
}
