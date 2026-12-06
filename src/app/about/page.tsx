// Trang giới thiệu tổng quan sứ mệnh và hệ sinh thái học tập LingoSphere
import type { Metadata } from 'next'
import { SITE_CONFIG } from '@/config/site.config'
import { AboutContent } from './about.content'

export const metadata: Metadata = {
  title: 'Giới Thiệu LingoSphere - Hệ Sinh Thái Luyện Thi TOEIC Thông Minh',
  description:
    'Tìm hiểu về LingoSphere - nền tảng tiên phong ứng dụng gia sư AI, thuật toán lặp lại ngắt quãng SRS và đề thi mô phỏng chuẩn ETS giúp học viên bứt phá điểm số TOEIC.',
  alternates: {
    canonical: `${SITE_CONFIG.url}/about`,
  },
  openGraph: {
    title: 'Giới Thiệu LingoSphere - Hệ Sinh Thái Luyện Thi TOEIC Thông Minh',
    description:
      'Tìm hiểu về LingoSphere - nền tảng tiên phong ứng dụng gia sư AI, thuật toán lặp lại ngắt quãng SRS và đề thi mô phỏng chuẩn ETS.',
    url: `${SITE_CONFIG.url}/about`,
  },
}

export default function AboutPage() {
  return <AboutContent />
}
