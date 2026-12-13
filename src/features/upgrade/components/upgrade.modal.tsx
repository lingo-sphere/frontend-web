// Modal nâng cấp gói thành viên LingoSphere Premium VIP bố cục 2 cột rộng rãi và sang trọng.
'use client'

import { useEffect } from 'react'
import { ViewportOverlay } from '@/components/viewport.overlay'
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Crown,
  ShieldCheck,
  Sparkles,
  X,
  Zap,
} from 'lucide-react'
import { getBenefits } from '@/features/upgrade/components/upgrade.data'
import { UpgradeSelectPlanStep } from '@/features/upgrade/components/upgrade.plan'
import { UpgradePaymentQrStep } from '@/features/upgrade/components/upgrade.qr'
import { UpgradeSuccessView } from '@/features/upgrade/components/upgrade.success.view'
import { useUpgradePayment } from '@/features/upgrade/hooks/use.upgrade.payment'

interface UpgradeModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function UpgradeModal({ open, onOpenChange }: UpgradeModalProps) {
  const {
    isVietnamese,
    selectedPlan,
    setSelectedPlan,
    step,
    setStep,
    isSubmitting,
    isCheckingStatus,
    order,
    copiedField,
    errorMessage,
    plans,
    user,
    isPremium,
    remainingTimeText,
    formattedCurrentExp,
    calculateNewExpiryDate,
    stopAllTimers,
    handleCreateOrder,
    handleManualCheck,
    handleCopy,
    formattedTime,
  } = useUpgradePayment({ open, onOpenChange })

  const handleClose = () => {
    stopAllTimers()
    onOpenChange(false)
  }

  useEffect(() => {
    if (!open) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        stopAllTimers()
        onOpenChange(false)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    // Khóa cuộn trang nền khi modal đang mở
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [open, onOpenChange, stopAllTimers])

  if (!open) return null

  const benefits = getBenefits(isVietnamese)
  const currentStepIndex =
    step === 'SELECT_PLAN' ? 1 : step === 'PAYMENT_QR' ? 2 : 3

  const currentPlanBadgeLabel =
    user?.subscription_plan === 'LIFETIME'
      ? isVietnamese
        ? 'Vĩnh viễn'
        : 'Lifetime'
      : user?.subscription_plan === 'YEARLY'
        ? isVietnamese
          ? 'Gói 1 Năm'
          : '1 Year'
        : user?.subscription_plan === 'QUARTERLY'
          ? isVietnamese
            ? 'Gói 3 Tháng'
            : '3 Months'
          : isVietnamese
            ? 'Gói 1 Tháng'
            : '1 Month'

  // Đưa modal ra body để phủ toàn màn hình, nằm trên cả header và sidebar
  return (
    <ViewportOverlay
      role="dialog"
      aria-modal="true"
      aria-label="LingoSphere Premium VIP"
      className="fixed inset-0 z-[1000] overflow-y-auto overscroll-contain"
    >
      <div
        onClick={() => {
          if (step === 'SELECT_PLAN') {
            handleClose()
          }
        }}
        className="fixed inset-0 bg-slate-950/70 backdrop-blur-md transition-opacity animate-in fade-in duration-200"
      />

      <div className="flex min-h-full items-center justify-center p-3 sm:p-5 lg:p-6">
        <div className="relative w-full max-w-[960px] overflow-hidden rounded-[28px] bg-transparent text-left shadow-[0_32px_90px_-16px_rgba(15,23,42,0.55)] transition-all duration-300 animate-in zoom-in-95 fade-in">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            <aside className="relative flex flex-col justify-between overflow-hidden rounded-t-[28px] lg:rounded-t-none lg:rounded-l-[28px] bg-gradient-to-br from-[#121036] via-[#1c1a54] to-[#2b2068] p-6 text-white sm:p-7 lg:col-span-5">
              <div className="pointer-events-none absolute -right-14 -top-16 h-56 w-56 rounded-full bg-amber-400/25 blur-3xl" />
              <div className="pointer-events-none absolute -bottom-20 -left-16 h-60 w-60 rounded-full bg-indigo-500/30 blur-3xl" />
              <div className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-amber-300/60 to-transparent" />

              <div className="relative z-10 space-y-5">
                <div className="flex items-start gap-3.5">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-300 via-amber-400 to-orange-500 text-slate-950 shadow-lg shadow-amber-500/30 ring-4 ring-amber-400/20">
                    <Crown className="h-6 w-6 fill-slate-950/90 text-slate-950" />
                  </div>
                  <div className="min-w-0">
                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/35 bg-amber-400/15 px-2.5 py-0.5 text-[10px] font-black uppercase tracking-wider text-amber-200">
                      <Sparkles size={10} />
                      <span>
                        {isPremium
                          ? isVietnamese
                            ? 'Thành viên VIP'
                            : 'Active VIP'
                          : isVietnamese
                            ? 'Đặc quyền cao cấp'
                            : 'Premium Access'}
                      </span>
                    </span>
                    <h2 className="mt-1 text-xl font-black tracking-tight text-white">
                      LingoSphere Premium VIP
                    </h2>
                    <p className="mt-0.5 text-xs leading-relaxed text-indigo-100/80">
                      {isVietnamese
                        ? 'Mở khóa toàn bộ hệ sinh thái học tiếng Anh & AI không giới hạn'
                        : 'Unlock the full English & AI learning ecosystem without limits'}
                    </p>
                  </div>
                </div>

                {isPremium && (
                  <div className="rounded-2xl border border-amber-300/30 bg-white/8 p-3.5 backdrop-blur-md">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
                        <CheckCircle2 size={13} />
                        <span>
                          {isVietnamese ? 'Gói VIP hiện tại' : 'Current VIP'}
                        </span>
                      </span>
                      <span className="rounded-full bg-amber-400/20 px-2.5 py-0.5 text-[10px] font-bold text-amber-200">
                        {currentPlanBadgeLabel}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm font-black text-white">
                      {remainingTimeText}
                    </p>
                    {formattedCurrentExp && user?.subscription_plan !== 'LIFETIME' && (
                      <p className="mt-0.5 text-[11px] text-indigo-200/80">
                        {isVietnamese ? 'Hết hạn hiện tại: ' : 'Current expiry: '}
                        <span className="font-bold text-white">
                          {formattedCurrentExp}
                        </span>
                      </p>
                    )}
                  </div>
                )}

                <div className="space-y-2.5">
                  <p className="text-[11px] font-extrabold uppercase tracking-widest text-indigo-200/75">
                    {isVietnamese
                      ? 'Quyền lợi học viên VIP'
                      : 'VIP Member Privileges'}
                  </p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
                    {benefits.map((benefit) => {
                      const IconComponent = benefit.icon
                      return (
                        <div
                          key={benefit.title}
                          className="group flex items-start gap-3 rounded-2xl border border-white/10 bg-white/[0.06] p-2.5 backdrop-blur-sm transition-colors hover:border-white/20 hover:bg-white/[0.11]"
                        >
                          <div
                            className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br shadow-md ${benefit.color}`}
                          >
                            <IconComponent size={15} />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-extrabold leading-snug text-white">
                              {benefit.title}
                            </p>
                            <p className="mt-0.5 text-[11px] leading-snug text-indigo-100/75">
                              {benefit.desc}
                            </p>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              </div>

              <div className="relative z-10 mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-white/12 pt-4 text-[11px] font-semibold text-indigo-100/85">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck size={14} className="text-emerald-400" />
                  <span>{isVietnamese ? 'VietQR 24/7 tự động' : 'Auto VietQR 24/7'}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Zap size={14} className="text-amber-300" />
                  <span>{isVietnamese ? 'Kích hoạt sau 2 giây' : '2s Activation'}</span>
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock size={14} className="text-sky-300" />
                  <span>{isVietnamese ? 'Cộng dồn thời hạn' : 'Time Stacks'}</span>
                </span>
              </div>
            </aside>

            <section className="flex flex-col rounded-b-[28px] lg:rounded-b-none lg:rounded-r-[28px] bg-surface lg:col-span-7">
              <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4 sm:px-7">
                <div className="flex items-center gap-2.5">
                  {step === 'PAYMENT_QR' && (
                    <button
                      type="button"
                      onClick={() => {
                        stopAllTimers()
                        setStep('SELECT_PLAN')
                      }}
                      className="flex h-8 w-8 items-center justify-center rounded-xl border border-border bg-surface-subtle text-text-secondary transition-colors hover:bg-surface-hover hover:text-text-primary cursor-pointer"
                      title={isVietnamese ? 'Quay lại chọn gói' : 'Back to plans'}
                    >
                      <ArrowLeft size={16} />
                    </button>
                  )}

                  <div className="flex items-center gap-2 text-xs font-bold">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 transition-colors ${
                        currentStepIndex === 1
                          ? 'bg-primary text-white shadow-xs'
                          : 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      <span>1</span>
                      <span className="hidden sm:inline">
                        {isVietnamese ? 'Chọn gói' : 'Plan'}
                      </span>
                    </span>
                    <span className="h-px w-4 bg-border" />
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 transition-colors ${
                        currentStepIndex === 2
                          ? 'bg-primary text-white shadow-xs'
                          : currentStepIndex > 2
                            ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                            : 'bg-surface-subtle text-text-tertiary'
                      }`}
                    >
                      <span>2</span>
                      <span className="hidden sm:inline">
                        {isVietnamese ? 'Thanh toán QR' : 'VietQR'}
                      </span>
                    </span>
                    <span className="h-px w-4 bg-border" />
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 transition-colors ${
                        currentStepIndex === 3
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'bg-surface-subtle text-text-tertiary'
                      }`}
                    >
                      <span>3</span>
                      <span className="hidden sm:inline">
                        {isVietnamese ? 'Hoàn tất' : 'Done'}
                      </span>
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleClose}
                  className="flex h-8 w-8 items-center justify-center rounded-xl text-text-tertiary transition-colors hover:bg-surface-subtle hover:text-text-primary cursor-pointer"
                  title={isVietnamese ? 'Đóng' : 'Close'}
                >
                  <X size={18} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto overscroll-contain p-5 sm:p-7 max-h-[82vh]">
                {step === 'SUCCESS' && (
                  <UpgradeSuccessView isVietnamese={isVietnamese} />
                )}

                {step === 'SELECT_PLAN' && (
                  <UpgradeSelectPlanStep
                    plans={plans}
                    selectedPlan={selectedPlan}
                    onSelectPlan={setSelectedPlan}
                    isPremium={isPremium}
                    userPlan={user?.subscription_plan}
                    calculatedNewExpiry={calculateNewExpiryDate()}
                    isSubmitting={isSubmitting}
                    onSubmitOrder={handleCreateOrder}
                    errorMessage={errorMessage}
                    isVi={isVietnamese}
                  />
                )}

                {step === 'PAYMENT_QR' && order && (
                  <UpgradePaymentQrStep
                    order={order}
                    formattedTime={formattedTime}
                    copiedField={copiedField}
                    onCopy={handleCopy}
                    isCheckingStatus={isCheckingStatus}
                    onManualCheck={handleManualCheck}
                    isVi={isVietnamese}
                  />
                )}
              </div>
            </section>
          </div>
        </div>
      </div>
    </ViewportOverlay>
  )
}
