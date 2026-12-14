// Giao diện bước 1 chọn gói thời hạn nâng cấp VIP kèm tóm tắt đơn hàng và nút thanh toán VietQR.
'use client'

import {
  AlertCircle,
  ArrowRight,
  Check,
  Clock,
  Crown,
  Landmark,
  Loader2,
  QrCode,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { Button } from '@/components/button'
import type { Plan } from '@/features/upgrade/components/upgrade.data'
import { tUi } from '@/i18n/ui.text'

interface UpgradeSelectPlanStepProps {
  plans: Plan[]
  selectedPlan: string
  onSelectPlan: (id: string) => void
  isPremium: boolean
  userPlan?: string | null
  calculatedNewExpiry: string
  isSubmitting: boolean
  onSubmitOrder: () => void
  errorMessage: string | null
  isVi: boolean
}

export function UpgradeSelectPlanStep({
  plans,
  selectedPlan,
  onSelectPlan,
  isPremium,
  userPlan,
  calculatedNewExpiry,
  isSubmitting,
  onSubmitOrder,
  errorMessage,
  isVi,
}: UpgradeSelectPlanStepProps) {
  const locale = isVi ? 'vi-VN' : 'en-US'
  const activePlan =
    plans.find((plan) => plan.id === selectedPlan) ?? plans[0] ?? null
  const activeSavings =
    activePlan?.originalPrice && activePlan.originalPrice > activePlan.price
      ? activePlan.originalPrice - activePlan.price
      : 0

  return (
    <div className="flex h-full flex-col justify-between gap-5">
      <div className="space-y-4">
        {errorMessage && (
          <div className="flex items-center gap-2.5 rounded-2xl border border-rose-500/25 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-600 dark:text-rose-400">
            <AlertCircle size={16} className="shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h3 className="text-base font-black tracking-tight text-text-primary sm:text-lg">
              {isVi ? 'Chọn gói thời hạn phù hợp' : 'Choose Your VIP Plan'}
            </h3>
            <p className="mt-0.5 text-xs text-text-secondary">
              {isVi
                ? 'Chuyển khoản 1 lần qua VietQR, không tự động trừ tiền định kỳ'
                : 'One-time VietQR payment with zero recurring auto-charges'}
            </p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full border border-indigo-500/20 bg-indigo-500/8 px-2.5 py-1 text-[11px] font-bold text-indigo-600 dark:text-indigo-400">
            <Sparkles size={11} />
            <span>{isVi ? 'Bảo lưu & nâng cấp linh hoạt' : 'Flexible upgrade'}</span>
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3.5 pt-1 sm:grid-cols-2">
          {plans.map((plan) => {
            const isSelected = selectedPlan === plan.id
            const isLifetime = plan.cycle === 'LIFETIME'
            const savings =
              plan.originalPrice && plan.originalPrice > plan.price
                ? plan.originalPrice - plan.price
                : 0

            return (
              <label
                key={plan.id}
                className={`group relative flex cursor-pointer flex-col justify-between rounded-2xl border-2 p-4 transition-all duration-200 select-none ${
                  isSelected
                    ? isLifetime
                      ? 'border-amber-500 bg-gradient-to-br from-amber-500/[0.11] via-orange-500/[0.04] to-surface shadow-lg shadow-amber-500/15 ring-1 ring-amber-500/25'
                      : 'border-primary bg-gradient-to-br from-primary/[0.09] via-indigo-500/[0.03] to-surface shadow-lg shadow-primary/15 ring-1 ring-primary/20'
                    : 'border-border bg-surface hover:-translate-y-0.5 hover:border-primary/45 hover:shadow-md'
                }`}
              >
                <input
                  type="radio"
                  name="plan"
                  value={plan.id}
                  checked={isSelected}
                  onChange={() => onSelectPlan(plan.id)}
                  className="sr-only"
                />

                {plan.recommended && (
                  <div className="absolute -top-2.5 left-3.5 inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 px-2.5 py-0.5 text-[10px] font-black tracking-wide text-white shadow-md shadow-orange-500/30">
                    <Sparkles size={10} />
                    <span>{isVi ? 'PHỔ BIẾN NHẤT' : 'BEST VALUE'}</span>
                  </div>
                )}

                {!plan.recommended && isLifetime && (
                  <div className="absolute -top-2.5 left-3.5 inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-slate-900 to-amber-700 px-2.5 py-0.5 text-[10px] font-black tracking-wide text-amber-200 shadow-md">
                    <Crown size={10} className="fill-amber-300 text-amber-300" />
                    <span>{isVi ? 'TRỌN ĐỜI VIP' : 'LIFETIME VIP'}</span>
                  </div>
                )}

                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-all ${
                          isSelected
                            ? isLifetime
                              ? 'border-amber-500 bg-amber-500 text-white shadow-xs'
                              : 'border-primary bg-primary text-white shadow-xs'
                            : 'border-border bg-surface-subtle group-hover:border-primary/50'
                        }`}
                      >
                        {isSelected && <Check className="h-3 w-3 stroke-[3]" />}
                      </span>
                      <span className="text-sm font-extrabold text-text-primary">
                        {isVi ? plan.duration.vi : plan.duration.en}
                      </span>
                    </div>

                    {plan.discount && (
                      <span
                        className={`rounded-lg px-2 py-0.5 text-[10px] font-black tracking-tight ${
                          isSelected
                            ? isLifetime
                              ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300'
                              : 'bg-primary text-white'
                            : 'bg-indigo-500/12 text-indigo-600 dark:text-indigo-400'
                        }`}
                      >
                        {plan.discount}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                    <p className="text-xl font-black tracking-tight text-text-primary tabular-nums sm:text-[22px]">
                      {plan.price.toLocaleString(locale)} {tUi('đ')}
                    </p>
                    {plan.originalPrice && (
                      <p className="text-xs font-medium text-text-tertiary line-through tabular-nums">
                        {plan.originalPrice.toLocaleString(locale)} {tUi('đ')}
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between gap-2 border-t border-border/60 pt-2.5 text-[11px]">
                  <span className="font-semibold text-text-secondary">
                    {isVi ? plan.perMonth.vi : plan.perMonth.en}
                  </span>
                  {savings > 0 && (
                    <span className="font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">
                      {isVi ? 'Tiết kiệm ' : 'Save '}
                      {savings.toLocaleString(locale)}{tUi('đ')}
                    </span>
                  )}
                </div>
              </label>
            )
          })}
        </div>
      </div>

      <div className="space-y-3.5">
        {activePlan && (
          <div className="rounded-2xl border border-border/80 bg-surface-subtle/75 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-0.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-text-tertiary">
                  {isVi ? 'Gói đang chọn' : 'Selected Plan'}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-extrabold text-text-primary">
                    LingoSphere VIP •{' '}
                    {isVi ? activePlan.duration.vi : activePlan.duration.en}
                  </span>
                  {activeSavings > 0 && (
                    <span className="rounded-full bg-emerald-500/12 px-2 py-0.5 text-[10px] font-extrabold text-emerald-600 dark:text-emerald-400 tabular-nums">
                      {isVi ? 'Tiết kiệm ' : 'Save '}
                      {activeSavings.toLocaleString(locale)}{tUi('đ')}
                    </span>
                  )}
                </div>
              </div>

              <div className="text-right">
                <p className="text-[11px] font-medium text-text-tertiary">
                  {isVi ? 'Tổng thanh toán' : 'Total due'}
                </p>
                <p className="text-xl font-black tracking-tight text-primary tabular-nums">
                  {activePlan.price.toLocaleString(locale)} {tUi('đ')}
                </p>
              </div>
            </div>

            {isPremium && userPlan !== 'LIFETIME' && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-2.5 text-xs">
                <span className="inline-flex items-center gap-1.5 text-text-secondary">
                  <Sparkles size={13} className="text-amber-500 shrink-0" />
                  <span>
                    {isVi
                      ? 'Thời hạn mới sau khi cộng dồn:'
                      : 'Accumulated expiry after renewal:'}
                  </span>
                </span>
                <span className="font-extrabold text-primary">
                  {calculatedNewExpiry}
                </span>
              </div>
            )}
          </div>
        )}

        <Button
          disabled={isSubmitting}
          className="h-12 w-full rounded-2xl bg-gradient-to-r from-[#232DC4] via-[#2c34d6] to-[#4f46e5] text-sm font-extrabold text-white shadow-xl shadow-indigo-600/25 transition-all hover:scale-[1.01] hover:brightness-110 active:scale-[0.99] cursor-pointer"
          onClick={onSubmitOrder}
        >
          {isSubmitting ? (
            <span className="flex items-center justify-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>
                {isVi ? 'Đang khởi tạo mã VietQR...' : 'Generating VietQR...'}
              </span>
            </span>
          ) : (
            <span className="flex items-center justify-center gap-2">
              <QrCode size={18} />
              <span>
                {isPremium
                  ? isVi
                    ? 'Gia hạn gói VIP qua VietQR Tự Động'
                    : 'Renew VIP via Automatic VietQR'
                  : isVi
                    ? 'Thanh toán qua VietQR Tự Động'
                    : 'Proceed to VietQR Payment'}
              </span>
              <ArrowRight size={16} />
            </span>
          )}
        </Button>

        <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-[11px] font-semibold text-text-secondary">
          <span className="inline-flex items-center gap-1.5 text-indigo-600 dark:text-indigo-400">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>{isVi ? 'Đối soát tự động 100%' : '100% Automated'}</span>
          </span>
          <span className="inline-flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
            <Clock className="h-3.5 w-3.5" />
            <span>
              {isVi ? 'Kích hoạt VIP sau 2 giây' : 'Instant activation'}
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
            <Landmark className="h-3.5 w-3.5" />
            <span>{isVi ? 'Hỗ trợ 40+ ngân hàng VN' : 'All VN Banks'}</span>
          </span>
        </div>
      </div>
    </div>
  )
}
