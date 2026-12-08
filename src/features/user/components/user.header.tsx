// Thành phần hiển thị ảnh đại diện, thông tin định danh và thẻ VIP gọn gàng trên trang hồ sơ cá nhân.
'use client'

import Image from 'next/image'
import {
  Camera,
  CheckCircle2,
  Crown,
  Mail,
  Pencil,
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
    lg: 'w-14 h-14',
    xl: 'w-20 h-20 sm:w-24 sm:h-24',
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
          className={`relative overflow-hidden rounded-full ring-2 ring-indigo-500/20 shadow-md ${sizeClasses[size]}`}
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
          className={`${sizeClasses[size]} flex items-center justify-center rounded-full bg-gradient-to-br from-[#232DC4] via-[#3B49DF] to-[#6366f1] font-bold text-white shadow-md shadow-indigo-600/20 ring-2 ring-indigo-500/20`}
        >
          {initials ? (
            <span
              suppressHydrationWarning
              className={
                size === 'xl'
                  ? 'text-2xl font-black'
                  : size === 'lg'
                    ? 'text-xl font-black'
                    : 'text-xs font-bold'
              }
            >
              {initials}
            </span>
          ) : (
            <UserIcon size={size === 'xl' ? 32 : size === 'lg' ? 22 : 16} />
          )}
        </div>
      )}
      {editable && (
        <button
          type="button"
          onClick={onClick}
          className="absolute inset-0 flex items-center justify-center rounded-full bg-slate-950/55 opacity-0 transition-opacity group-hover:opacity-100 cursor-pointer"
        >
          <Camera size={18} className="text-white" />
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
      text: isVi ? 'Trọn đời' : 'Lifetime',
      detail: isVi ? 'Không giới hạn' : 'Unlimited access',
      isExpired: false,
    }
  }

  if (!expiresAt) {
    return {
      text: isVi ? 'Premium VIP' : 'Premium VIP',
      detail: isVi ? 'Tài khoản đặc quyền' : 'Exclusive VIP account',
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
      text: isVi ? 'Đã hết hạn' : 'Expired',
      detail: isVi ? `Hết hạn: ${formattedExpDate}` : `Expired: ${formattedExpDate}`,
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
      ? `Còn ${months} tháng${remDays > 0 ? ` ${remDays} ngày` : ''}`
      : `${months}mo${remDays > 0 ? ` ${remDays}d` : ''} left`
  } else if (days > 0) {
    remainingText = isVi
      ? `Còn ${days} ngày${hours > 0 ? ` ${hours} giờ` : ''}`
      : `${days}d${hours > 0 ? ` ${hours}h` : ''} left`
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
      ? `Hết hạn: ${formattedExpDate}`
      : `Expires: ${formattedExpDate}`,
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

  const planLabel = isVi
    ? user.subscription_plan === 'YEARLY'
      ? 'Gói 1 Năm'
      : user.subscription_plan === 'LIFETIME'
        ? 'Gói Trọn Đời'
        : 'Gói VIP Cao Cấp'
    : user.subscription_plan === 'YEARLY'
      ? '1-Year Plan'
      : user.subscription_plan === 'LIFETIME'
        ? 'Lifetime Plan'
        : 'Premium VIP'

  return (
    <section className="relative overflow-hidden rounded-2xl border border-border/85 bg-card shadow-xs">
      <div className="h-[3px] w-full bg-gradient-to-r from-[#232DC4] via-[#4f46e5] to-[#7c3aed]" />
      <div className="pointer-events-none absolute -left-16 -top-16 h-44 w-44 rounded-full bg-indigo-500/8 blur-3xl dark:bg-indigo-500/15" />

      <div className="relative flex flex-col justify-between gap-3 px-5 py-3 lg:flex-row lg:items-center lg:px-6">
        <div className="flex min-w-0 items-center gap-4">
          <button
            type="button"
            className="group relative shrink-0 rounded-full cursor-pointer"
            onClick={onEditClick}
            title={
              isVi
                ? 'Bấm để chỉnh sửa hồ sơ và ảnh đại diện'
                : 'Click to edit profile and avatar'
            }
          >
            <UserAvatar src={user.avatar_url} name={user.full_name} size="lg" />
            <div className="absolute inset-0 flex items-center justify-center rounded-full bg-slate-950/45 opacity-0 transition-opacity group-hover:opacity-100">
              <Camera size={18} className="text-white drop-shadow" />
            </div>
            {isPremium && (
              <div className="absolute -bottom-0.5 -right-0.5 z-10 flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-tr from-amber-500 to-orange-500 text-white shadow-sm ring-2 ring-card">
                <Crown size={12} className="fill-white" />
              </div>
            )}
          </button>

          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1
                suppressHydrationWarning
                className="truncate text-lg font-black tracking-tight text-text-primary sm:text-xl"
              >
                {user.full_name}
              </h1>

              {isPremium && (
                <span className="inline-flex items-center gap-1 rounded-full border border-amber-300/80 bg-gradient-to-r from-amber-50 to-orange-50 px-2 py-0.5 text-[10.5px] font-extrabold text-amber-700 dark:border-amber-700/60 dark:from-amber-950/60 dark:to-orange-950/50 dark:text-amber-300">
                  <Crown size={11} className="fill-amber-500 text-amber-500" />
                  <span>Premium VIP</span>
                </span>
              )}

              {user.isVerified && (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200/80 bg-emerald-50 px-2 py-0.5 text-[10.5px] font-bold text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-300">
                  <CheckCircle2 size={11} />
                  <span>{isVi ? 'Đã xác thực' : 'Verified'}</span>
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-text-secondary">
              <span
                suppressHydrationWarning
                className="inline-flex items-center gap-1.5 font-medium"
              >
                <Mail size={13} className="shrink-0 text-text-tertiary" />
                <span className="truncate">{user.email}</span>
              </span>
              {user.bio && (
                <span className="hidden max-w-md truncate text-text-tertiary sm:inline">
                  • {user.bio}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 lg:shrink-0">
          {isPremium && (
            <div className="flex items-center gap-2.5 rounded-xl border border-amber-300/65 bg-gradient-to-r from-amber-50/90 via-orange-50/45 to-card px-3.5 py-2 dark:border-amber-700/45 dark:from-amber-950/45 dark:via-orange-950/25 dark:to-card">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-xs">
                <Crown size={15} className="fill-white" />
              </div>
              <div className="min-w-0 leading-tight">
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                    {planLabel}
                  </span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[9.5px] font-extrabold ${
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
                        ? 'Hoạt động'
                        : 'Active'}
                  </span>
                </div>
                <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[11px]">
                  <span className="font-bold text-amber-700 dark:text-amber-300">
                    {subInfo.text}
                  </span>
                  <span className="hidden text-text-tertiary xl:inline">
                    · {subInfo.detail}
                  </span>
                </div>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={onEditClick}
            className="inline-flex h-10 shrink-0 items-center gap-2 rounded-xl border border-border/90 bg-card px-4 text-xs font-extrabold text-text-primary shadow-2xs transition-all hover:border-indigo-300 hover:bg-indigo-50/50 hover:text-indigo-700 dark:hover:bg-indigo-950/40 dark:hover:text-indigo-300 cursor-pointer"
          >
            <Pencil size={14} className="text-indigo-600 dark:text-indigo-400" />
            <span>{isVi ? 'Chỉnh sửa hồ sơ' : 'Edit Profile'}</span>
          </button>
        </div>
      </div>
    </section>
  )
}
