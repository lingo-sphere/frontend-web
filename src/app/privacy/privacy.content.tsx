'use client'

import Link from 'next/link'
import { ShieldCheck } from 'lucide-react'
import { useLanguage } from '@/hooks/use.language'

export function PrivacyContent() {
  const { isVietnamese } = useLanguage()

  return (
    <div className="min-h-screen bg-background text-text-primary">
      <header className="border-b border-border bg-surface/50 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 text-xl font-black tracking-tight text-primary">
            <span className="h-2.5 w-2.5 rounded-full bg-primary shadow-[0_0_12px_#818CF8]" />
            LINGO<span className="font-light text-text-primary">SPHERE</span>
          </Link>
          <Link href="/" className="text-sm font-medium text-text-secondary hover:text-text-primary transition-colors">
            {isVietnamese ? 'Về trang chủ' : 'Back to Home'}
          </Link>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-12 sm:py-16 space-y-8">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-primary/10 text-primary border border-primary/20 text-xs font-bold uppercase tracking-wider">
            <ShieldCheck className="w-3.5 h-3.5" />
            {isVietnamese ? 'An toàn dữ liệu' : 'Data Security'}
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-text-primary">
            {isVietnamese ? 'Chính Sách Bảo Mật Thông Tin' : 'Privacy Policy'}
          </h1>
          <p className="text-sm text-text-tertiary">
            {isVietnamese ? 'Cập nhật lần cuối: Tháng 10 năm 2026' : 'Last updated: October 2026'}
          </p>
        </div>

        <div className="prose prose-neutral dark:prose-invert max-w-none space-y-6 text-sm sm:text-base text-text-secondary leading-relaxed">
          <section className="space-y-3">
            <h2 className="text-xl font-bold text-text-primary">
              {isVietnamese ? '1. Thu Thập Thông Tin' : '1. Information We Collect'}
            </h2>
            <p>
              {isVietnamese
                ? 'LingoSphere cam kết tôn trọng và bảo vệ quyền riêng tư của mọi học viên. Khi bạn đăng ký và sử dụng dịch vụ, chúng tôi thu thập một số thông tin cần thiết nhằm cá nhân hóa trải nghiệm học tập:'
                : 'LingoSphere is committed to respecting and protecting the privacy of every learner. When you register and use our platform, we collect essential information to personalize your learning experience:'}
            </p>
            <ul className="list-disc pl-6 space-y-1">
              <li>
                {isVietnamese
                  ? 'Thông tin tài khoản: Họ tên, địa chỉ email, ảnh đại diện (khi đăng nhập qua Google).'
                  : 'Account information: Full name, email address, and profile picture (when signing in with Google).'}
              </li>
              <li>
                {isVietnamese
                  ? 'Dữ liệu học tập: Kết quả làm bài thi TOEIC, lịch sử ôn từ vựng SRS, tiến độ khóa học, chuỗi ngày học liên tục (streak).'
                  : 'Learning data: TOEIC test results, SRS vocabulary review history, course progress, and daily study streaks.'}
              </li>
              <li>
                {isVietnamese
                  ? 'Thông tin kỹ thuật: Địa chỉ IP, loại trình duyệt, hệ điều hành nhằm phục vụ bảo mật phiên đăng nhập và ngăn chặn gian lận.'
                  : 'Technical information: IP address, browser type, and operating system for session security and fraud prevention.'}
              </li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-text-primary">
              {isVietnamese ? '2. Mục Đích Sử Dụng Dữ Liệu' : '2. How We Use Your Data'}
            </h2>
            <p>
              {isVietnamese
                ? 'Dữ liệu thu thập được sử dụng duy nhất cho các mục đích:'
                : 'Collected data is used strictly for the following purposes:'}
            </p>
            <ul className="list-disc pl-6 space-y-1">
              <li>
                {isVietnamese
                  ? 'Cung cấp nội dung khóa học và phân tích điểm số bài thi TOEIC.'
                  : 'Delivering course content and detailed TOEIC exam score analytics.'}
              </li>
              <li>
                {isVietnamese
                  ? 'Tối ưu hóa thuật toán Spaced Repetition để nhắc nhở từ vựng đúng thời điểm.'
                  : 'Optimizing the Spaced Repetition algorithm to schedule timely vocabulary reviews.'}
              </li>
              <li>
                {isVietnamese
                  ? 'Bảo mật tài khoản, gửi mã xác thực OTP và thông báo quan trọng về tài khoản.'
                  : 'Securing accounts, delivering OTP verification codes, and sending important account notifications.'}
              </li>
              <li>
                {isVietnamese
                  ? 'Cải tiến chất lượng giảng dạy và trải nghiệm người dùng trên nền tảng.'
                  : 'Improving instructional quality and overall user experience across the platform.'}
              </li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-text-primary">
              {isVietnamese ? '3. Cam Kết Bảo Mật' : '3. Security Commitment'}
            </h2>
            <p>
              {isVietnamese
                ? 'Mọi mật khẩu và token xác thực được mã hóa bằng thuật toán tiêu chuẩn ngành (bcrypt, SHA-256). Chúng tôi tuyệt đối không bán, chia sẻ hoặc thương mại hóa thông tin cá nhân của học viên cho bất kỳ bên thứ ba nào.'
                : 'All passwords and authentication tokens are encrypted using industry-standard algorithms (bcrypt, SHA-256). We never sell, share, or commercialize learner personal information to any third party.'}
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-bold text-text-primary">
              {isVietnamese ? '4. Quyền Của Học Viên' : '4. Your Rights'}
            </h2>
            <p>
              {isVietnamese
                ? 'Học viên có quyền truy cập, chỉnh sửa hoặc yêu cầu xóa bỏ hoàn toàn dữ liệu cá nhân của mình bất kỳ lúc nào thông qua phần Cài đặt tài khoản hoặc liên hệ với đội ngũ hỗ trợ LingoSphere.'
                : 'Learners have the right to access, update, or request complete deletion of their personal data at any time through Account Settings or by contacting LingoSphere support.'}
            </p>
          </section>
        </div>
      </main>
    </div>
  )
}
