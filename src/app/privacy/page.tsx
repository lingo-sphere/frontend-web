// Trang công bố chính sách bảo mật thông tin cá nhân và dữ liệu học tập của học viên LingoSphere
import type { Metadata } from 'next'
import { SITE_CONFIG } from '@/config/site.config'
import { PrivacyContent } from './privacy.content'

export const metadata: Metadata = {
  title: 'Chính Sách Bảo Mật - LingoSphere',
  description:
    'Chính sách bảo mật thông tin và an toàn dữ liệu học viên tại nền tảng học tiếng Anh & luyện thi TOEIC LingoSphere.',
  alternates: {
    canonical: `${SITE_CONFIG.url}/privacy`,
  },
}

export default function PrivacyPolicyPage() {
  return <PrivacyContent />
}
