'use client'

import Link from 'next/link'
import ReactMarkdown from 'react-markdown'
import {
  Calendar,
  Clock,
  User,
  ArrowLeft,
  BookOpen,
  ArrowRight,
  Sparkles,
  ShieldCheck,
  Award,
} from 'lucide-react'
import { useLanguage } from '@/hooks/use.language'
import type { BlogPost } from '@/features/blog/types/blog'

interface BlogPostContentProps {
  post: BlogPost
}

export function BlogPostContent({ post }: BlogPostContentProps) {
  const { isVietnamese } = useLanguage()

  return (
    <>
      <header className="border-b border-border bg-surface/50 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-4xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link href="/blog" className="inline-flex items-center gap-2 text-sm font-semibold text-text-secondary hover:text-text-primary transition-colors">
            <ArrowLeft className="w-4 h-4" />
            {isVietnamese ? 'Về trang cẩm nang' : 'Back to Guides'}
          </Link>
          <Link href="/" className="flex items-center gap-2 text-lg font-black tracking-tight text-primary">
            <span className="h-2 w-2 rounded-full bg-primary shadow-[0_0_10px_#818CF8]" />
            LINGO<span className="font-light text-text-primary">SPHERE</span>
          </Link>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-8 sm:py-14">
        <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-2 text-xs sm:text-sm text-text-secondary">
          <Link href="/" className="hover:text-primary transition-colors">
            {isVietnamese ? 'Trang chủ' : 'Home'}
          </Link>
          <span>/</span>
          <Link href="/blog" className="hover:text-primary transition-colors">
            {isVietnamese ? 'Cẩm nang' : 'Blog'}
          </Link>
          <span>/</span>
          <span className="text-text-primary truncate max-w-xs sm:max-w-md">{post.title}</span>
        </nav>

        <article className="space-y-8">
          <header className="space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary border border-primary/20 text-xs font-bold uppercase tracking-wider">
              <Sparkles className="w-3 h-3" />
              {post.category}
            </div>

            <h1 className="text-2xl sm:text-4xl lg:text-5xl font-extrabold text-text-primary tracking-tight leading-tight">
              {post.title}
            </h1>

            <div className="flex flex-wrap items-center gap-4 sm:gap-6 text-xs sm:text-sm text-text-secondary pt-2 border-b border-border pb-6">
              <span className="inline-flex items-center gap-1.5 font-medium text-text-primary">
                <User className="w-4 h-4 text-primary" />
                {post.author}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-4 h-4" />
                {isVietnamese ? 'Cập nhật:' : 'Updated:'} {post.updatedAt}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-4 h-4" />
                {isVietnamese ? `${post.readTime} đọc` : `${post.readTime} read`}
              </span>
            </div>
          </header>

          <div className="p-4 sm:p-6 rounded-2xl bg-surface border-l-4 border-primary text-text-secondary text-sm sm:text-base leading-relaxed italic">
            {post.excerpt}
          </div>

          <div className="relative rounded-2xl overflow-hidden aspect-[16/9] border border-border shadow-md">
            <img
              src={post.coverImage}
              alt={post.title}
              className="w-full h-full object-cover"
              loading="eager"
            />
          </div>

          <div className="space-y-6 text-text-secondary leading-relaxed sm:text-lg">
            <ReactMarkdown
              components={{
                h2: ({ ...props }) => (
                  <h2 className="text-xl sm:text-2xl font-bold text-text-primary mt-8 mb-4 border-b border-border pb-2 flex items-center gap-2" {...props} />
                ),
                h3: ({ ...props }) => (
                  <h3 className="text-lg sm:text-xl font-semibold text-text-primary mt-6 mb-3" {...props} />
                ),
                p: ({ ...props }) => (
                  <p className="my-4 leading-relaxed text-text-secondary" {...props} />
                ),
                ul: ({ ...props }) => (
                  <ul className="list-disc list-inside space-y-2 my-4 pl-2" {...props} />
                ),
                ol: ({ ...props }) => (
                  <ol className="list-decimal list-inside space-y-2 my-4 pl-2" {...props} />
                ),
                li: ({ ...props }) => (
                  <li className="text-text-secondary" {...props} />
                ),
                strong: ({ ...props }) => (
                  <strong className="font-bold text-text-primary" {...props} />
                ),
              }}
            >
              {post.content}
            </ReactMarkdown>
          </div>

          <div className="pt-6 border-t border-border flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-text-secondary">
              {isVietnamese ? 'Chủ đề liên quan:' : 'Related topics:'}
            </span>
            {post.tags.map((tag) => (
              <span
                key={tag}
                className="px-3 py-1 rounded-full bg-surface text-text-secondary border border-border text-xs font-medium"
              >
                #{tag}
              </span>
            ))}
          </div>

          <div className="p-6 rounded-2xl bg-surface/70 border border-border flex items-start gap-4">
            <div className="p-2 rounded-xl bg-primary/10 text-primary shrink-0">
              <Award className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h4 className="text-sm font-bold text-text-primary flex items-center gap-1.5">
                {isVietnamese
                  ? 'Kiểm duyệt chuyên môn bởi LingoSphere Academic Team'
                  : 'Academically reviewed by the LingoSphere Academic Team'}
                <ShieldCheck className="w-4 h-4 text-primary inline" />
              </h4>
              <p className="text-xs text-text-secondary leading-relaxed">
                {isVietnamese
                  ? 'Nội dung bài viết được xây dựng dựa trên cấu trúc đề thi TOEIC chuẩn ETS cập nhật mới nhất, tham vấn kinh nghiệm từ các giảng viên đạt TOEIC 950+ nhằm mang lại giá trị học tập thực chất cho người học.'
                  : 'This article is crafted around the latest ETS TOEIC test structure and reviewed by TOEIC 950+ instructors to provide practical, high-impact study guidance.'}
              </p>
            </div>
          </div>

          <div className="p-8 rounded-3xl bg-gradient-to-br from-primary/15 via-surface to-surface border border-primary/30 space-y-4">
            <div className="space-y-2">
              <h3 className="text-xl sm:text-2xl font-bold text-text-primary">
                {isVietnamese
                  ? 'Sẵn sàng bứt phá điểm số TOEIC của bạn?'
                  : 'Ready to boost your TOEIC score?'}
              </h3>
              <p className="text-sm sm:text-base text-text-secondary">
                {isVietnamese
                  ? 'Áp dụng ngay các kiến thức vừa học vào bài kiểm tra mô phỏng thực tế hoặc củng cố từ vựng với phương pháp Spaced Repetition thông minh.'
                  : 'Put what you learned into practice with a realistic mock test or reinforce vocabulary using smart Spaced Repetition.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link
                href="/toeic"
                className="px-5 py-3 rounded-xl bg-primary text-primary-foreground font-bold text-sm inline-flex items-center gap-2 shadow-md hover:bg-primary/90 transition-all cursor-pointer"
              >
                {isVietnamese ? 'Làm đề thi thử TOEIC' : 'Take a TOEIC Mock Test'}
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/courses"
                className="px-5 py-3 rounded-xl bg-surface border border-border text-text-primary font-bold text-sm inline-flex items-center gap-2 hover:bg-surface-hover transition-all cursor-pointer"
              >
                <BookOpen className="w-4 h-4 text-primary" />
                {isVietnamese ? 'Khám phá khóa học' : 'Explore Courses'}
              </Link>
            </div>
          </div>
        </article>
      </main>
    </>
  )
}
