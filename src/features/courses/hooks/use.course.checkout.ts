// Hook quản lý tiến trình thanh toán đơn hàng khóa học qua VietQR, đồng hồ đếm ngược và kiểm tra đối soát.
'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { cartService } from '@/features/cart/services/cart.service'
import { getQueryClient } from '@/config/query.config'
import { cartKeys } from '@/features/cart/keys/cart.keys'
import { courseKeys } from '@/features/courses/keys/course.keys'
import { courseService } from '@/features/courses/services/course.service'
import { subscriptionService, type PaymentOrderResponse } from '@/features/upgrade/services/subscription.service'
import { toast } from '@/store/toast.store'
import { uiLocale } from '@/i18n/ui.text'

export interface CheckoutCourseItem {
  id: string
  title: string
  price: number
  thumbnail?: string
}

interface UseCourseCheckoutOptions {
  open: boolean
  courses: CheckoutCourseItem[]
  onOpenChange: (open: boolean) => void
  onSuccess?: () => void
  isVi: boolean
}

export function useCourseCheckout({
  open,
  courses,
  onOpenChange,
  onSuccess,
  isVi,
}: UseCourseCheckoutOptions) {
  const { user, isAuthenticated } = useAuthStore()

  const [step, setStep] = useState<'PAYMENT_QR' | 'SUCCESS'>('PAYMENT_QR')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isCheckingStatus, setIsCheckingStatus] = useState(false)
  const [order, setOrder] = useState<PaymentOrderResponse | null>(null)
  const [, setCopiedField] = useState<string | null>(null)
  const [timeLeftSeconds, setTimeLeftSeconds] = useState(900)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const pollingRef = useRef<NodeJS.Timeout | null>(null)
  const timerRef = useRef<NodeJS.Timeout | null>(null)
  const orderRef = useRef<PaymentOrderResponse | null>(null)
  const initializationRef = useRef<{ key: string; promise: Promise<PaymentOrderResponse | null> } | null>(null)

  useEffect(() => {
    orderRef.current = order
  }, [order])

  const totalAmount = courses.reduce((acc, c) => acc + (c.price || 0), 0)
  const checkoutKey = JSON.stringify(courses.map(({ id, price }) => ({ id, price })))
  const formattedTotal =
    totalAmount > 0 ? `₫${totalAmount.toLocaleString(uiLocale())}` : 'Miễn phí'

  const stopAllTimers = useCallback(() => {
    if (pollingRef.current) {
      clearInterval(pollingRef.current)
      pollingRef.current = null
    }
    if (timerRef.current) {
      clearInterval(timerRef.current)
      timerRef.current = null
    }
  }, [])

  const handleCopy = (text: string, fieldName: string) => {
    navigator.clipboard.writeText(text)
    setCopiedField(fieldName)
    toast.success(
      isVi ? 'Đã sao chép vào bộ nhớ tạm!' : 'Copied to clipboard!',
      isVi ? 'Sao chép' : 'Copied'
    )
    setTimeout(() => setCopiedField(null), 2000)
  }

  const handlePaymentSuccess = useCallback(async () => {
    stopAllTimers()
    setStep('SUCCESS')

    try {
      if (totalAmount > 0) {
        getQueryClient().invalidateQueries({ queryKey: courseKeys.enrollments() })
        getQueryClient().invalidateQueries({ queryKey: courseKeys.all })
      }
      await Promise.all((JSON.parse(checkoutKey) as Array<{ id: string }>).map(course => cartService.removeFromCart(course.id).catch(() => null)))
      getQueryClient().invalidateQueries({ queryKey: cartKeys.all })
    } catch {}

    toast.success(
      isVi
        ? 'Đã kích hoạt khóa học thành công! Chúc bạn học tốt!'
        : 'Course enrolled successfully!',
      totalAmount <= 0 ? (isVi ? 'Đăng ký thành công' : 'Enrollment successful') : (isVi ? 'Thanh toán thành công' : 'Payment Success')
    )

    setTimeout(() => {
      setStep('PAYMENT_QR')
      setOrder(null)
      onOpenChange(false)
      onSuccess?.()
      if (totalAmount <= 0) {
        getQueryClient().invalidateQueries({ queryKey: courseKeys.enrollments() })
        getQueryClient().invalidateQueries({ queryKey: courseKeys.all })
      }
    }, 2500)
  }, [isVi, onOpenChange, onSuccess, stopAllTimers, totalAmount, checkoutKey])

  const successRef = useRef(handlePaymentSuccess)
  useEffect(() => { successRef.current = handlePaymentSuccess }, [handlePaymentSuccess])

  const checkPaymentStatus = useCallback(async () => {
    const currentOrder = orderRef.current
    if (!currentOrder?.order_code) return false

    try {
      const res = await subscriptionService.getPaymentOrderStatus(currentOrder.order_code)
      if (res.status === 'PAID') {
        handlePaymentSuccess()
        return true
      }
      if (res.status === 'CANCELLED' || res.status === 'EXPIRED') {
        stopAllTimers()
        setOrder(null)
        orderRef.current = null
        setErrorMessage(isVi ? 'Đơn thanh toán đã hủy hoặc hết hạn. Vui lòng kiểm tra lại giỏ hàng và quyền học VIP.' : 'This order was cancelled or expired. Please check your cart and VIP access.')
        getQueryClient().invalidateQueries({ queryKey: cartKeys.all })
        return false
      }
      if (res.status === 'UNDERPAID') {
        setOrder((prev) => {
          if (!prev) return prev
          const updated = {
            ...prev,
            status: 'UNDERPAID' as const,
            received_amount: res.received_amount ?? prev.received_amount,
            remaining_amount: res.remaining_amount ?? prev.remaining_amount,
            qr_url: res.qr_url || prev.qr_url,
          }
          orderRef.current = updated
          return updated
        })
      }
    } catch {}
    return false
  }, [handlePaymentSuccess, stopAllTimers, isVi])

  useEffect(() => {
    const selection: Array<{ id: string; price: number }> = JSON.parse(checkoutKey)
    if (!open || selection.length === 0) {
      initializationRef.current = null
      stopAllTimers()
      return
    }

    let isMounted = true

    const initOrder = async () => {
      if (!isAuthenticated || !user) {
        toast.warning(
          isVi ? 'Vui lòng đăng nhập để thanh toán khóa học!' : 'Please log in to checkout!',
          isVi ? 'Yêu cầu đăng nhập' : 'Login required'
        )
        onOpenChange(false)
        return
      }

      setIsSubmitting(true)
      setErrorMessage(null)

      try {
        const key = `${user.user_id}:${checkoutKey}`
        if (initializationRef.current?.key !== key) {
          const promise = totalAmount <= 0
            ? Promise.all(selection.map(course => courseService.enrollCourse(course.id))).then(() => null)
            : subscriptionService.createPaymentOrder({
                plan_slug: 'course', amount: totalAmount, order_type: 'COURSE',
                course_ids: selection.map(course => course.id), billing_cycle: 'ONCE',
              })
          initializationRef.current = { key, promise }
        }
        const newOrder = await initializationRef.current.promise

        if (isMounted) {
          if (!newOrder) { await successRef.current(); return }
          setOrder(newOrder)
          orderRef.current = newOrder
          setTimeLeftSeconds(900)
        }
      } catch (err: unknown) {
        if (isMounted) {
          const msg =
            err instanceof Error
              ? err.message
              : isVi
                ? 'Có lỗi xảy ra khi tạo đơn hàng'
                : 'Failed to create payment order'
          setErrorMessage(msg)
        }
      } finally {
        if (isMounted) {
          setIsSubmitting(false)
        }
      }
    }

    initOrder()

    return () => {
      isMounted = false
      stopAllTimers()
      setStep('PAYMENT_QR')
      setOrder(null)
    }
  }, [
    open,
    checkoutKey,
    totalAmount,
    isAuthenticated,
    user,
    isVi,
    onOpenChange,
    stopAllTimers,
  ])

  useEffect(() => {
    if (open && step === 'PAYMENT_QR' && order?.order_code) {
      pollingRef.current = setInterval(() => {
        checkPaymentStatus()
      }, 2000)

      timerRef.current = setInterval(() => {
        setTimeLeftSeconds((prev) => {
          if (prev <= 1) {
            stopAllTimers()
            return 0
          }
          return prev - 1
        })
      }, 1000)

      return () => {
        stopAllTimers()
      }
    }
  }, [open, step, order?.order_code, checkPaymentStatus, stopAllTimers])

  const handleManualCheck = async () => {
    if (!order?.order_code) return
    setIsCheckingStatus(true)
    try {
      const res = await subscriptionService.getPaymentOrderStatus(order.order_code)
      const status =
        res?.status || (res as unknown as { data?: { status?: string } })?.data?.status
      if (status === 'PAID') {
        handlePaymentSuccess()
      } else if (status === 'UNDERPAID') {
        setOrder((prev) => {
          if (!prev) return prev
          const updated = {
            ...prev,
            status: 'UNDERPAID' as const,
            received_amount: res.received_amount ?? prev.received_amount,
            remaining_amount: res.remaining_amount ?? prev.remaining_amount,
            qr_url: res.qr_url || prev.qr_url,
          }
          orderRef.current = updated
          return updated
        })
        toast.warning(
          isVi
            ? `Hệ thống đã nhận được ₫${(res.received_amount || 0).toLocaleString(uiLocale())} (còn thiếu ₫${(res.remaining_amount || 0).toLocaleString(uiLocale())}). Vui lòng quét mã QR mới bên dưới để chuyển nốt ₫${(res.remaining_amount || 0).toLocaleString(uiLocale())} để kích hoạt ngay!`
            : `Received ₫${(res.received_amount || 0).toLocaleString(uiLocale())} (missing ₫${(res.remaining_amount || 0).toLocaleString(uiLocale())}). Please scan the updated QR code below to pay the remaining balance!`,
          isVi ? 'Thanh toán thiếu tiền' : 'Underpaid'
        )
      } else {
        toast.warning(
          isVi
            ? 'Hệ thống chưa nhận được thanh toán từ ngân hàng. Nếu bạn vừa chuyển khoản, vui lòng đợi 15-30 giây để ngân hàng đối soát hoặc kiểm tra lại nội dung chuyển khoản!'
            : 'Payment has not been received yet. Please wait a moment for the bank transfer to clear.',
          isVi ? 'Chưa nhận được thanh toán' : 'Payment Pending'
        )
      }
    } catch {
      toast.error(
        isVi
          ? 'Không thể kiểm tra trạng thái lúc này. Vui lòng thử lại.'
          : 'Failed to check status. Please try again.',
        isVi ? 'Lỗi kết nối' : 'Connection Error'
      )
    } finally {
      setIsCheckingStatus(false)
    }
  }

  const minutes = Math.floor(timeLeftSeconds / 60)
  const seconds = timeLeftSeconds % 60
  const formattedTime = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`

  return {
    step,
    isSubmitting,
    isCheckingStatus,
    order,
    timeLeftSeconds,
    errorMessage,
    formattedTotal,
    totalAmount,
    formattedTime,
    handleCopy,
    handleManualCheck,
    stopAllTimers,
  }
}
