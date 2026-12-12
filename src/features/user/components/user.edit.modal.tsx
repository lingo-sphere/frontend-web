// Modal chỉnh sửa thông tin hồ sơ người dùng (antd Modal + form controls) và cập nhật ảnh đại diện lên Cloudflare R2.

import { useState, useRef } from 'react'
import { Modal, Input, Select, DatePicker, Button } from 'antd'
import dayjs from 'dayjs'
import {
  X,
  Camera,
  Upload,
  Trash2,
  User as UserIcon,
  Mail,
  Phone,
  MapPin,
  Loader2,
  Check,
  ShieldCheck,
  Mars,
  Venus,
  CircleDot,
  UserRound,
  IdCard,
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
  // Giữ modal mở nội bộ để antd chạy hiệu ứng đóng trước khi component cha gỡ modal
  const [open, setOpen] = useState(true)
  const requestClose = () => {
    if (isSubmitting || isUploading) return
    setOpen(false)
  }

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

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault()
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

  const genderOptions = [
    { value: 'MALE', label: isVi ? 'Nam' : 'Male', icon: <Mars className="w-3.5 h-3.5 text-sky-500" /> },
    { value: 'FEMALE', label: isVi ? 'Nữ' : 'Female', icon: <Venus className="w-3.5 h-3.5 text-pink-500" /> },
    { value: 'OTHER', label: isVi ? 'Khác' : 'Other', icon: <CircleDot className="w-3.5 h-3.5 text-violet-500" /> },
  ]

  const fieldLabel = (text: string, required = false, extra?: React.ReactNode) => (
    <div className="mb-1.5 flex items-center justify-between gap-2">
      <span className="text-[12.5px] font-semibold text-text-secondary">
        {text}
        {required && <span className="ml-0.5 text-rose-500">*</span>}
      </span>
      {extra}
    </div>
  )

  const prefixIcon = (Icon: typeof UserIcon) => <Icon className="w-4 h-4 text-text-tertiary mr-1" />

  return (
    <Modal
      open={open}
      onCancel={requestClose}
      afterClose={onClose}
      centered
      width={680}
      footer={null}
      title={null}
      closable={false}
      mask={{ blur: true }}
      destroyOnHidden
      styles={{ container: { padding: 0, overflow: 'hidden', borderRadius: 24 }, body: { padding: 0 } }}
    >
      <form onSubmit={handleSubmit} className="flex flex-col">
        {/* Ảnh bìa gradient + avatar nổi */}
        <div className="relative h-28 bg-gradient-to-br from-indigo-600 via-blue-600 to-sky-500 overflow-hidden">
          <div className="absolute -top-10 -right-6 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
          <div className="absolute -bottom-16 left-24 h-36 w-36 rounded-full bg-sky-300/20 blur-2xl" />
          <div
            className="absolute inset-0 opacity-[0.12]"
            style={{
              backgroundImage: 'radial-gradient(circle at 1px 1px, white 1px, transparent 0)',
              backgroundSize: '18px 18px',
            }}
          />
          <div className="relative flex items-start justify-between px-6 pt-5 text-white">
            <div>
              <h3 className="text-lg font-bold leading-tight">{isVi ? 'Chỉnh sửa hồ sơ' : 'Edit profile'}</h3>
              <p className="mt-0.5 text-xs text-white/75">
                {isVi
                  ? 'Cập nhật ảnh đại diện và thông tin cá nhân của bạn'
                  : 'Update your avatar and personal information'}
              </p>
            </div>
            <button
              type="button"
              onClick={requestClose}
              aria-label={isVi ? 'Đóng' : 'Close'}
              className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white backdrop-blur-sm transition-colors hover:bg-white/25 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="px-6 pb-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            onChange={handleFileSelect}
            className="hidden"
          />

          <div className="-mt-10 flex flex-col gap-4 sm:flex-row sm:items-end">
            <div
              onClick={() => !isUploading && fileInputRef.current?.click()}
              className="group relative w-fit shrink-0 cursor-pointer"
              title={isVi ? 'Bấm để tải ảnh đại diện mới' : 'Click to upload a new avatar'}
            >
              <div className="h-24 w-24 rounded-full bg-surface p-1 shadow-lg ring-1 ring-black/5 transition-transform duration-200 group-hover:scale-[1.03]">
                <div className="relative flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-indigo-500 to-blue-600 text-white">
                  {currentAvatarSrc ? (
                    <img
                      src={currentAvatarSrc}
                      alt={isVi ? 'Ảnh đại diện' : 'Avatar'}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="text-2xl font-extrabold tracking-wider">{initials}</span>
                  )}
                  <div className="absolute inset-0 flex items-center justify-center bg-slate-950/45 text-white opacity-0 transition-opacity duration-150 group-hover:opacity-100">
                    <Camera className="w-6 h-6 drop-shadow" />
                  </div>
                  {isUploading && (
                    <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-0.5 bg-slate-950/70 text-white">
                      <Loader2 className="w-5 h-5 animate-spin text-indigo-300" />
                      <span className="text-[9px] font-medium text-indigo-100">
                        {isVi ? 'Đang tải...' : 'Uploading...'}
                      </span>
                    </div>
                  )}
                </div>
              </div>
              <span className="absolute bottom-1 right-1 flex h-7 w-7 items-center justify-center rounded-full border-2 border-surface bg-primary text-white shadow-md">
                <Camera className="w-3.5 h-3.5" />
              </span>
            </div>

            <div className="flex min-w-0 flex-1 flex-col gap-2 pb-1 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="truncate text-base font-bold text-text-primary">
                  {form.full_name || user.full_name || (isVi ? 'Chưa đặt tên' : 'Unnamed')}
                </p>
                <p className="text-[11px] text-text-tertiary">
                  {isVi ? 'PNG, JPG, WEBP · tối đa 5MB' : 'PNG, JPG, WEBP · max 5MB'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="small"
                  icon={<Upload className="w-3.5 h-3.5" />}
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isUploading}
                >
                  {currentAvatarSrc ? (isVi ? 'Thay ảnh' : 'Change') : isVi ? 'Tải ảnh lên' : 'Upload'}
                </Button>
                {Boolean(currentAvatarSrc) && (
                  <Button
                    size="small"
                    danger
                    icon={<Trash2 className="w-3.5 h-3.5" />}
                    onClick={handleRemoveAvatar}
                    disabled={isUploading}
                  >
                    {isVi ? 'Xóa' : 'Remove'}
                  </Button>
                )}
              </div>
            </div>
          </div>

          {/* Nhóm: thông tin tài khoản */}
          <div className="mt-6 flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-text-tertiary">
            <IdCard className="w-3.5 h-3.5" />
            {isVi ? 'Thông tin tài khoản' : 'Account'}
            <span className="h-px flex-1 bg-border" />
          </div>
          <div className="mt-3 grid grid-cols-1 gap-x-4 gap-y-3.5 sm:grid-cols-2">
            <div>
              {fieldLabel(isVi ? 'Tên hiển thị' : 'Display name', true)}
              <Input
                size="large"
                value={form.full_name}
                maxLength={60}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                placeholder={isVi ? 'Nhập họ và tên đầy đủ' : 'Enter your full name'}
                prefix={prefixIcon(UserIcon)}
                status={form.full_name.trim() ? undefined : 'warning'}
                allowClear
              />
            </div>
            <div>
              {fieldLabel(
                isVi ? 'Email tài khoản' : 'Account email',
                false,
                <span className="inline-flex items-center gap-1 rounded-md bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                  <ShieldCheck className="w-3 h-3" />
                  {isVi ? 'Đã xác thực' : 'Verified'}
                </span>,
              )}
              <Input size="large" value={user.email} title={user.email} disabled prefix={prefixIcon(Mail)} />
            </div>
          </div>

          {/* Nhóm: thông tin cá nhân */}
          <div className="mt-6 flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-text-tertiary">
            <UserRound className="w-3.5 h-3.5" />
            {isVi ? 'Thông tin cá nhân' : 'Personal'}
            <span className="h-px flex-1 bg-border" />
          </div>
          <div className="mt-3 grid grid-cols-1 gap-x-4 gap-y-3.5 sm:grid-cols-2">
            <div>
              {fieldLabel(isVi ? 'Số điện thoại' : 'Phone number')}
              <Input
                size="large"
                type="tel"
                inputMode="tel"
                maxLength={15}
                value={form.phone_number}
                onChange={(e) =>
                  setForm({ ...form, phone_number: e.target.value.replace(/[^\d+\s]/g, '') })
                }
                placeholder={isVi ? 'Ví dụ: 0912 345 678' : 'e.g. 0912 345 678'}
                prefix={prefixIcon(Phone)}
                allowClear
              />
            </div>
            <div>
              {fieldLabel(isVi ? 'Ngày sinh' : 'Date of birth')}
              <DatePicker
                size="large"
                className="w-full"
                format="DD/MM/YYYY"
                placeholder={isVi ? 'Chọn ngày sinh' : 'Select date'}
                value={form.date_of_birth ? dayjs(form.date_of_birth) : null}
                onChange={(date) =>
                  setForm({ ...form, date_of_birth: date ? date.format('YYYY-MM-DD') : '' })
                }
                disabledDate={(d) => d.isAfter(dayjs(), 'day') || d.isBefore(dayjs('1920-01-01'))}
                defaultPickerValue={form.date_of_birth ? undefined : dayjs().subtract(20, 'year')}
                getPopupContainer={(trigger) => trigger.parentElement ?? document.body}
              />
            </div>
            <div>
              {fieldLabel(isVi ? 'Giới tính' : 'Gender')}
              <Select
                size="large"
                className="w-full"
                allowClear
                placeholder={isVi ? 'Chọn giới tính' : 'Select gender'}
                value={form.gender || undefined}
                onChange={(value?: string) =>
                  setForm({ ...form, gender: (value ?? '') as EditProfileForm['gender'] })
                }
                options={genderOptions.map((o) => ({
                  value: o.value,
                  label: (
                    <span className="inline-flex items-center gap-2">
                      {o.icon}
                      {o.label}
                    </span>
                  ),
                }))}
                getPopupContainer={(trigger) => trigger.parentElement ?? document.body}
              />
            </div>
            <div>
              {fieldLabel(isVi ? 'Tỉnh / Thành phố' : 'City / Province')}
              <Input
                size="large"
                value={form.city}
                maxLength={60}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                placeholder={isVi ? 'Ví dụ: TP. Hồ Chí Minh' : 'e.g. Ho Chi Minh City'}
                prefix={prefixIcon(MapPin)}
                allowClear
              />
            </div>
            <div className="sm:col-span-2">
              {fieldLabel(isVi ? 'Giới thiệu bản thân' : 'Bio')}
              <Input.TextArea
                value={form.bio}
                maxLength={200}
                showCount
                autoSize={{ minRows: 3, maxRows: 5 }}
                onChange={(e) => setForm({ ...form, bio: e.target.value })}
                placeholder={
                  isVi
                    ? 'Chia sẻ vài dòng về bản thân, mục tiêu TOEIC hoặc châm ngôn học tập...'
                    : 'Share a few lines about yourself, your TOEIC goal, or your study motto...'
                }
              />
            </div>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-end gap-2.5 border-t border-border bg-surface-secondary/60 px-6 py-4">
          <Button size="large" onClick={requestClose} disabled={isSubmitting || isUploading}>
            {isVi ? 'Hủy' : 'Cancel'}
          </Button>
          <Button
            size="large"
            type="primary"
            htmlType="submit"
            loading={isSubmitting}
            disabled={isUploading}
            icon={isSubmitting ? undefined : <Check className="w-4 h-4" />}
            className="min-w-[140px] font-semibold shadow-md shadow-primary/25"
          >
            {isSubmitting ? (isVi ? 'Đang lưu...' : 'Saving...') : isVi ? 'Lưu thay đổi' : 'Save changes'}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
