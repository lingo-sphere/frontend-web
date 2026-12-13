// Tab cài đặt thông tin định danh tài khoản cá nhân và đổi mật khẩu bảo mật.
'use client'

import { useState } from 'react'
import Image from 'next/image'
import {
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  Phone,
  Save,
  ShieldCheck,
  Trash2,
  TriangleAlert,
  User as UserIcon,
} from 'lucide-react'
import { Modal, Input as AntInput } from 'antd'
import { Input } from '@/components/input'
import { authService } from '@/features/auth/services/auth.service'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { SettingsSectionCard } from '@/features/settings/components/settings.ui'
import { toast } from '@/store/toast.store'
import type { User } from '@/types/api.types'
import { resolveMediaUrl } from '@/utils/media.utils'

interface SettingsAccountTabProps {
  fullName: string
  setFullName: (name: string) => void
  phoneNumber: string
  setPhoneNumber: (phone: string) => void
  onSaveAccount: () => Promise<void>
  isSavingAccount: boolean
  authUser: User | null
  isVi: boolean
  initials: string
}

export function SettingsAccountTab({
  fullName,
  setFullName,
  phoneNumber,
  setPhoneNumber,
  onSaveAccount,
  isSavingAccount,
  authUser,
  isVi,
  initials,
}: SettingsAccountTabProps) {
  const [oldPassword, setOldPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showOldPass, setShowOldPass] = useState(false)
  const [showNewPass, setShowNewPass] = useState(false)
  const [isChangingPass, setIsChangingPass] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleteConfirmText, setDeleteConfirmText] = useState('')
  const [isDeleting, setIsDeleting] = useState(false)
  const logout = useAuthStore((s) => s.logout)

  // Học viên phải gõ đúng email để xác nhận, tránh bấm nhầm
  const deleteConfirmTarget = (authUser?.email || '').trim().toLowerCase()
  const canConfirmDelete =
    deleteConfirmTarget.length > 0 && deleteConfirmText.trim().toLowerCase() === deleteConfirmTarget

  const handleDeleteAccount = async () => {
    if (!canConfirmDelete) return
    setIsDeleting(true)
    try {
      await authService.deleteAccount()
      setDeleteOpen(false)
      toast.success(
        isVi
          ? 'Tài khoản của bạn đã được xóa. Liên hệ bộ phận hỗ trợ nếu muốn khôi phục.'
          : 'Your account has been deleted. Contact support if you want to restore it.',
        isVi ? 'Đã xóa tài khoản' : 'Account deleted',
      )
      await logout()
    } catch (error: unknown) {
      const apiErr = error as { response?: { data?: { message?: string } }; message?: string }
      toast.error(
        apiErr?.response?.data?.message ||
          apiErr?.message ||
          (isVi ? 'Không thể xóa tài khoản. Vui lòng thử lại sau.' : 'Failed to delete account. Please try again later.'),
        isVi ? 'Lỗi xóa tài khoản' : 'Error',
      )
    } finally {
      setIsDeleting(false)
    }
  }

  const hasMinLength = newPassword.length >= 6
  const passwordsMatch =
    confirmPassword.length > 0 && newPassword === confirmPassword

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!oldPassword) {
      toast.warning(
        isVi
          ? 'Vui lòng nhập mật khẩu hiện tại.'
          : 'Please enter your current password.',
        isVi ? 'Thiếu thông tin' : 'Missing input',
      )
      return
    }
    if (!hasMinLength) {
      toast.warning(
        isVi
          ? 'Mật khẩu mới phải có tối thiểu 6 ký tự.'
          : 'New password must be at least 6 characters.',
        isVi ? 'Mật khẩu yếu' : 'Weak password',
      )
      return
    }
    if (newPassword !== confirmPassword) {
      toast.warning(
        isVi
          ? 'Mật khẩu xác nhận không trùng khớp.'
          : 'Confirmation password does not match.',
        isVi ? 'Không trùng khớp' : 'Mismatch',
      )
      return
    }
    if (!authUser?.user_id) {
      toast.error(
        isVi
          ? 'Vui lòng đăng nhập lại để đổi mật khẩu.'
          : 'Please re-login to change password.',
        isVi ? 'Lỗi xác thực' : 'Authentication error',
      )
      return
    }

    setIsChangingPass(true)
    try {
      await authService.changePassword(authUser.user_id, {
        old_password: oldPassword,
        new_password: newPassword,
      })
      toast.success(
        isVi
          ? 'Đổi mật khẩu thành công! Tài khoản của bạn đã được bảo vệ.'
          : 'Password updated successfully!',
        isVi ? 'Đổi mật khẩu' : 'Security',
      )
      setOldPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } catch (error: unknown) {
      const apiErr = error as {
        response?: { data?: { message?: string } }
        message?: string
      }
      const msg =
        apiErr?.response?.data?.message ||
        apiErr?.message ||
        (isVi
          ? 'Mật khẩu hiện tại không đúng hoặc lỗi hệ thống.'
          : 'Current password incorrect.')
      toast.error(msg, isVi ? 'Lỗi đổi mật khẩu' : 'Error')
    } finally {
      setIsChangingPass(false)
    }
  }

  return (
    <div className="space-y-6">
      <section className="overflow-hidden rounded-[26px] border border-border/85 bg-card shadow-2xs transition-shadow hover:shadow-sm">
        <div className="relative overflow-hidden border-b border-border/75 bg-gradient-to-r from-indigo-50/85 via-card to-sky-50/55 p-5 sm:p-6 dark:from-indigo-950/35 dark:via-card dark:to-sky-950/25">
          <div className="pointer-events-none absolute -right-10 -top-10 h-32 w-32 rounded-full bg-indigo-400/15 blur-2xl" />

          <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-[#232DC4] to-[#4f46e5] text-xl font-black text-white shadow-md ring-4 ring-card">
                {authUser?.avatar_url ? (
                  <Image
                    src={resolveMediaUrl(authUser.avatar_url)}
                    alt={authUser.full_name}
                    fill
                    unoptimized
                    className="object-cover"
                  />
                ) : (
                  <span>{initials}</span>
                )}
              </div>

              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="truncate text-lg font-black tracking-tight text-text-primary">
                    {authUser?.full_name}
                  </h2>
                  <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200/90 bg-emerald-50 px-2.5 py-0.5 text-[10.5px] font-extrabold text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300">
                    <CheckCircle2 size={11} />
                    <span>{isVi ? 'Đã xác thực' : 'Verified'}</span>
                  </span>
                </div>

                <p className="flex items-center gap-1.5 text-xs font-medium text-text-secondary">
                  <Mail size={12} className="text-text-tertiary" />
                  <span className="truncate">{authUser?.email}</span>
                </p>

                <div className="flex items-center gap-2 pt-0.5">
                  <span className="text-[11px] font-semibold text-text-tertiary">
                    {isVi ? 'Vai trò:' : 'Role:'}
                  </span>
                  <span className="rounded-md border border-indigo-200/80 bg-indigo-50 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-indigo-700 dark:border-indigo-800/60 dark:bg-indigo-950/60 dark:text-indigo-300">
                    {authUser?.role}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-5 p-5 sm:p-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="flex items-center gap-1.5 text-xs font-extrabold text-text-secondary">
                <UserIcon size={13} className="text-indigo-600 dark:text-indigo-400" />
                <span>{isVi ? 'Họ và tên hiển thị' : 'Full Name'}</span>
              </label>
              <Input
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={isVi ? 'Nhập họ và tên...' : 'Enter your name...'}
                className="h-11 rounded-xl border-border/90 bg-surface-subtle/40 text-xs font-semibold transition focus:bg-card focus:ring-2 focus:ring-indigo-500/20 sm:text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="flex items-center gap-1.5 text-xs font-extrabold text-text-secondary">
                <Phone size={13} className="text-sky-600 dark:text-sky-400" />
                <span>{isVi ? 'Số điện thoại' : 'Phone Number'}</span>
              </label>
              <Input
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder={isVi ? '09xx xxx xxx' : '+84 xxx...'}
                className="h-11 rounded-xl border-border/90 bg-surface-subtle/40 text-xs font-semibold transition focus:bg-card focus:ring-2 focus:ring-indigo-500/20 sm:text-sm"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="flex items-center gap-1.5 text-xs font-extrabold text-text-secondary">
              <Mail size={13} className="text-violet-600 dark:text-violet-400" />
              <span>{isVi ? 'Địa chỉ Email đăng nhập' : 'Login Email'}</span>
            </label>
            <div className="relative">
              <Input
                value={authUser?.email || ''}
                disabled
                className="h-11 cursor-not-allowed rounded-xl border-border/80 bg-surface-subtle/75 pr-28 text-xs font-semibold text-text-tertiary sm:text-sm"
              />
              <span className="absolute right-2.5 top-1/2 inline-flex -translate-y-1/2 items-center gap-1 rounded-lg border border-emerald-200/80 bg-emerald-50 px-2 py-0.5 text-[10.5px] font-extrabold text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/60 dark:text-emerald-300">
                <ShieldCheck size={12} />
                <span>{isVi ? 'Bảo vệ' : 'Protected'}</span>
              </span>
            </div>
            <p className="text-[11.5px] text-text-tertiary">
              {isVi
                ? 'Email dùng để đăng nhập và nhận thông báo quan trọng. Không thể tự ý thay đổi vì lý do an toàn.'
                : 'Email is used for sign-in and recovery notices.'}
            </p>
          </div>

          <div className="flex justify-end border-t border-border/65 pt-4">
            <button
              type="button"
              disabled={isSavingAccount}
              onClick={() => void onSaveAccount()}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-xs font-bold text-white shadow-xs transition hover:brightness-105 disabled:opacity-55 sm:text-sm cursor-pointer"
            >
              {isSavingAccount ? (
                <>
                  <Loader2 size={15} className="animate-spin" />
                  <span>{isVi ? 'Đang lưu thông tin...' : 'Saving info...'}</span>
                </>
              ) : (
                <>
                  <Save size={15} />
                  <span>
                    {isVi ? 'Lưu thông tin cá nhân' : 'Save Personal Info'}
                  </span>
                </>
              )}
            </button>
          </div>
        </div>
      </section>

      <SettingsSectionCard
        icon={KeyRound}
        tone="amber"
        title={isVi ? 'Đổi mật khẩu tài khoản' : 'Change Password'}
        description={
          isVi
            ? 'Cập nhật mật khẩu định kỳ để bảo vệ tài khoản an toàn tối đa'
            : 'Keep your account secure with a strong password'
        }
      >
        <form onSubmit={handleChangePassword} className="space-y-4">
          <div className="max-w-md space-y-1.5">
            <label className="flex items-center gap-1.5 text-xs font-extrabold text-text-secondary">
              <Lock size={13} className="text-amber-600 dark:text-amber-400" />
              <span>{isVi ? 'Mật khẩu hiện tại' : 'Current Password'}</span>
            </label>
            <div className="relative">
              <Input
                type={showOldPass ? 'text' : 'password'}
                value={oldPassword}
                onChange={(e) => setOldPassword(e.target.value)}
                placeholder="••••••••"
                className="h-11 rounded-xl border-border/90 bg-surface-subtle/40 pr-10 text-xs focus:bg-card focus:ring-2 focus:ring-indigo-500/20 sm:text-sm"
              />
              <button
                type="button"
                onClick={() => setShowOldPass(!showOldPass)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-text-tertiary transition hover:text-text-primary cursor-pointer"
              >
                {showOldPass ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label className="block text-xs font-extrabold text-text-secondary">
                {isVi ? 'Mật khẩu mới' : 'New Password'}
              </label>
              <div className="relative">
                <Input
                  type={showNewPass ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  className="h-11 rounded-xl border-border/90 bg-surface-subtle/40 pr-10 text-xs focus:bg-card focus:ring-2 focus:ring-indigo-500/20 sm:text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPass(!showNewPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-text-tertiary transition hover:text-text-primary cursor-pointer"
                >
                  {showNewPass ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-extrabold text-text-secondary">
                {isVi ? 'Xác nhận mật khẩu mới' : 'Confirm New Password'}
              </label>
              <Input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                className="h-11 rounded-xl border-border/90 bg-surface-subtle/40 text-xs focus:bg-card focus:ring-2 focus:ring-indigo-500/20 sm:text-sm"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold transition ${
                  hasMinLength
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-300'
                    : 'border-border/80 bg-surface-subtle text-text-tertiary'
                }`}
              >
                <CheckCircle2 size={12} />
                <span>{isVi ? 'Tối thiểu 6 ký tự' : 'At least 6 chars'}</span>
              </span>

              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold transition ${
                  passwordsMatch
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/50 dark:text-emerald-300'
                    : 'border-border/80 bg-surface-subtle text-text-tertiary'
                }`}
              >
                <CheckCircle2 size={12} />
                <span>{isVi ? 'Khớp mật khẩu xác nhận' : 'Matches confirmation'}</span>
              </span>
            </div>

            <button
              type="submit"
              disabled={isChangingPass}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#232DC4] to-[#4f46e5] px-5 text-xs font-extrabold text-white shadow-md shadow-indigo-600/20 transition hover:brightness-105 disabled:opacity-60 cursor-pointer"
            >
              {isChangingPass ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>{isVi ? 'Đang cập nhật...' : 'Updating...'}</span>
                </>
              ) : (
                <>
                  <KeyRound size={14} />
                  <span>{isVi ? 'Cập nhật mật khẩu' : 'Update Password'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </SettingsSectionCard>

      <SettingsSectionCard
        icon={Trash2}
        tone="rose"
        title={isVi ? 'Xóa tài khoản' : 'Delete Account'}
        description={
          isVi
            ? 'Vô hiệu hóa tài khoản và đăng xuất khỏi mọi thiết bị'
            : 'Deactivate your account and sign out of all devices'
        }
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <ul className="space-y-1.5 text-[12.5px] leading-5 text-text-secondary">
            <li>
              {isVi
                ? '• Bạn sẽ không thể đăng nhập bằng tài khoản này nữa.'
                : '• You will no longer be able to sign in with this account.'}
            </li>
            <li>
              {isVi
                ? '• Dữ liệu học tập được lưu giữ, bộ phận hỗ trợ có thể khôi phục khi bạn yêu cầu.'
                : '• Your study data is kept; support can restore the account on request.'}
            </li>
          </ul>
          <button
            type="button"
            onClick={() => {
              setDeleteConfirmText('')
              setDeleteOpen(true)
            }}
            className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-5 text-xs font-extrabold text-rose-600 transition hover:bg-rose-100 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-400 dark:hover:bg-rose-950/70 cursor-pointer"
          >
            <Trash2 size={14} />
            <span>{isVi ? 'Xóa tài khoản' : 'Delete Account'}</span>
          </button>
        </div>
      </SettingsSectionCard>

      <Modal
        open={deleteOpen}
        centered
        width={460}
        onCancel={() => !isDeleting && setDeleteOpen(false)}
        mask={{ closable: !isDeleting }}
        okText={isVi ? 'Xóa tài khoản' : 'Delete account'}
        cancelText={isVi ? 'Hủy' : 'Cancel'}
        okButtonProps={{ danger: true, disabled: !canConfirmDelete, loading: isDeleting }}
        cancelButtonProps={{ disabled: isDeleting }}
        onOk={() => void handleDeleteAccount()}
        title={
          <span className="flex items-center gap-2 text-rose-600 dark:text-rose-400">
            <TriangleAlert size={18} />
            {isVi ? 'Xóa tài khoản của bạn?' : 'Delete your account?'}
          </span>
        }
      >
        <div className="space-y-3 pt-1 text-[13px] leading-6 text-text-secondary">
          <p>
            {isVi
              ? 'Tài khoản sẽ bị vô hiệu hóa ngay và bạn sẽ bị đăng xuất khỏi mọi thiết bị. Tiến độ học, lịch sử thi và chứng chỉ vẫn được lưu giữ — liên hệ bộ phận hỗ trợ nếu muốn khôi phục.'
              : 'Your account will be deactivated immediately and signed out everywhere. Progress, exam history and certificates are kept — contact support to restore it.'}
          </p>
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-text-primary">
              {isVi ? 'Nhập email của bạn để xác nhận:' : 'Type your email to confirm:'}{' '}
              <span className="font-mono text-rose-600 dark:text-rose-400">{authUser?.email}</span>
            </label>
            <AntInput
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              placeholder={authUser?.email || ''}
              autoComplete="off"
              status={deleteConfirmText && !canConfirmDelete ? 'error' : undefined}
              onPressEnter={() => void handleDeleteAccount()}
              disabled={isDeleting}
            />
          </div>
        </div>
      </Modal>
    </div>
  )
}
