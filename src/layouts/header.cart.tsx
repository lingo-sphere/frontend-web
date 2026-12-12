// Component dropdown hiển thị tóm tắt giỏ hàng người dùng trên thanh điều hướng Header.
'use client'

import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Trash2 } from 'lucide-react'
import { useNavigate } from '@/lib/navigation'
import { useCart } from '@/features/cart/hooks/use.cart.query'
import { toast } from '@/store/toast.store'
import { formatCurrency } from '@/lib/format'
import { resolveMediaUrl, IMAGE_FALLBACK_PLACEHOLDER } from '@/utils/media.utils'
import { usePreventScrollChain } from '@/hooks/use.prevent.scroll.chain'

interface HeaderCartHoverProps {
  isOpen: boolean
}

export function HeaderCartHover({ isOpen }: HeaderCartHoverProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const { i18n } = useTranslation()
  const isVi = i18n.language === 'vi'
  const navigate = useNavigate()
  const { items, totalAmount, removeFromCart, clearCart, isClearing } = useCart()
  const [confirmClear, setConfirmClear] = useState(false)

  usePreventScrollChain(containerRef, isOpen)

  // Đóng dropdown hoặc hết thời gian chờ thì hủy trạng thái xác nhận xóa tất cả
  useEffect(() => {
    if (!isOpen) setConfirmClear(false)
  }, [isOpen])

  useEffect(() => {
    if (!confirmClear) return
    const timer = setTimeout(() => setConfirmClear(false), 4000)
    return () => clearTimeout(timer)
  }, [confirmClear])

  const handleClearAll = async () => {
    if (!confirmClear) {
      setConfirmClear(true)
      return
    }
    try {
      await clearCart()
      setConfirmClear(false)
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : isVi
          ? 'Không thể xóa giỏ hàng'
          : 'Failed to clear cart'
      toast.error(msg, isVi ? 'Lỗi' : 'Error')
    }
  }

  return (
    <div
      ref={containerRef}
      className={`absolute right-0 top-full pt-2 z-50 transition-all duration-200 ease-out origin-top-right ${
        isOpen
          ? 'opacity-100 translate-y-0 scale-100 pointer-events-auto visible'
          : 'opacity-0 -translate-y-2 scale-[0.98] pointer-events-none invisible duration-150 ease-in'
      }`}
    >
      <div className="w-72 sm:w-80 rounded-2xl border border-border bg-surface shadow-2xl overflow-hidden text-left overscroll-contain">
      {items.length === 0 ? (
        <div className="py-8 px-6 text-center space-y-3">
          <p className="text-sm text-text-secondary font-medium">
            {isVi ? 'Giỏ hàng của bạn đang trống.' : 'Your cart is empty.'}
          </p>
          <button
            onClick={() => navigate('/courses')}
            className="text-xs font-bold text-primary hover:underline cursor-pointer block mx-auto"
          >
            {isVi ? 'Khám phá khóa học' : 'Keep shopping'}
          </button>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between px-3.5 py-2 border-b border-border bg-surface-subtle/30">
            <span className="text-xs font-semibold text-text-secondary">
              {isVi ? `Giỏ hàng (${items.length})` : `Cart (${items.length})`}
            </span>
            <button
              type="button"
              onClick={handleClearAll}
              disabled={isClearing}
              className={`flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                confirmClear
                  ? 'bg-red-500 text-white hover:bg-red-600'
                  : 'text-red-500 hover:bg-red-500/10'
              }`}
            >
              <Trash2 size={12} />
              {isClearing
                ? isVi
                  ? 'Đang xóa...'
                  : 'Clearing...'
                : confirmClear
                ? isVi
                  ? 'Xác nhận xóa?'
                  : 'Confirm?'
                : isVi
                ? 'Xóa tất cả'
                : 'Clear all'}
            </button>
          </div>
          <div className="divide-y divide-border/60 max-h-[340px] overflow-y-auto overscroll-contain">
            {items.map((item) => {
              const itemPrice =
                item.discount_price && item.discount_price > 0
                  ? item.discount_price
                  : item.price || 0

              return (
                <div
                  key={item.course_id}
                  onClick={() => navigate('/cart')}
                  className="relative flex items-start gap-3 p-3 hover:bg-surface-subtle transition-colors cursor-pointer group"
                >
                  <img
                    src={
                      resolveMediaUrl(item.thumbnail_url) ||
                      IMAGE_FALLBACK_PLACEHOLDER
                    }
                    alt={item.title}
                    onError={(e) => {
                      const target = e.currentTarget
                      target.onerror = null
                      target.src = IMAGE_FALLBACK_PLACEHOLDER
                    }}
                    className="h-12 w-12 rounded-xl object-cover shrink-0 border border-border/60"
                  />
                  <div className="flex-1 space-y-1 min-w-0 pr-6">
                    <h4 className="text-xs font-bold text-text-primary line-clamp-2 leading-snug group-hover:text-primary transition-colors">
                      {item.title}
                    </h4>
                    <span className="text-xs font-extrabold text-text-primary block">
                      {formatCurrency(itemPrice)}
                    </span>
                  </div>
                  <button
                    type="button"
                    title={isVi ? 'Xóa khỏi giỏ hàng' : 'Remove from cart'}
                    onClick={async (e) => {
                      e.stopPropagation()
                      try {
                        await removeFromCart(item.course_id)
                      } catch (err: unknown) {
                        const msg =
                          err instanceof Error
                            ? err.message
                            : isVi
                            ? 'Không thể xóa khỏi giỏ hàng'
                            : 'Failed to remove from cart'
                        toast.error(msg, isVi ? 'Lỗi' : 'Error')
                      }
                    }}
                    className="opacity-70 group-hover:opacity-100 transition-all p-1.5 rounded-lg text-text-tertiary hover:text-red-500 hover:bg-red-500/10 cursor-pointer absolute top-2.5 right-2.5"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              )
            })}
          </div>

          <div className="p-3.5 border-t border-border bg-surface-subtle/30 space-y-2.5">
            <div className="flex items-baseline justify-between text-xs">
              <span className="font-semibold text-text-secondary">
                {isVi ? 'Tổng thanh toán:' : 'Total:'}
              </span>
              <span className="text-sm font-extrabold text-primary">
                {formatCurrency(totalAmount)}
              </span>
            </div>

            <button
              onClick={() => navigate('/cart')}
              className="w-full rounded-xl bg-primary hover:bg-primary-hover text-white font-bold text-xs py-2.5 transition-colors shadow-sm shadow-primary/20 cursor-pointer text-center"
            >
              {isVi ? 'Đến giỏ hàng' : 'Go to cart'}
            </button>
          </div>
        </>
      )}
      </div>
    </div>
  )
}
