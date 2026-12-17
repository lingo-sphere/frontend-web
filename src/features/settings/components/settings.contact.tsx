'use client'

import { ArrowUpRight, Headphones, Mail, MessageCircle, Phone } from 'lucide-react'
import { SettingsSectionCard } from './settings.ui'

// Sample contact details. Replace these values with the administrator's contacts.
const SUPPORT_EMAIL = 'support@example.com'
const SUPPORT_PHONE = '+12025550147'
const SUPPORT_PHONE_LABEL = '+1 (202) 555-0147'

export function SettingsContactTab({ isVi }: { isVi: boolean }) {
  const channels = [
    {
      icon: Mail,
      title: isVi ? 'Email hỗ trợ' : 'Support email',
      value: SUPPORT_EMAIL,
      description: isVi ? 'Gửi câu hỏi hoặc góp ý về trải nghiệm học tập.' : 'Send questions or feedback about your learning experience.',
      href: `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent('LingoSphere - ' + (isVi ? 'Yêu cầu hỗ trợ' : 'Support request'))}`,
      action: isVi ? 'Soạn email' : 'Compose email',
    },
    {
      icon: Phone,
      title: isVi ? 'Điện thoại hỗ trợ' : 'Support phone',
      value: SUPPORT_PHONE_LABEL,
      description: isVi ? 'Liên hệ quản trị viên về tài khoản và khóa học.' : 'Contact the administrator about your account and courses.',
      href: `tel:${SUPPORT_PHONE}`,
      action: isVi ? 'Gọi điện' : 'Call',
    },
  ]

  return (
    <SettingsSectionCard
      icon={Headphones}
      tone="emerald"
      title={isVi ? 'Liên hệ quản trị viên' : 'Contact administrator'}
      description={isVi ? 'Bạn cần hỗ trợ? Chọn kênh liên hệ phù hợp bên dưới.' : 'Need help? Choose a contact option below.'}
      rightSlot={
        <span className="self-start rounded-full bg-primary-soft px-3 py-1 text-[11px] font-bold text-primary">
          {isVi ? 'Thông tin mẫu' : 'Sample contacts'}
        </span>
      }
    >
      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          {channels.map(({ icon: Icon, title, value, description, href, action }) => (
            <div key={href} className="flex min-w-0 flex-col rounded-2xl border border-border/80 bg-surface-subtle/40 p-5">
              <span className="mb-4 flex size-10 items-center justify-center rounded-xl border border-primary/15 bg-primary-soft text-primary">
                <Icon size={19} aria-hidden="true" />
              </span>
              <h3 className="text-sm font-bold text-text-primary">{title}</h3>
              <p className="mt-2 break-words text-lg font-bold text-primary">{value}</p>
              <p className="mb-5 mt-2 flex-1 text-xs leading-relaxed text-text-secondary">{description}</p>
              <a href={href} className="inline-flex items-center justify-center gap-2 rounded-xl border border-primary/20 bg-primary-soft px-4 py-2.5 text-xs font-bold text-primary transition hover:bg-primary hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
                {action}<ArrowUpRight size={14} aria-hidden="true" />
              </a>
            </div>
          ))}
        </div>
        <div className="flex items-start gap-3 rounded-2xl border border-border/70 p-4 text-xs leading-relaxed text-text-secondary">
          <MessageCircle size={18} className="mt-0.5 shrink-0 text-primary" aria-hidden="true" />
          <p>{isVi ? 'Để được hỗ trợ thuận tiện hơn, hãy mô tả vấn đề, tên khóa học và đính kèm ảnh chụp màn hình nếu có.' : 'To help us assist you, describe the issue, include the course name and attach a screenshot if available.'}</p>
        </div>
        <p className="text-[11px] leading-relaxed text-text-tertiary">
          {isVi ? 'Email và số điện thoại trên là thông tin giả lập, chưa tiếp nhận yêu cầu hỗ trợ thực tế.' : 'The email and phone number above are sample contacts and do not accept real support requests.'}
        </p>
      </div>
    </SettingsSectionCard>
  )
}
