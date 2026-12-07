// Thẻ chỉ số học tập với viền màu, icon và đường chân thẻ trang trí, không biểu diễn lịch sử dữ liệu.
import type { ReactNode } from 'react'
import type { LucideIcon } from 'lucide-react'

const themes = {
  amber: {
    strip: 'bg-amber-500',
    icon: 'border-amber-200/70 bg-amber-50 text-amber-600 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-400',
    foot: 'text-amber-500',
    hover: 'hover:border-amber-300/70',
  },
  blue: {
    strip: 'bg-blue-500',
    icon: 'border-blue-200/70 bg-blue-50 text-blue-600 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-400',
    foot: 'text-blue-500',
    hover: 'hover:border-blue-300/70',
  },
  orange: {
    strip: 'bg-orange-500',
    icon: 'border-orange-200/70 bg-orange-50 text-orange-600 dark:border-orange-800 dark:bg-orange-950/40 dark:text-orange-400',
    foot: 'text-orange-500',
    hover: 'hover:border-orange-300/70',
  },
  violet: {
    strip: 'bg-violet-500',
    icon: 'border-violet-200/70 bg-violet-50 text-violet-600 dark:border-violet-800 dark:bg-violet-950/40 dark:text-violet-400',
    foot: 'text-violet-500',
    hover: 'hover:border-violet-300/70',
  },
}

export function ProgressMetricCard({
  title,
  icon: Icon,
  color,
  value,
  secondary,
  badge,
  children,
}: {
  title: string
  icon: LucideIcon
  color: keyof typeof themes
  value: ReactNode
  secondary?: ReactNode
  badge?: ReactNode
  children: ReactNode
}) {
  const theme = themes[color]
  return (
    <section
      className={`relative flex min-w-0 min-h-44 flex-col overflow-hidden rounded-2xl border border-border/80 bg-card shadow-sm transition-[border-color,box-shadow] duration-200 hover:shadow-md ${theme.hover}`}
    >
      <span aria-hidden="true" className={`absolute inset-y-0 left-0 w-1 ${theme.strip}`} />
      <div className="flex flex-1 flex-col px-4 pt-4 pb-2 pl-5 sm:px-5 sm:pl-6">
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className={`flex size-8 shrink-0 items-center justify-center rounded-lg border ${theme.icon}`}
            >
              <Icon aria-hidden="true" className="size-4" />
            </span>
            <h2 className="min-w-0 text-xs font-semibold leading-5 text-text-secondary">{title}</h2>
          </div>
          {badge && (
            <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-border bg-surface-subtle px-2 py-0.5 text-[10px] font-semibold tabular-nums text-text-secondary">
              <span aria-hidden="true">•</span>
              {badge}
            </span>
          )}
        </div>
        <div className="mt-3 flex flex-wrap items-baseline gap-x-1.5 gap-y-1 tabular-nums">
          <span className="text-[28px] font-black leading-none tracking-tight text-text-primary">
            {value}
          </span>
          {secondary && (
            <span className="text-xs font-medium text-text-secondary">{secondary}</span>
          )}
        </div>
        <div className="mt-3 text-xs leading-5 text-text-secondary">{children}</div>
      </div>
      <div aria-hidden="true" className={`pointer-events-none mt-1 h-6 w-full ${theme.foot}`}>
        <svg viewBox="0 0 300 24" preserveAspectRatio="none" className="size-full">
          <path
            d="M0 17 Q75 15 150 17 T300 17 L300 24 L0 24Z"
            fill="currentColor"
            fillOpacity="0.08"
          />
          <path
            d="M0 17 Q75 15 150 17 T300 17"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeOpacity="0.7"
          />
        </svg>
      </div>
    </section>
  )
}
