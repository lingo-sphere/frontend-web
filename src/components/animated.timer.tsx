// Thành phần đồng hồ đếm ngược hoạt họa cho phòng thi trực tuyến sử dụng bộ đếm Counter.
'use client'

import { memo } from 'react'
import { Clock } from 'lucide-react'
import { Counter } from '@/components/counter'
import { cn } from '@/lib/utils'

export interface AnimatedTimerProps {
  seconds: number
  className?: string
  showIcon?: boolean
  size?: 'sm' | 'md' | 'lg'
  isWarningThreshold?: number
  criticalThreshold?: number
  digitFontSize?: number | string
  textColor?: string
}

export const AnimatedTimer = memo(function AnimatedTimer({
  seconds,
  className,
  showIcon = true,
  size = 'md',
  isWarningThreshold = 300,
  criticalThreshold = 60,
  digitFontSize,
  textColor,
}: AnimatedTimerProps) {
  const safeSeconds = Math.max(0, Math.floor(seconds))
  const hours = Math.floor(safeSeconds / 3600)
  const mins = Math.floor((safeSeconds % 3600) / 60)
  const secs = safeSeconds % 60
  const urgencyEnabled = isWarningThreshold > 0
  const effectiveCriticalThreshold = urgencyEnabled
    ? Math.max(0, Math.min(criticalThreshold, isWarningThreshold))
    : 0
  const isCritical =
    urgencyEnabled && effectiveCriticalThreshold > 0 && safeSeconds <= effectiveCriticalThreshold
  const isWarning = urgencyEnabled && !isCritical && safeSeconds <= isWarningThreshold

  const resolvedFontSize = digitFontSize ?? (size === 'lg' ? 18 : size === 'sm' ? 13 : 15)

  return (
    <div
      className={cn(
        'inline-flex items-center gap-2 rounded-xl px-3.5 py-1.5 transition-all border select-none font-mono shadow-2xs',
        isCritical
          ? 'bg-rose-500/15 border-rose-500/40 text-rose-600 dark:text-rose-400 animate-pulse'
          : isWarning
            ? 'bg-amber-500/10 border-amber-500/35 text-amber-700 dark:text-amber-400'
            : 'bg-surface-subtle/80 dark:bg-slate-800/60 border-border text-text-primary',
        className
      )}
    >
      {showIcon && (
        <Clock
          size={size === 'lg' ? 18 : size === 'sm' ? 14 : 16}
          className={cn(
            isCritical
              ? 'text-rose-500 dark:text-rose-400'
              : isWarning
                ? 'text-amber-600 dark:text-amber-400'
                : 'text-text-secondary'
          )}
        />
      )}

      <div
        className={cn(
          'inline-flex items-center font-bold tracking-tight',
          textColor
            ? textColor
            : isCritical
              ? 'text-rose-600 dark:text-rose-400'
              : isWarning
                ? 'text-amber-700 dark:text-amber-400'
                : 'text-text-primary'
        )}
      >
        {hours > 0 && (
          <>
            <Counter
              value={hours}
              minDigits={2}
              fontSize={resolvedFontSize}
              fontWeight={700}
              direction="down"
              duration={0.4}
              bounce={0.15}
              fade={0.15}
              gap={0}
              tabular
              motionBlur
              intro={false}
            />
            <span className="mx-0.5 font-bold opacity-70">:</span>
          </>
        )}
        <Counter
          value={mins}
          minDigits={2}
          fontSize={resolvedFontSize}
          fontWeight={700}
          direction="down"
          duration={0.4}
          bounce={0.15}
          fade={0.15}
          gap={0}
          tabular
          motionBlur
          intro={false}
        />
        <span className="mx-0.5 font-bold opacity-70">:</span>
        <Counter
          value={secs}
          minDigits={2}
          fontSize={resolvedFontSize}
          fontWeight={700}
          direction="down"
          duration={0.35}
          bounce={0.15}
          fade={0.15}
          gap={0}
          tabular
          motionBlur
          intro={false}
        />
      </div>
    </div>
  )
})
