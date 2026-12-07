// Modal chỉnh sửa thông tin hồ sơ người dùng và cập nhật ảnh đại diện lên Cloudflare R2.

import { useState, useRef } from 'react'
import {
  X,
  Camera,
  Upload,
  Trash2,
  User as UserIcon,
  Mail,
  Phone,
  Calendar,
  MapPin,
  Loader2,
  Check,
  Sparkles,
  ShieldCheck,
} from 'lucide-react'
import { resolveMediaUrl } from '@/utils/media.utils'
import { userService } from '@/features/user/services/user.service'
import { toast } from '@/store/toast.store'
import { useLanguage } from '@/hooks/use.language'
import type { User, EditProfileForm } from '@/features/user/types/user'

interface EditProfileModalProps {
  user: User
  onClose: () => void
  onSave: (data: EditProfileForm) => Promise<void> | void
}

export function EditProfileModal({ user, onClose, onSave }: EditProfileModalProps) {
  const { isVietnamese: isVi } = useLanguage()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)

  const [form, setForm] = useState<EditProfileForm>({
    full_name: user.full_name || '',
    avatar_url: user.avatar_url || '',
    bio: user.bio || '',
    phone_number: user.phone_number || '',
    date_of_birth: user.date_of_birth ? user.date_of_birth.substring(0, 10) : '',
    gender: (user.gender ? user.gender.toUpperCase() : '') as EditProfileForm['gender'],
    address: user.address || '',
    city: user.city || '',
    country: user.country || '',
  })

  const currentAvatarSrc = previewUrl
    ? previewUrl
    : form.avatar_url
      ? resolveMediaUrl(form.avatar_url)
      : ''

  const initials = (form.full_name || user.full_name || user.email || 'U')
    .split(' ')
    .filter(Boolean)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      toast.error(
        isVi
          ? 'Vui lòng chỉ chọn tệp hình ảnh (PNG, JPG, WEBP, GIF)'
          : 'Please select an image file only (PNG, JPG, WEBP, GIF)',
      )
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error(
        isVi
          ? 'Kích thước ảnh đại diện không được vượt quá 5MB'
          : 'Avatar size must not exceed 5MB',
      )
      return
    }

    const localBlob = URL.createObjectURL(file)
    setPreviewUrl(localBlob)
    setIsUploading(true)

    try {
      const uploadedUrl = await userService.uploadAvatar(file)
      if (uploadedUrl) {
        setForm((prev) => ({ ...prev, avatar_url: uploadedUrl }))
        toast.success(
          isVi
            ? 'Tải ảnh đại diện lên thành công!'
            : 'Avatar uploaded successfully!',
        )
      } else {
        toast.error(
          isVi
            ? 'Máy chủ không trả về đường dẫn ảnh hợp lệ'
            : 'Server did not return a valid image URL',
        )
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : isVi
            ? 'Tải lên ảnh đại diện thất bại'
            : 'Failed to upload avatar'
      toast.error(msg)
      setPreviewUrl(null)
    } finally {
      setIsUploading(false)
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  const handleRemoveAvatar = () => {
    setPreviewUrl(null)
    setForm((prev) => ({ ...prev, avatar_url: '' }))
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
    toast.info(
      isVi
        ? 'Đã xóa ảnh đại diện. Hãy bấm "Lưu thay đổi" để xác nhận.'
        : 'Avatar removed. Click "Save Changes" to confirm.',
    )
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.full_name.trim()) {
      toast.error(
        isVi
          ? 'Vui lòng nhập tên hiển thị của bạn'
          : 'Please enter your display name',
      )
      return
    }
    if (isUploading) {
      toast.warning(
        isVi
          ? 'Ảnh đại diện đang được tải lên, vui lòng chờ trong giây lát'
          : 'Avatar is still uploading, please wait a moment',
      )
      return
    }

    setIsSubmitting(true)
    try {
      await onSave(form)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 dark:bg-black/75 backdrop-blur-xs animate-in fade-in duration-150"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl shadow-2xl border border-slate-100 dark:border-slate-800 overflow-hidden animate-in zoom-in-95 duration-150"
      >
        <div className="relative px-5 py-3.5 border-b border-slate-100 dark:border-slate-800 bg-gradient-to-r from-indigo-500/10 via-blue-500/5 to-transparent flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-indigo-500 to-blue-600 text-white flex items-center justify-center shadow-xs">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-50 flex items-center gap-1.5 leading-tight">
                {isVi ? 'Chỉnh sửa hồ sơ' : 'Edit Profile'}
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {isVi
                  ? 'Cập nhật ảnh đại diện và thông tin cá nhân của bạn'
                  : 'Update your avatar and personal information'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col">
          <div className="p-4 sm:p-5 space-y-3.5">
            <div className="rounded-xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-700/50 p-3 flex items-center gap-3.5">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={handleFileSelect}
                className="hidden"
              />

              <div
                onClick={() => !isUploading && fileInputRef.current?.click()}
                className="relative group cursor-pointer shrink-0"
                title={isVi ? 'Bấm để tải ảnh đại diện mới' : 'Click to upload a new avatar'}
              >
                <div className="w-16 h-16 sm:w-18 sm:h-18 rounded-full p-0.5 bg-gradient-to-tr from-indigo-500 via-blue-400 to-indigo-500 shadow-md shadow-indigo-500/15 transition-transform duration-150 group-hover:scale-105">
                  <div className="w-full h-full rounded-full overflow-hidden bg-slate-900 dark:bg-slate-800 flex items-center justify-center text-white relative">
                    {currentAvatarSrc ? (
                      <img
                        src={currentAvatarSrc}
                        alt={isVi ? 'Ảnh đại diện' : 'Avatar'}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-xl font-extrabold tracking-wider bg-gradient-to-br from-white to-slate-300 bg-clip-text text-transparent">
                        {initials}
                      </span>
                    )}

                    <div className="absolute inset-0 bg-slate-950/50 backdrop-blur-[1px] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity duration-150 text-white">
                      <Camera className="w-5 h-5 drop-shadow" />
                    </div>

                    {isUploading && (
                      <div className="absolute inset-0 bg-slate-950/70 backdrop-blur-[2px] flex flex-col items-center justify-center text-white z-10">
                        <Loader2 className="w-5 h-5 animate-spin text-indigo-400" />
                        <span className="text-[9px] font-medium text-indigo-200">
                          {isVi ? 'Đang tải...' : 'Uploading...'}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation()
                    fileInputRef.current?.click()
                  }}
                  disabled={isUploading}
                  className="absolute -bottom-1 -right-1 p-1.5 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white shadow-md border-2 border-white dark:border-slate-900 transition transform hover:scale-110 active:scale-95"
                >
                  <Camera className="w-3 h-3" />
                </button>
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 uppercase tracking-wide">
                    {isVi ? 'Ảnh đại diện tài khoản' : 'Account Avatar'}
                  </h4>
                  <span className="text-[10px] text-slate-400 font-medium">
                    {isVi ? 'PNG, JPG, WEBP (Tối đa 5MB)' : 'PNG, JPG, WEBP (Max 5MB)'}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isUploading}
                    className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-lg bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-700 dark:text-indigo-400 border border-indigo-500/20 transition-all cursor-pointer"
                  >
                    <Upload className="w-3 h-3" />
                    {currentAvatarSrc
                      ? isVi
                        ? 'Thay ảnh khác'
                        : 'Change Photo'
                      : isVi
                        ? 'Tải ảnh lên'
                        : 'Upload Photo'}
                  </button>

                  {Boolean(currentAvatarSrc) && (
                    <button
                      type="button"
                      onClick={handleRemoveAvatar}
                      disabled={isUploading}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-500/20 transition-all cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      {isVi ? 'Xóa' : 'Remove'}
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  {isVi ? 'Tên hiển thị' : 'Display Name'} <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                    <UserIcon className="w-3.5 h-3.5" />
                  </div>
                  <input
                    type="text"
                    value={form.full_name}
                    onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                    placeholder={isVi ? 'Nhập họ và tên đầy đủ của bạn' : 'Enter your full name'}
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                    {isVi ? 'Email tài khoản' : 'Account Email'}
                  </label>
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-950/60 px-2 py-0.5 rounded-md border border-indigo-500/20">
                    <ShieldCheck className="w-3 h-3" />
                    {isVi ? 'Đã xác thực' : 'Verified'}
                  </span>
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                    <Mail className="w-3.5 h-3.5" />
                  </div>
                  <input
                    type="text"
                    disabled
                    value={user.email}
                    title={user.email}
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200/60 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-800/50 text-slate-700 dark:text-slate-300 text-sm cursor-not-allowed select-all font-medium"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  {isVi ? 'Số điện thoại' : 'Phone Number'}
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                    <Phone className="w-3.5 h-3.5" />
                  </div>
                  <input
                    type="tel"
                    value={form.phone_number}
                    onChange={(e) => setForm({ ...form, phone_number: e.target.value })}
                    placeholder={isVi ? 'Ví dụ: 0912 345 678' : 'e.g. 0912 345 678'}
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  {isVi ? 'Ngày sinh' : 'Date of Birth'}
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                    <Calendar className="w-3.5 h-3.5" />
                  </div>
                  <input
                    type="date"
                    value={form.date_of_birth}
                    onChange={(e) => setForm({ ...form, date_of_birth: e.target.value })}
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all cursor-pointer"
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  {isVi ? 'Giới tính' : 'Gender'}
                </label>
                <select
                  value={form.gender || ''}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      gender: e.target.value as EditProfileForm['gender'],
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all cursor-pointer"
                >
                  <option value="">{isVi ? 'Chọn giới tính' : 'Select gender'}</option>
                  <option value="MALE">{isVi ? 'Nam' : 'Male'}</option>
                  <option value="FEMALE">{isVi ? 'Nữ' : 'Female'}</option>
                  <option value="OTHER">{isVi ? 'Khác' : 'Other'}</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider mb-1">
                  {isVi ? 'Tỉnh / Thành phố' : 'City / Province'}
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                    <MapPin className="w-3.5 h-3.5" />
                  </div>
                  <input
                    type="text"
                    value={form.city}
                    onChange={(e) => setForm({ ...form, city: e.target.value })}
                    placeholder={isVi ? 'Ví dụ: TP. Hồ Chí Minh' : 'e.g. Ho Chi Minh City'}
                    className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
                  />
                </div>
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">
                  {isVi ? 'Giới thiệu bản thân' : 'Bio'}
                </label>
                <span className="text-[10px] font-medium text-slate-400">
                  {form.bio.length}/200
                </span>
              </div>
              <textarea
                value={form.bio}
                maxLength={200}
                onChange={(e) => setForm({ ...form, bio: e.target.value })}
                placeholder={
                  isVi
                    ? 'Chia sẻ vài dòng về bản thân, mục tiêu điểm số TOEIC hoặc châm ngôn học tập...'
                    : 'Share a few lines about yourself, your TOEIC goal, or your study motto...'
                }
                className="w-full h-16 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm placeholder:text-slate-400 resize-none focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all leading-normal"
              />
            </div>
          </div>

          <div className="px-5 py-3 border-t border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/80 flex items-center justify-end gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting || isUploading}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 text-sm font-semibold transition-colors disabled:opacity-50 cursor-pointer"
            >
              {isVi ? 'Hủy' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={isSubmitting || isUploading}
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white text-sm font-semibold shadow-sm shadow-indigo-500/20 flex items-center gap-1.5 transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>{isVi ? 'Đang lưu...' : 'Saving...'}</span>
                </>
              ) : (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>{isVi ? 'Lưu thay đổi' : 'Save Changes'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
