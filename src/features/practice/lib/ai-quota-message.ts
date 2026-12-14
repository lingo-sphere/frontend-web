import { tUi } from '@/i18n/ui.text'
// Tiện ích định dạng thông báo hết lượt AI gói Miễn phí (kèm đợt reset tiếp theo và nâng cấp VIP).

export function isFreeAiQuotaError(
  errorCode?: unknown,
  message?: unknown,
): boolean {
  if (errorCode === 'AI_QUOTA_EXCEEDED' || errorCode === 'QUOTA_EXCEEDED') {
    return true
  }
  if (typeof message !== 'string') return false
  return /hết.*(lượt|quota)|sử dụng hết|quota.exceeded|nâng cấp vip|status code 403|\b403\b/i.test(
    message,
  )
}

export function formatMonthlyAiResetDate(
  iso?: string | null,
  isVi = true,
): string {
  const target = (() => {
    if (iso) {
      const parsed = new Date(iso)
      if (!Number.isNaN(parsed.getTime())) return parsed
    }
    const vnNow = new Date(Date.now() + 7 * 3600 * 1000)
    const year = vnNow.getUTCFullYear()
    const month = vnNow.getUTCMonth()
    const nextYear = month === 11 ? year + 1 : year
    const nextMonth = String((month === 11 ? 0 : month + 1) + 1).padStart(
      2,
      '0',
    )
    return new Date(`${nextYear}-${nextMonth}-01T00:00:00+07:00`)
  })()

  return target.toLocaleString(isVi ? 'vi-VN' : 'en-US', {
    timeZone: 'Asia/Ho_Chi_Minh',
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

export function buildFreeAiQuotaToastMessage(
  resetIso?: string | null,
  itemLabelVi = tUi('Bài làm'),
  itemLabelEn = 'Your submission',
  isVi = true,
): string {
  const resetText = formatMonthlyAiResetDate(resetIso, isVi)
  if (isVi) {
    return tUi('{{v0}} đã được lưu, nhưng bạn đã hết lượt chấm AI gói Miễn phí tháng này. 1) Chờ đợt reset tiếp theo ({{v1}}) hoặc 2) Đăng ký gói VIP để chấm AI không giới hạn.', { v0: itemLabelVi, v1: resetText })
  }
  return `${itemLabelEn} was saved, but you reached your monthly Free AI quota. 1) Wait until next reset (${resetText}) or 2) Upgrade to VIP for unlimited AI grading.`
}
