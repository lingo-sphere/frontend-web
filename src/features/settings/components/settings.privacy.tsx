// Tab cài đặt quyền riêng tư, hiển thị trên bảng xếp hạng và lời mời kết nối học tập.
'use client'

import { Eye, ShieldCheck, Trophy, Users } from 'lucide-react'
import {
  SettingsSectionCard,
  SettingsToggleRow,
} from '@/features/settings/components/settings.ui'
import type { UserPreferences } from '@/features/user/types/user'

interface SettingsPrivacyTabProps {
  preferences: UserPreferences
  setPreferences: React.Dispatch<React.SetStateAction<UserPreferences>>
  isVi: boolean
}

export function SettingsPrivacyTab({
  preferences,
  setPreferences,
  isVi,
}: SettingsPrivacyTabProps) {
  return (
    <div className="space-y-6">
      <SettingsSectionCard
        icon={Eye}
        tone="emerald"
        title={isVi ? 'Hiển thị hồ sơ & Xã hội' : 'Profile & Social Visibility'}
        description={
          isVi
            ? 'Kiểm soát những thông tin học viên khác có thể nhìn thấy về bạn trên LingoSphere'
            : 'Control what other learners can see on LingoSphere'
        }
      >
        <div className="space-y-3">
          <SettingsToggleRow
            icon={Trophy}
            tone="amber"
            title={
              isVi
                ? 'Hiển thị tên trên Bảng xếp hạng học tập'
                : 'Display Name on Leaderboard'
            }
            description={
              isVi
                ? 'Cho phép hiển thị tên hiển thị và chuỗi ngày học của bạn cùng cộng đồng.'
                : 'Display your public learning profile and study streak to peers.'
            }
            checked={preferences.privacy.showProfile}
            onToggle={() =>
              setPreferences((prev) => ({
                ...prev,
                privacy: {
                  ...prev.privacy,
                  showProfile: !prev.privacy.showProfile,
                },
              }))
            }
          />

          <SettingsToggleRow
            icon={Users}
            tone="sky"
            title={
              isVi
                ? 'Cho phép kết nối & Nhận lời mời học tập'
                : 'Allow Study Invitations'
            }
            description={
              isVi
                ? 'Bạn bè và học viên khác có thể tìm kiếm hồ sơ và gửi lời mời học nhóm cùng bạn.'
                : 'Allow other students to find your profile and send study invitations.'
            }
            checked={preferences.privacy.allowFriendRequests}
            onToggle={() =>
              setPreferences((prev) => ({
                ...prev,
                privacy: {
                  ...prev.privacy,
                  allowFriendRequests: !prev.privacy.allowFriendRequests,
                },
              }))
            }
          />
        </div>
      </SettingsSectionCard>

      <div className="flex items-start gap-3.5 rounded-2xl border border-emerald-200/80 bg-gradient-to-r from-emerald-50/70 via-card to-card p-4.5 dark:border-emerald-800/50 dark:from-emerald-950/30">
        <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300">
          <ShieldCheck size={18} />
        </span>
        <div className="space-y-0.5">
          <h4 className="text-xs font-extrabold text-text-primary sm:text-sm">
            {isVi
              ? 'Dữ liệu cá nhân luôn được bảo mật'
              : 'Your personal credentials stay private'}
          </h4>
          <p className="text-xs leading-relaxed text-text-secondary">
            {isVi
              ? 'Email đăng nhập, số điện thoại và lịch sử điểm thi chi tiết của bạn không bao giờ hiển thị công khai với người học khác.'
              : 'Your email, phone number, and detailed exam attempt logs are never publicly shared.'}
          </p>
        </div>
      </div>
    </div>
  )
}
