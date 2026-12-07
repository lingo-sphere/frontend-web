// Thành phần hiển thị ảnh đại diện và khu vực thông tin định danh học viên trên trang hồ sơ cá nhân.
'use client'

import Image from 'next/image'
import {
  Camera,
  CheckCircle2,
  Crown,
  Mail,
  Pencil,
  Sparkles,
  User as UserIcon,
} from 'lucide-react'
import type { User } from '@/features/user/types/user'
import { resolveMediaUrl } from '@/utils/media.utils'
import { useLanguage } from '@/hooks/use.language'

interface UserAvatarProps {
  src?: string | null
  name?: string
  size?: 'sm' | 'md' | 'lg' | 'xl'
  editable?: boolean
  onClick?: () => void
}

export function UserAvatar({
  src,
  name,
  size = 'md',
  editable = false,
  onClick,
}: UserAvatarProps) {
  const sizeClasses = {
    sm: 'w-8 h-8',
    md: 'w-12 h-12',
    lg: 'w-20 h-20',
    xl: 'w-24 h-24 sm:w-28 sm:h-28',
  }

  const initials = name
    ? name
        .split(' ')
        .map((word) => word[0])
        .join('')
        .slice(0, 2)
        .toUpperCase()
    : ''

  return (
    <div className="relative group">
      {src ? (
        <div
          className={`relative overflow-hidden rounded-full ring-4 ring-card shadow-lg ${sizeClasses[size]}`}
        >
          <Image
            src={resolveMediaUrl(src)}
            alt={name || 'Avatar'}
            fill
            unoptimized
            className="object-cover"
          />
        </div>
      ) : (
        <div
          className={`${sizeClasses[size]} flex items-center justify-center rounded-full bg-gradient-to-br from-[#232DC4] to-[#4f46e5] font-bold text-white shadow-lg ring-4 ring-card`}
        >
          {initials ? (
            <span
              suppressHydrationWarning
              className={
                size === 'xl'
                  ? 'text-2xl font-black'
                  : size === 'lg'
                    ? 'text-lg font-extrabold'
                    : 'text-xs font-bold'
              }
            >
              {initials}
            </span>
          ) : (
            <UserIcon size={size === 'xl' ? 38 : size === 'lg' ? 24 : 16} />
          )}
        </div>
      )}
      {editable && (
        <button
          type="button"
          onClick={onClick}
          className="absolute inset-0 flex items-center justify-center rounded-full bg-slate-950/55 opacity-0 transition-opacity group-hover:opacity-100 cursor-pointer"
        >
          <Camera size={20} className="text-white" />
        </button>
      )}
    </div>
  )
}

interface UserStatsHeaderProps {
  user: User
  onEditClick: () => void
}

function formatSubscriptionRemaining(
  expiresAt?: string | null,
  plan?: string | null,
  isVi = true,
): { text: string; detail: string; isExpired: boolean } {
  if (plan === 'LIFETIME') {
    return {
      text: isVi ? 'Gói Trọn Đời (Vĩnh Viễn)' : 'Lifetime Plan (Forever)',
      detail: isVi ? 'Không giới hạn thời gian sử dụng' : 'Unlimited access',
      isExpired: false,
    }
  }

  if (!expiresAt) {
    return {
      text: isVi ? 'Gói Premium VIP' : 'Premium VIP Plan',
      detail: isVi ? 'Tài khoản đặc quyền VIP' : 'Exclusive VIP account',
      isExpired: false,
    }
  }

  const expDate = new Date(expiresAt)
  const diffMs = expDate.getTime() - Date.now()
  const formattedExpDate = expDate.toLocaleDateString(isVi ? 'vi-VN' : 'en-US', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })

  if (diffMs <= 0) {
    return {
      text: isVi ? 'Gói VIP đã hết hạn' : 'VIP Plan Expired',
      detail: isVi
        ? `Đã hết hạn vào ngày ${formattedExpDate}`
        : `Expired on ${formattedExpDate}`,
      isExpired: true,
    }
  }

  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24))
  const hours = Math.floor(
    (diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60),
  )
  const mins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60))

  let remainingText = ''
  if (days > 30) {
    const months = Math.floor(days / 30)
    const remDays = days % 30
    remainingText = isVi
      ? `Còn ${months} tháng ${remDays > 0 ? `${remDays} ngày` : ''}`
      : `${months}mo ${remDays > 0 ? `${remDays}d ` : ''}left`
  } else if (days > 0) {
    remainingText = isVi
      ? `Còn ${days} ngày ${hours > 0 ? `${hours} giờ` : ''}`
      : `${days}d ${hours > 0 ? `${hours}h ` : ''}left`
  } else if (hours > 0) {
    remainingText = isVi
      ? `Còn ${hours} giờ ${mins} phút`
      : `${hours}h ${mins}m left`
  } else {
    remainingText = isVi ? `Còn ${mins} phút` : `${mins}m left`
  }

  return {
    text: remainingText,
    detail: isVi
      ? `Hết hạn vào: ${formattedExpDate}`
      : `Expires on: ${formattedExpDate}`,
    isExpired: false,
  }
}

export function UserStatsHeader({ user, onEditClick }: UserStatsHeaderProps) {
  const { isVietnamese: isVi } = useLanguage()
  const isPremium = Boolean(user.is_premium || user.subscription_expires_at)
  const subInfo = formatSubscriptionRemaining(
    user.subscription_expires_at,
    user.subscription_plan,
    isVi,
  )

  return (
    <div className="space-y-4">
      <div className="flex flex-col items-center justify-between gap-4 sm:flex-row sm:items-end">
        <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-end">
          <button
            type="button"
            className="group relative -mt-14 shrink-0 rounded-full cursor-pointer sm:-mt-16"
            onClick={onEditClick}
            title={
              isVi
                ? 'Bấm để chỉnh sửa hồ sơ và ảnh đại diện'
                : 'Click to edit profile and avatar'
            }
          >
            <UserAvatar src={user.avatar_url} name={user.full_name} size="xl" />
            <div className="absolute inset-0 flex items-center justify-center rounded-full bg-slate-950/45 opacity-0 transition-opacity group-hover:opacity-100">
              <Camera size={22} className="text-white drop-shadow" />
            </div>
            {isPremium && (
              <div className="absolute -bottom-0.5 -right-0.5 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-tr from-amber-500 to-orange-500 text-white shadow-md ring-2 ring-card">
                <Crown size={15} className="fill-white" />
              </div>
            )}
          </button>

          <div className="space-y-1.5 pb-1 text-center sm:text-left">
            <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
              <h2
                suppressHydrationWarning
                className="text-xl font-black tracking-tight text-text-primary sm:text-2xl"
              >
                {user.full_name}
              </h2>

              <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200/80 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-extrabold text-indigo-700 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-300">
                <Sparkles size={11} />
                <span>Level {user.stats?.level || 1}</span>
              </span>

              {isPremium && (
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/80 bg-gradient-to-r from-amber-50 to-orange-50 px-2.5 py-0.5 text-[11px] font-extrabold text-amber-700 dark:border-amber-700/60 dark:from-amber-950/60 dark:to-orange-950/50 dark:text-amber-300">
                  <Crown size={12} className="fill-amber-500 text-amber-500" />
                  <span>Premium VIP</span>
                </span>
              )}

              {user.isVerified && (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200/80 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-300">
                  <CheckCircle2 size={11} />
                  <span>{isVi ? 'Đã xác thực' : 'Verified'}</span>
                </span>
              )}
            </div>

            <p
              suppressHydrationWarning
              className="inline-flex items-center gap-1.5 text-xs font-medium text-text-secondary sm:text-sm"
            >
              <Mail size={13} className="text-text-tertiary" />
              <span>{user.email}</span>
            </p>

            {user.bio && (
              <p className="max-w-2xl pt-0.5 text-xs leading-relaxed text-text-tertiary sm:text-[13px]">
                {user.bio}
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onEditClick}
          className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl border border-border/90 bg-card px-4 text-xs font-extrabold text-text-primary shadow-2xs transition-all hover:border-indigo-300 hover:bg-indigo-50/50 hover:text-indigo-700 dark:hover:bg-indigo-950/40 dark:hover:text-indigo-300 cursor-pointer"
        >
          <Pencil size={14} className="text-indigo-600 dark:text-indigo-400" />
          <span>{isVi ? 'Chỉnh sửa hồ sơ' : 'Edit Profile'}</span>
        </button>
      </div>

      {isPremium && (
        <div className="rounded-2xl border border-amber-300/60 bg-gradient-to-r from-amber-50/85 via-orange-50/45 to-card p-4 dark:border-amber-700/40 dark:from-amber-950/40 dark:via-orange-950/20 dark:to-card">
          <div className="flex flex-col justify-between gap-2.5 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-sm">
                <Crown size={18} className="fill-white" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                    {isVi
                      ? `Gói ${
                          user.subscription_plan === 'YEARLY'
                            ? '1 Năm'
                            : user.subscription_plan === 'LIFETIME'
                              ? 'Trọn Đời'
                              : 'VIP Cao Cấp'
                        }`
                      : user.subscription_plan === 'YEARLY'
                        ? '1-Year Plan'
                        : user.subscription_plan === 'LIFETIME'
                          ? 'Lifetime Plan'
                          : 'Premium VIP Plan'}
                  </span>
                  <span
                    className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-extrabold ${
                      subInfo.isExpired
                        ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                        : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                    }`}
                  >
                    {subInfo.isExpired
                      ? isVi
                        ? 'Hết hạn'
                        : 'Expired'
                      : isVi
                        ? 'Đang hoạt động'
                        : 'Active'}
                  </span>
                </div>
                <p className="mt-0.5 text-xs font-bold text-text-primary">
                  {isVi ? 'Thời gian còn lại:' : 'Time remaining:'}{' '}
                  <span className="text-amber-700 dark:text-amber-300">
                    {subInfo.text}
                  </span>
                </p>
              </div>
            </div>
            <div className="text-left sm:border-l sm:border-amber-300/50 sm:pl-4 sm:text-right">
              <p className="text-[11.5px] font-medium text-text-tertiary">
                {subInfo.detail}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
