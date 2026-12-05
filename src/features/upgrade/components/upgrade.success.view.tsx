// Màn hình thông báo và hiệu ứng kích hoạt tài khoản Premium VIP thành công sau khi thanh toán.
'use client'

import { CheckCircle2, Crown, Sparkles } from 'lucide-react'

interface UpgradeSuccessViewProps {
  isVietnamese: boolean
}

export function UpgradeSuccessView({ isVietnamese }: UpgradeSuccessViewProps) {
  return (
    <div className="flex min-h-[380px] flex-col items-center justify-center py-8 text-center animate-in zoom-in-95 fade-in duration-300">
      <div className="relative mb-5">
        <div className="flex h-22 w-22 items-center justify-center rounded-3xl bg-gradient-to-br from-emerald-500 via-teal-500 to-indigo-600 text-white shadow-2xl shadow-emerald-500/30 ring-8 ring-emerald-500/12">
          <CheckCircle2 className="h-11 w-11" strokeWidth={2.2} />
        </div>
        <div className="absolute -right-2 -top-2 flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-amber-300 to-orange-500 text-slate-950 shadow-md ring-2 ring-surface">
          <Crown size={15} className="fill-slate-950" />
        </div>
      </div>

      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/25 bg-emerald-500/10 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
        <Sparkles size={12} />
        <span>
          {isVietnamese ? 'Thanh toán đã được xác nhận' : 'Payment Confirmed'}
        </span>
      </span>

      <h3 className="mt-3 text-2xl font-black tracking-tight text-text-primary">
        {isVietnamese ? 'Kích hoạt Premium VIP thành công!' : 'Premium VIP Activated!'}
      </h3>

      <p className="mt-2 max-w-md text-xs leading-relaxed text-text-secondary sm:text-sm">
        {isVietnamese
          ? 'Toàn bộ khóa học, đề thi TOEIC và công cụ AI chấm chữa Speaking/Writing đã được mở khóa cho tài khoản của bạn.'
          : 'All courses, TOEIC mock exams, and AI Speaking/Writing evaluation tools are now unlocked for your account.'}
      </p>

      <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-amber-500/25 bg-amber-500/10 px-4 py-2 text-xs font-extrabold text-amber-700 dark:text-amber-300">
        <Sparkles size={14} className="animate-pulse" />
        <span>
          {isVietnamese ? 'Đang cập nhật không gian học tập...' : 'Updating your workspace...'}
        </span>
      </div>
    </div>
  )
}
