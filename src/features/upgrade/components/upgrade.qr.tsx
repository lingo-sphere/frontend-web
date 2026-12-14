// Màn hình bước 2 hiển thị mã VietQR, thông tin chuyển khoản ngân hàng và kiểm tra trạng thái thanh toán.
'use client'

import Image from 'next/image'
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Loader2,
  ShieldCheck,
} from 'lucide-react'
import { Button } from '@/components/button'
import type { PaymentOrderResponse } from '@/features/upgrade/services/subscription.service'
import { tUi } from '@/i18n/ui.text'

interface UpgradePaymentQrStepProps {
  order: PaymentOrderResponse
  formattedTime: string
  copiedField: string | null
  onCopy: (text: string, field: string) => void
  isCheckingStatus: boolean
  onManualCheck: () => void
  isVi: boolean
}

export function UpgradePaymentQrStep({
  order,
  formattedTime,
  copiedField,
  onCopy,
  isCheckingStatus,
  onManualCheck,
  isVi,
}: UpgradePaymentQrStepProps) {
  const locale = isVi ? 'vi-VN' : 'en-US'

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-500/25 bg-gradient-to-r from-amber-500/12 via-orange-500/6 to-transparent px-4 py-3 text-xs">
        <div className="flex items-center gap-2 font-bold text-amber-800 dark:text-amber-300">
          <Clock size={15} className="shrink-0" />
          <span>
            {isVi
              ? 'Quét mã bằng ứng dụng Ngân hàng trước khi hết hạn'
              : 'Scan with your Banking app before QR expires'}
          </span>
        </div>
        <span className="rounded-lg bg-amber-500/20 px-2.5 py-1 font-mono text-sm font-black text-amber-900 tabular-nums dark:text-amber-200">
          {formattedTime}
        </span>
      </div>

      <div className="grid grid-cols-1 items-stretch gap-4 sm:grid-cols-12">
        <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-white p-4 shadow-sm sm:col-span-5">
          <div className="relative rounded-2xl border border-slate-200/80 bg-white p-2.5 shadow-inner">
            <span className="pointer-events-none absolute -left-0.5 -top-0.5 h-4 w-4 rounded-tl-xl border-l-2 border-t-2 border-primary" />
            <span className="pointer-events-none absolute -right-0.5 -top-0.5 h-4 w-4 rounded-tr-xl border-r-2 border-t-2 border-primary" />
            <span className="pointer-events-none absolute -bottom-0.5 -left-0.5 h-4 w-4 rounded-bl-xl border-b-2 border-l-2 border-primary" />
            <span className="pointer-events-none absolute -bottom-0.5 -right-0.5 h-4 w-4 rounded-br-xl border-b-2 border-r-2 border-primary" />
            <Image
              src={order.qr_url}
              alt="VietQR Transfer"
              width={208}
              height={208}
              unoptimized
              className="h-48 w-48 rounded-lg object-contain sm:h-44 sm:w-44"
            />
          </div>
          <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-[11px] font-extrabold text-slate-700">
            <ShieldCheck size={13} className="text-primary" />
            <span>{order.bank_info.bank_name} • VietQR 24/7</span>
          </div>
        </div>

        <div className="flex flex-col justify-between space-y-2.5 text-xs sm:col-span-7">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 rounded-xl border border-border/70 bg-surface-subtle/75 px-3.5 py-2.5">
              <span className="font-medium text-text-secondary">
                {isVi ? 'Ngân hàng' : 'Bank'}
              </span>
              <span className="text-right font-extrabold text-text-primary">
                {order.bank_info.bank_name}
              </span>
            </div>

            <div className="flex items-center justify-between gap-2 rounded-xl border border-border/70 bg-surface-subtle/75 px-3.5 py-2.5">
              <span className="font-medium text-text-secondary">
                {isVi ? 'Số tài khoản' : 'Account No'}
              </span>
              <div className="flex items-center gap-1.5">
                <span className="font-mono text-sm font-black tracking-wide text-primary tabular-nums">
                  {order.bank_info.account_number}
                </span>
                <button
                  type="button"
                  onClick={() => onCopy(order.bank_info.account_number, 'stk')}
                  className="rounded-lg p-1.5 text-text-secondary transition-colors hover:bg-surface hover:text-text-primary cursor-pointer"
                  title={isVi ? 'Sao chép STK' : 'Copy account number'}
                >
                  {copiedField === 'stk' ? (
                    <Check size={14} className="text-emerald-600" />
                  ) : (
                    <Copy size={14} />
                  )}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 rounded-xl border border-border/70 bg-surface-subtle/75 px-3.5 py-2.5">
              <span className="font-medium text-text-secondary">
                {isVi ? 'Chủ tài khoản' : 'Account Name'}
              </span>
              <span className="text-right font-extrabold text-text-primary">
                {order.bank_info.account_name}
              </span>
            </div>

            <div className="flex items-center justify-between gap-2 rounded-xl border border-border/70 bg-surface-subtle/75 px-3.5 py-2.5">
              <span className="font-medium text-text-secondary">
                {isVi ? 'Số tiền' : 'Amount'}
              </span>
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-black text-text-primary tabular-nums">
                  {order.amount.toLocaleString(locale)} {tUi('đ')}
                </span>
                <button
                  type="button"
                  onClick={() => onCopy(String(order.amount), 'amount')}
                  className="rounded-lg p-1.5 text-text-secondary transition-colors hover:bg-surface hover:text-text-primary cursor-pointer"
                  title={isVi ? 'Sao chép số tiền' : 'Copy amount'}
                >
                  {copiedField === 'amount' ? (
                    <Check size={14} className="text-emerald-600" />
                  ) : (
                    <Copy size={14} />
                  )}
                </button>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-amber-500/35 bg-amber-500/10 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="block text-[11px] font-extrabold uppercase tracking-wider text-amber-900 dark:text-amber-300">
                  {isVi ? 'Nội dung chuyển khoản' : 'Transfer Code'}
                </span>
                <span className="text-[10px] font-medium text-amber-800/85 dark:text-amber-400">
                  {isVi
                    ? 'Nhập chính xác để kích hoạt tự động'
                    : 'Exact match required for auto activation'}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="rounded-lg border border-amber-500/30 bg-amber-500/20 px-2.5 py-1 font-mono text-sm font-black tracking-wider text-amber-950 dark:text-amber-200">
                  {order.order_code}
                </span>
                <button
                  type="button"
                  onClick={() => onCopy(order.order_code, 'code')}
                  className="rounded-lg bg-amber-500 p-2 text-white shadow-sm transition-colors hover:bg-amber-600 cursor-pointer"
                  title={isVi ? 'Sao chép nội dung' : 'Copy code'}
                >
                  {copiedField === 'code' ? (
                    <Check size={14} />
                  ) : (
                    <Copy size={14} />
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-center gap-2 rounded-xl border border-indigo-500/15 bg-indigo-500/5 px-4 py-2.5 text-xs font-semibold text-text-secondary">
        <Loader2 size={15} className="animate-spin text-primary shrink-0" />
        <span>
          {isVi
            ? 'Hệ thống đang tự động kiểm tra giao dịch mỗi 2 giây...'
            : 'Automatically verifying transfer every 2 seconds...'}
        </span>
      </div>

      <Button
        size="sm"
        disabled={isCheckingStatus}
        onClick={onManualCheck}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-[#232DC4] via-[#2c34d6] to-[#4f46e5] text-sm font-extrabold text-white shadow-lg shadow-indigo-600/25 transition-all hover:brightness-110 disabled:opacity-50 cursor-pointer"
      >
        {isCheckingStatus ? (
          <span className="flex items-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span>
              {isVi ? 'Đang đối soát chuyển khoản...' : 'Verifying with Bank...'}
            </span>
          </span>
        ) : (
          <span className="flex items-center gap-2">
            <CheckCircle2 size={17} />
            <span>
              {isVi
                ? 'Tôi Đã Chuyển Khoản - Kiểm Tra Ngay'
                : 'I Have Transferred - Verify Payment'}
            </span>
          </span>
        )}
      </Button>
    </div>
  )
}
