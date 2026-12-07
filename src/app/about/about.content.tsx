'use client'

import Link from 'next/link'
import { Brain, Sparkles, Target, ArrowRight } from 'lucide-react'
import { useLanguage } from '@/hooks/use.language'

export function AboutContent() {
  const { isVietnamese } = useLanguage()

  return (
    <div className="min-h-screen bg-background text-text-primary">
      <header className="border-b border-border bg-surface/50 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 text-xl font-black tracking-tight text-primary">
            <span className="h-2.5 w-2.5 rounded-full bg-primary shadow-[0_0_12px_#818CF8]" />
            LINGO<span className="font-light text-text-primary">SPHERE</span>
          </Link>
          <div className="flex items-center gap-4 text-sm font-medium">
            <Link href="/courses" className="text-text-secondary hover:text-text-primary transition-colors">
              {isVietnamese ? 'Khóa học' : 'Courses'}
            </Link>
            <Link href="/toeic" className="text-text-secondary hover:text-text-primary transition-colors">
              {isVietnamese ? 'Thi thử TOEIC' : 'TOEIC Mock Tests'}
            </Link>
            <Link href="/login" className="px-4 py-2 rounded-xl bg-primary text-primary-foreground font-semibold hover:bg-primary/90 transition-all">
              {isVietnamese ? 'Đăng nhập' : 'Sign In'}
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-12 sm:py-16 space-y-12">
        <section className="text-center space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-primary/10 text-primary border border-primary/20 text-xs font-bold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" />
            {isVietnamese ? 'Về chúng tôi' : 'About Us'}
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-text-primary leading-tight">
            {isVietnamese ? (
              <>
                Đột Phá Điểm Số TOEIC Cùng <span className="text-primary">LingoSphere</span>
              </>
            ) : (
              <>
                Break Through Your TOEIC Score with <span className="text-primary">LingoSphere</span>
              </>
            )}
          </h1>
          <p className="text-base sm:text-lg text-text-secondary max-w-2xl mx-auto leading-relaxed">
            {isVietnamese
              ? 'LingoSphere ra đời với sứ mệnh xóa bỏ cách học vẹt thụ động, mang đến phương pháp học tiếng Anh tư duy logic, kết hợp công nghệ trí tuệ nhân tạo và khoa học não bộ.'
              : 'LingoSphere was built to replace passive rote memorization with logical English learning powered by artificial intelligence and cognitive memory science.'}
          </p>
        </section>

        <section className="grid sm:grid-cols-3 gap-6 pt-6">
          <div className="p-6 rounded-2xl border border-border bg-surface space-y-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <Brain className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-bold text-text-primary">
              {isVietnamese ? 'Khoa Học Trí Nhớ SRS' : 'SRS Memory Science'}
            </h2>
            <p className="text-sm text-text-secondary leading-relaxed">
              {isVietnamese
                ? 'Thuật toán lặp lại ngắt quãng Spaced Repetition tính toán chính xác chu kỳ quên lãng để nhắc nhở từ vựng vào đúng thời điểm vàng.'
                : 'Our Spaced Repetition algorithm models your forgetting curve to schedule vocabulary reviews at the optimal moment.'}
            </p>
          </div>

          <div className="p-6 rounded-2xl border border-border bg-surface space-y-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <Target className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-bold text-text-primary">
              {isVietnamese ? 'Mô Phỏng Chuẩn ETS' : 'ETS-Standard Simulations'}
            </h2>
            <p className="text-sm text-text-secondary leading-relaxed">
              {isVietnamese
                ? 'Ngân hàng đề thi TOEIC bám sát cấu trúc mới nhất của ETS với đầy đủ 7 Part, audio thực chiến và phân tích đáp án chi tiết.'
                : 'A TOEIC exam bank aligned with the latest ETS format across all 7 Parts, complete with authentic audio and detailed explanations.'}
            </p>
          </div>

          <div className="p-6 rounded-2xl border border-border bg-surface space-y-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-bold text-text-primary">
              {isVietnamese ? 'Gia Sư AI Đồng Hành' : '24/7 AI Tutor'}
            </h2>
            <p className="text-sm text-text-secondary leading-relaxed">
              {isVietnamese
                ? 'Trợ lý AI hỗ trợ giải thích bẫy đề thi, chấm điểm phát âm qua Whisper STT và định hướng lộ trình học tập cá nhân hóa 24/7.'
                : 'An AI assistant that explains common exam traps, scores pronunciation via Whisper STT, and personalizes your study roadmap 24/7.'}
            </p>
          </div>
        </section>

        <section className="p-8 rounded-3xl border border-border bg-surface-subtle space-y-6">
          <h2 className="text-2xl font-bold text-text-primary">
            {isVietnamese ? 'Triết Lý Đào Tạo' : 'Learning Philosophy'}
          </h2>
          <div className="space-y-4 text-text-secondary text-sm sm:text-base leading-relaxed">
            <p>
              {isVietnamese
                ? 'Tại LingoSphere, chúng tôi tin rằng ngôn ngữ là cánh cửa mở ra cơ hội nghề nghiệp toàn cầu. Mỗi học viên đều sở hữu tốc độ tiếp thu và mục tiêu khác biệt. Vì vậy, nền tảng được thiết kế xoay quanh tính cá nhân hóa tối đa.'
                : 'At LingoSphere, we believe language opens doors to global career opportunities. Every learner has a unique pace and target, so our platform is designed around deep personalization.'}
            </p>
            <p>
              {isVietnamese
                ? 'Từ những người mất gốc muốn đạt 450+ để tốt nghiệp đại học, đến những chuyên viên muốn bứt phá 850+ để thăng tiến trong môi trường quốc tế, LingoSphere cung cấp lộ trình trực quan và hệ thống đo lường tiến độ minh bạch.'
                : 'From beginners aiming for 450+ for university graduation to professionals pushing past 850+ for international career growth, LingoSphere delivers clear learning paths and transparent progress analytics.'}
            </p>
          </div>
        </section>

        <section className="text-center py-6">
          <Link
            href="/courses"
            className="inline-flex items-center gap-2 px-8 py-4 rounded-2xl bg-primary text-primary-foreground font-bold shadow-lg shadow-primary/25 hover:bg-primary/90 transition-all cursor-pointer"
          >
            {isVietnamese ? 'Khám phá các khóa học TOEIC ngay' : 'Explore TOEIC Courses Now'}
            <ArrowRight className="w-4 h-4" />
          </Link>
        </section>
      </main>
    </div>
  )
}
