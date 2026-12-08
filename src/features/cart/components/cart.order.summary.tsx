// Component hiển thị khung tóm tắt đơn hàng và nút tiến hành thanh toán VietQR
'use client'

import { QrCode, Lock } from 'lucide-react'
import { formatCurrency } from '@/lib/format'

interface CartOrderSummaryProps {
  originalTotal: number
  finalTotal: number
  savings: number
  itemCount: number
  isVi: boolean
  onCheckout: () => void
}

export function CartOrderSummary({
  originalTotal,
  finalTotal,
  savings,
  itemCount,
  isVi,
  onCheckout,
}: CartOrderSummaryProps) {
  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-border bg-surface p-6 shadow-sm space-y-6">
        <div className="flex items-center justify-between border-b border-border pb-4">
          <h2 className="text-base font-extrabold text-text-primary flex items-center gap-2">
            <Lock size={16} className="text-purple-600 dark:text-purple-400" />
            <span>{isVi ? 'Tóm tắt đơn hàng' : 'Order Summary'}</span>
          </h2>
          <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-surface-subtle text-text-secondary border border-border">
            {itemCount} {isVi ? 'khóa học' : 'items'}
          </span>
        </div>

        <div className="space-y-3 text-xs">
          <div className="flex items-center justify-between text-text-secondary">
            <span>{isVi ? 'Tổng giá gốc:' : 'Original Price:'}</span>
            <span className="font-semibold">{formatCurrency(originalTotal)}</span>
          </div>

          {savings > 0 && (
            <div className="flex items-center justify-between text-indigo-600 dark:text-indigo-400 font-semibold">
              <span>{isVi ? 'Giảm giá ưu đãi:' : 'Direct Discount:'}</span>
              <span>-{formatCurrency(savings)}</span>
            </div>
          )}

          {savings > 0 && (
            <div className="p-2.5 rounded-xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-700 dark:text-indigo-300 text-[11px] font-bold flex items-center justify-between">
              <span>{isVi ? 'Tổng bạn đã tiết kiệm:' : 'Total Savings:'}</span>
              <span>{formatCurrency(savings)}</span>
            </div>
          )}

          <div className="border-t border-border pt-4 flex items-baseline justify-between">
            <div>
              <span className="text-xs font-bold text-text-secondary uppercase tracking-wider block">
                {isVi ? 'Tổng thanh toán' : 'Total Amount'}
              </span>
              <span className="text-[11px] text-text-tertiary">
                {isVi ? '(Đã bao gồm VAT nếu có)' : '(VAT included)'}
              </span>
            </div>
            <span className="text-2xl sm:text-3xl font-black text-purple-600 dark:text-purple-400 tracking-tight">
              {formatCurrency(finalTotal)}
            </span>
          </div>
        </div>

        <button
          onClick={onCheckout}
          disabled={itemCount === 0}
          className="w-full rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white font-bold text-sm py-4 transition-all shadow-md shadow-purple-600/25 hover:shadow-lg hover:shadow-purple-600/35 flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed group"
        >
          <QrCode size={18} className="group-hover:scale-110 transition-transform" />
          <span>{itemCount === 0 ? (isVi ? 'Chọn khóa học để thanh toán' : 'Select courses to checkout') : (isVi ? `Thanh toán ${itemCount} khóa học qua VietQR` : `Checkout ${itemCount} courses with VietQR`)}</span>
        </button>

        <p className="text-center text-[11px] text-text-tertiary">
          {isVi
            ? 'Hỗ trợ chuyển khoản ngân hàng 24/7 qua mã VietQR, xác nhận tự động.'
            : 'Supports 24/7 bank transfer via VietQR with automated verification.'}
        </p>
      </div>
    </div>
  )
}
