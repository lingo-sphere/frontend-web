// Component hiển thị trạng thái trống và giao diện yêu cầu đăng nhập cho danh mục khóa học.

import {
  BookOpen,
  GraduationCap,
  LogIn,
  Sparkles,
  Heart,
  Zap,
  Target,
  ArrowRight,
  BookmarkCheck,
  Bell,
  ShieldCheck,
  Compass,
  CheckCircle2,
  Award,
  PlayCircle,
  SearchX,
  RotateCcw,
  Headphones,
  Layers,
  ClipboardCheck,
} from 'lucide-react'
import type { CourseTabType } from '@/features/courses/types/course'

interface CoursesEmptyStateProps {
  activeTab: CourseTabType
  isAuthenticated: boolean
  isVi: boolean
  searchQuery?: string
  selectedCategory?: string
  onNavigateCourses: () => void
  onResetFilters?: () => void
  onNavigate?: (path: string) => void
}

export function CoursesEmptyState({
  activeTab,
  isAuthenticated,
  isVi,
  searchQuery = '',
  selectedCategory = 'all',
  onNavigateCourses,
  onResetFilters,
  onNavigate,
}: CoursesEmptyStateProps) {
  if (activeTab === 'my-courses' && !isAuthenticated) {
    return (
      <div className="w-full space-y-6">
        <div className="relative overflow-hidden rounded-3xl border border-border bg-gradient-to-br from-surface via-surface to-surface-subtle/60 p-6 sm:p-8 lg:p-10 shadow-xl shadow-primary/5 transition-all w-full">
          <div className="absolute -top-32 -left-32 w-64 h-64 rounded-full bg-primary/10 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-32 -right-32 w-64 h-64 rounded-full bg-blue-500/10 blur-3xl pointer-events-none" />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative z-10">
            <div className="lg:col-span-7 space-y-4 text-left">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-semibold">
                <GraduationCap className="w-4 h-4" />
                <span>{isVi ? 'Khóa học của tôi' : 'My Courses'}</span>
              </div>

              <h2 className="text-xl sm:text-2xl lg:text-3xl font-extrabold tracking-tight text-text-primary">
                {isVi ? 'Đăng nhập để xem khóa học của bạn' : 'Log in to view your courses'}
              </h2>

              <p className="text-xs sm:text-sm text-text-secondary leading-relaxed max-w-xl">
                {isVi
                  ? 'Đăng nhập để truy cập toàn bộ bài giảng đã mua, theo dõi tiến độ luyện thi TOEIC chuẩn ETS và tiếp tục bài học dang dở trên mọi thiết bị.'
                  : 'Log in to access your enrolled courses, track ETS-standard TOEIC test preparation, and resume your learning seamlessly across all devices.'}
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  onClick={() => {
                    window.dispatchEvent(new CustomEvent('lingosphere:open-auth-modal'))
                  }}
                  className="px-6 py-3 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs sm:text-sm font-bold transition-all cursor-pointer shadow-md shadow-primary/25 hover:shadow-lg hover:shadow-primary/35 hover:-translate-y-0.5 inline-flex items-center justify-center gap-2"
                  type="button"
                >
                  <LogIn className="w-4 h-4" />
                  <span>{isVi ? 'Đăng nhập ngay' : 'Log in now'}</span>
                </button>
                <button
                  onClick={onNavigateCourses}
                  className="px-5 py-3 rounded-xl border border-border bg-surface hover:bg-surface-hover text-text-secondary hover:text-text-primary text-xs sm:text-sm font-semibold transition-all cursor-pointer inline-flex items-center justify-center gap-2"
                  type="button"
                >
                  <span>{isVi ? 'Khám phá tất cả khóa học' : 'Explore all courses'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              <div className="pt-1 flex items-center gap-4 text-[11px] text-text-tertiary">
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-primary" />
                  {isVi ? 'Bảo mật SSL 256-bit' : '256-bit SSL encryption'}
                </span>
                <span>•</span>
                <span>{isVi ? 'Đồng bộ tiến độ tức thì' : 'Real-time sync'}</span>
              </div>
            </div>

            <div className="lg:col-span-5 grid grid-cols-1 gap-3">
              <div className="flex items-center gap-3.5 p-4 rounded-2xl bg-surface-subtle/80 border border-border/70 hover:border-primary/40 transition-all">
                <div className="w-10 h-10 rounded-xl bg-primary/15 text-primary flex items-center justify-center shrink-0">
                  <Zap className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-text-primary">{isVi ? 'Đồng bộ tiến độ' : 'Sync Progress'}</p>
                  <p className="text-xs text-text-tertiary">{isVi ? 'Lưu bài học và học tiếp mọi lúc mọi nơi' : 'Resume anytime anywhere'}</p>
                </div>
              </div>

              <div className="flex items-center gap-3.5 p-4 rounded-2xl bg-surface-subtle/80 border border-border/70 hover:border-primary/40 transition-all">
                <div className="w-10 h-10 rounded-xl bg-primary/15 text-primary flex items-center justify-center shrink-0">
                  <Target className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-text-primary">{isVi ? 'Mục tiêu TOEIC' : 'TOEIC Goal'}</p>
                  <p className="text-xs text-text-tertiary">{isVi ? 'Lộ trình tối ưu hóa theo chuẩn khảo thí ETS' : 'ETS standardized roadmap'}</p>
                </div>
              </div>

              <div className="flex items-center gap-3.5 p-4 rounded-2xl bg-surface-subtle/80 border border-border/70 hover:border-primary/40 transition-all">
                <div className="w-10 h-10 rounded-xl bg-primary/15 text-primary flex items-center justify-center shrink-0">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-text-primary">{isVi ? 'Trợ lý AI đồng hành' : 'AI Companion'}</p>
                  <p className="text-xs text-text-tertiary">{isVi ? 'Luyện Nói phát âm & chấm chữa bài Viết' : 'Speaking & Writing analysis'}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
          <div className="p-5 rounded-2xl border border-border/70 bg-surface/50 space-y-2 hover:border-primary/30 transition-all">
            <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
              <BookOpen className="w-4 h-4" />
            </div>
            <h4 className="text-sm font-bold text-text-primary">
              {isVi ? '1. Chọn lộ trình phù hợp' : '1. Choose a Path'}
            </h4>
            <p className="text-xs text-text-secondary leading-relaxed">
              {isVi
                ? 'Các khóa học đa dạng từ ngữ pháp căn bản đến bứt phá 850+ TOEIC cùng chuyên gia.'
                : 'Diverse course catalogs from grammar foundations to 850+ TOEIC mastery.'}
            </p>
          </div>

          <div className="p-5 rounded-2xl border border-border/70 bg-surface/50 space-y-2 hover:border-primary/30 transition-all">
            <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
              <PlayCircle className="w-4 h-4" />
            </div>
            <h4 className="text-sm font-bold text-text-primary">
              {isVi ? '2. Học tập tương tác' : '2. Interactive Learning'}
            </h4>
            <p className="text-xs text-text-secondary leading-relaxed">
              {isVi
                ? 'Học qua bài giảng video chất lượng cao, flashcard thông minh và luyện phản xạ tức thì.'
                : 'Study via high-definition video lectures, smart flashcards, and quick reflex exercises.'}
            </p>
          </div>

          <div className="p-5 rounded-2xl border border-border/70 bg-surface/50 space-y-2 hover:border-primary/30 transition-all">
            <div className="w-8 h-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
              <Award className="w-4 h-4" />
            </div>
            <h4 className="text-sm font-bold text-text-primary">
              {isVi ? '3. Đánh giá & Cấp chứng chỉ' : '3. Certification'}
            </h4>
            <p className="text-xs text-text-secondary leading-relaxed">
              {isVi
                ? 'Theo dõi biểu đồ tiến độ, làm bài kiểm tra định kỳ và nhận chứng nhận hoàn thành khóa.'
                : 'Track learning analytics, take periodic assessments, and earn course completion certificates.'}
            </p>
          </div>
        </div>
      </div>
    )
  }

  if (activeTab === 'wishlist' && !isAuthenticated) {
    return (
      <div className="w-full space-y-6">
        <div className="relative overflow-hidden rounded-3xl border border-border bg-gradient-to-br from-surface via-surface to-surface-subtle/60 p-6 sm:p-8 lg:p-10 shadow-xl shadow-rose-500/5 transition-all w-full">
          <div className="absolute -top-32 -left-32 w-64 h-64 rounded-full bg-rose-500/10 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-32 -right-32 w-64 h-64 rounded-full bg-pink-500/10 blur-3xl pointer-events-none" />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center relative z-10">
            <div className="lg:col-span-7 space-y-4 text-left">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-rose-500/10 border border-rose-500/20 text-rose-500 text-xs font-semibold">
                <Heart className="w-4 h-4 fill-rose-500 text-rose-500" />
                <span>{isVi ? 'Khóa học yêu thích' : 'Favorite Courses'}</span>
              </div>

              <h2 className="text-xl sm:text-2xl lg:text-3xl font-extrabold tracking-tight text-text-primary">
                {isVi ? 'Đăng nhập để xem khóa học yêu thích' : 'Log in to view your wishlist'}
              </h2>

              <p className="text-xs sm:text-sm text-text-secondary leading-relaxed max-w-xl">
                {isVi
                  ? 'Lưu lại các khóa học bạn quan tâm để dễ dàng so sánh lộ trình, theo dõi các đợt ưu đãi học phí và bắt đầu học ngay khi sẵn sàng.'
                  : 'Save your favorite courses to compare roadmaps, track tuition discounts, and start learning whenever you are ready.'}
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  onClick={() => {
                    window.dispatchEvent(new CustomEvent('lingosphere:open-auth-modal'))
                  }}
                  className="px-6 py-3 rounded-xl bg-rose-500 hover:bg-rose-600 text-white text-xs sm:text-sm font-bold transition-all cursor-pointer shadow-md shadow-rose-500/25 hover:shadow-lg hover:shadow-rose-500/35 hover:-translate-y-0.5 inline-flex items-center justify-center gap-2"
                  type="button"
                >
                  <LogIn className="w-4 h-4" />
                  <span>{isVi ? 'Đăng nhập ngay' : 'Log in now'}</span>
                </button>
                <button
                  onClick={onNavigateCourses}
                  className="px-5 py-3 rounded-xl border border-border bg-surface hover:bg-surface-hover text-text-secondary hover:text-text-primary text-xs sm:text-sm font-semibold transition-all cursor-pointer inline-flex items-center justify-center gap-2"
                  type="button"
                >
                  <span>{isVi ? 'Khám phá tất cả khóa học' : 'Explore all courses'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              <div className="pt-1 flex items-center gap-4 text-[11px] text-text-tertiary">
                <span className="flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-rose-500" />
                  {isVi ? 'Lưu trữ không giới hạn' : 'Unlimited storage'}
                </span>
                <span>•</span>
                <span>{isVi ? 'Đồng bộ tài khoản tức thì' : 'Instant account sync'}</span>
              </div>
            </div>

            <div className="lg:col-span-5 grid grid-cols-1 gap-3">
              <div className="flex items-center gap-3.5 p-4 rounded-2xl bg-surface-subtle/80 border border-border/70 hover:border-rose-500/40 transition-all">
                <div className="w-10 h-10 rounded-xl bg-rose-500/15 text-rose-500 flex items-center justify-center shrink-0">
                  <BookmarkCheck className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-text-primary">{isVi ? 'Lưu khóa học quan tâm' : 'Save Courses'}</p>
                  <p className="text-xs text-text-tertiary">{isVi ? 'Dễ dàng so sánh nội dung và học phí' : 'Compare curriculum and tuition easily'}</p>
                </div>
              </div>

              <div className="flex items-center gap-3.5 p-4 rounded-2xl bg-surface-subtle/80 border border-border/70 hover:border-rose-500/40 transition-all">
                <div className="w-10 h-10 rounded-xl bg-rose-500/15 text-rose-500 flex items-center justify-center shrink-0">
                  <Bell className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-text-primary">{isVi ? 'Nhận thông báo ưu đãi' : 'Get Discount Alerts'}</p>
                  <p className="text-xs text-text-tertiary">{isVi ? 'Cập nhật khóa học và nội dung mới' : 'New courses and learning content'}</p>
                </div>
              </div>

              <div className="flex items-center gap-3.5 p-4 rounded-2xl bg-surface-subtle/80 border border-border/70 hover:border-rose-500/40 transition-all">
                <div className="w-10 h-10 rounded-xl bg-rose-500/15 text-rose-500 flex items-center justify-center shrink-0">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-text-primary">{isVi ? 'Đồng bộ đa thiết bị' : 'Cross-Device Sync'}</p>
                  <p className="text-xs text-text-tertiary">{isVi ? 'Xem lại danh sách trên Web và Mobile' : 'Available across Web and Mobile'}</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
          <div className="p-5 rounded-2xl border border-border/70 bg-surface/50 space-y-2 hover:border-rose-500/30 transition-all">
            <div className="w-8 h-8 rounded-lg bg-rose-500/10 text-rose-500 flex items-center justify-center">
              <Compass className="w-4 h-4" />
            </div>
            <h4 className="text-sm font-bold text-text-primary">
              {isVi ? '1. Khám phá khóa học' : '1. Discover Courses'}
            </h4>
            <p className="text-xs text-text-secondary leading-relaxed">
              {isVi
                ? 'Tìm kiếm khóa học TOEIC phù hợp với trình độ mục tiêu và phong cách học của bạn.'
                : 'Browse TOEIC courses tailored to your target score and preferred study method.'}
            </p>
          </div>

          <div className="p-5 rounded-2xl border border-border/70 bg-surface/50 space-y-2 hover:border-rose-500/30 transition-all">
            <div className="w-8 h-8 rounded-lg bg-rose-500/10 text-rose-500 flex items-center justify-center">
              <Heart className="w-4 h-4 fill-rose-500 text-rose-500" />
            </div>
            <h4 className="text-sm font-bold text-text-primary">
              {isVi ? '2. Lưu lại nhanh chóng' : '2. Save Easily'}
            </h4>
            <p className="text-xs text-text-secondary leading-relaxed">
              {isVi
                ? 'Nhấn biểu tượng trái tim trên thẻ khóa học để lưu lại vào danh sách yêu thích cá nhân.'
                : 'Click the heart icon on any course card to bookmark it in your personal wishlist.'}
            </p>
          </div>

          <div className="p-5 rounded-2xl border border-border/70 bg-surface/50 space-y-2 hover:border-rose-500/30 transition-all">
            <div className="w-8 h-8 rounded-lg bg-rose-500/10 text-rose-500 flex items-center justify-center">
              <CheckCircle2 className="w-4 h-4" />
            </div>
            <h4 className="text-sm font-bold text-text-primary">
              {isVi ? '3. Sẵn sàng bắt đầu' : '3. Start Learning'}
            </h4>
            <p className="text-xs text-text-secondary leading-relaxed">
              {isVi
                ? 'Đăng ký ngay khi bạn sắp xếp được thời gian để mở khóa toàn bộ bài giảng chất lượng cao.'
                : 'Enroll whenever you are ready to unlock all premium lessons and study materials.'}
            </p>
          </div>
        </div>
      </div>
    )
  }

  const trimmedQuery = searchQuery.trim()
  const hasCategoryFilter = Boolean(selectedCategory && selectedCategory.toLowerCase() !== 'all')
  const hasActiveFilters = Boolean(trimmedQuery || hasCategoryFilter)

  if (activeTab === 'wishlist' && isAuthenticated && !hasActiveFilters) {
    return (
      <div className="relative overflow-hidden rounded-3xl border border-border/80 bg-gradient-to-br from-surface via-surface to-rose-50/40 dark:to-rose-950/15 p-8 sm:p-12 text-center max-w-2xl mx-auto shadow-lg shadow-rose-500/5 space-y-5">
        <div className="absolute -top-24 -right-24 w-56 h-56 rounded-full bg-rose-500/10 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-56 h-56 rounded-full bg-pink-500/10 blur-3xl pointer-events-none" />
        <div className="relative z-10 space-y-5">
          <div className="relative w-16 h-16 mx-auto">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-rose-500/15 to-pink-500/10 ring-1 ring-rose-500/20 text-rose-500 flex items-center justify-center shadow-sm">
              <Heart size={30} />
            </div>
            <span className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-surface border border-border shadow-sm flex items-center justify-center text-rose-500">
              <Sparkles size={12} />
            </span>
          </div>
          <div className="space-y-1.5">
            <h3 className="text-lg sm:text-xl font-extrabold tracking-tight text-text-primary">
              {isVi ? 'Chưa có khóa học trong danh sách yêu thích' : 'No favorite courses yet'}
            </h3>
            <p className="text-xs sm:text-sm text-text-secondary max-w-md mx-auto leading-relaxed">
              {isVi
                ? 'Hãy khám phá các khóa học TOEIC & Tiếng Anh, nhấn vào biểu tượng trái tim để lưu lại những khóa học bạn quan tâm.'
                : 'Explore TOEIC & English courses and click the heart icon to save courses you are interested in.'}
            </p>
          </div>
          <button
            onClick={onNavigateCourses}
            className="px-6 py-3 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs sm:text-sm font-bold transition-all cursor-pointer shadow-md shadow-primary/20 hover:shadow-lg hover:shadow-primary/30 hover:-translate-y-0.5 inline-flex items-center gap-2"
            type="button"
          >
            <Sparkles size={16} />
            <span>{isVi ? 'Khám phá tất cả khóa học' : 'Explore All Courses'}</span>
            <ArrowRight size={15} />
          </button>
        </div>
      </div>
    )
  }

  if (activeTab === 'my-courses' && isAuthenticated && !hasActiveFilters) {
    return (
      <div className="relative overflow-hidden rounded-3xl border border-border/80 bg-gradient-to-br from-surface via-surface to-indigo-50/40 dark:to-indigo-950/15 p-8 sm:p-12 text-center max-w-2xl mx-auto shadow-lg shadow-primary/5 space-y-5">
        <div className="absolute -top-24 -right-24 w-56 h-56 rounded-full bg-primary/10 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-56 h-56 rounded-full bg-blue-500/10 blur-3xl pointer-events-none" />
        <div className="relative z-10 space-y-5">
          <div className="relative w-16 h-16 mx-auto">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary/15 to-blue-500/10 ring-1 ring-primary/20 text-primary flex items-center justify-center shadow-sm">
              <GraduationCap size={30} />
            </div>
            <span className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-surface border border-border shadow-sm flex items-center justify-center text-primary">
              <Sparkles size={12} />
            </span>
          </div>
          <div className="space-y-1.5">
            <h3 className="text-lg sm:text-xl font-extrabold tracking-tight text-text-primary">
              {isVi ? 'Bạn chưa sở hữu khóa học nào' : 'No enrolled courses yet'}
            </h3>
            <p className="text-xs sm:text-sm text-text-secondary max-w-md mx-auto leading-relaxed">
              {isVi
                ? 'Hãy khám phá các khóa học TOEIC & Tiếng Anh để bắt đầu lộ trình học tập chuẩn hóa của bạn.'
                : 'Explore TOEIC & English courses to start your structured learning journey.'}
            </p>
          </div>
          <button
            onClick={onNavigateCourses}
            className="px-6 py-3 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs sm:text-sm font-bold transition-all cursor-pointer shadow-md shadow-primary/20 hover:shadow-lg hover:shadow-primary/30 hover:-translate-y-0.5 inline-flex items-center gap-2"
            type="button"
          >
            <Sparkles size={16} />
            <span>{isVi ? 'Khám phá tất cả khóa học' : 'Explore All Courses'}</span>
            <ArrowRight size={15} />
          </button>
        </div>
      </div>
    )
  }

  if (hasActiveFilters) {
    const categoryLabel =
      selectedCategory === 'TOEIC_2_SKILLS'
        ? isVi
          ? 'TOEIC 2 Kỹ Năng'
          : 'TOEIC 2 Skills'
        : selectedCategory === 'TOEIC_4_SKILLS'
          ? isVi
            ? 'TOEIC 4 Kỹ Năng'
            : 'TOEIC 4 Skills'
          : selectedCategory

    return (
      <div className="relative overflow-hidden rounded-3xl border border-border/80 bg-gradient-to-br from-surface via-surface to-surface-subtle/60 p-8 sm:p-12 text-center max-w-2xl mx-auto shadow-lg shadow-primary/5">
        <div className="absolute -top-24 -left-24 w-56 h-56 rounded-full bg-primary/10 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -right-24 w-56 h-56 rounded-full bg-blue-500/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col items-center space-y-5">
          <div className="relative">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary/15 via-indigo-500/10 to-blue-500/10 ring-1 ring-primary/20 text-primary flex items-center justify-center shadow-sm">
              <SearchX className="w-8 h-8" />
            </div>
            <span className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-surface border border-border shadow-sm flex items-center justify-center text-primary">
              <BookOpen className="w-3.5 h-3.5" />
            </span>
          </div>

          <div className="space-y-2 max-w-md">
            <div className="inline-flex flex-wrap items-center justify-center gap-1.5">
              {trimmedQuery && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-[11px] font-semibold">
                  {isVi ? `Từ khóa: "${trimmedQuery}"` : `Keyword: "${trimmedQuery}"`}
                </span>
              )}
              {hasCategoryFilter && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-600 dark:text-indigo-400 text-[11px] font-semibold">
                  {categoryLabel}
                </span>
              )}
            </div>

            <h3 className="text-lg sm:text-xl font-extrabold tracking-tight text-text-primary">
              {isVi ? 'Không tìm thấy khóa học phù hợp' : 'No matching courses found'}
            </h3>
            <p className="text-xs sm:text-sm text-text-secondary leading-relaxed">
              {isVi
                ? 'Không có khóa học nào khớp với tiêu chí lọc hiện tại. Bạn có thể đặt lại bộ lọc để xem toàn bộ danh sách khóa học.'
                : 'No courses match your current search or filter criteria. Reset filters to view all available courses.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            {onResetFilters && (
              <button
                onClick={onResetFilters}
                className="px-5 py-2.5 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs sm:text-sm font-bold transition-all cursor-pointer shadow-md shadow-primary/20 hover:shadow-lg hover:shadow-primary/30 hover:-translate-y-0.5 inline-flex items-center gap-2"
                type="button"
              >
                <RotateCcw className="w-4 h-4" />
                <span>{isVi ? 'Đặt lại bộ lọc' : 'Reset filters'}</span>
              </button>
            )}
            {onNavigate && (
              <button
                onClick={() => onNavigate('/placement-test')}
                className="px-5 py-2.5 rounded-xl border border-border bg-surface hover:bg-surface-hover text-text-secondary hover:text-text-primary text-xs sm:text-sm font-semibold transition-all cursor-pointer inline-flex items-center gap-2"
                type="button"
              >
                <ClipboardCheck className="w-4 h-4 text-primary" />
                <span>{isVi ? 'Làm đề thi đầu vào' : 'Take placement test'}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    )
  }

  const quickStartCards = [
    {
      title: isVi ? 'Đề thi đầu vào chuẩn ETS' : 'ETS Placement Test',
      description: isVi
        ? 'Đánh giá nhanh năng lực hiện tại và nhận gợi ý lộ trình học tập phù hợp.'
        : 'Assess your current proficiency and receive a tailored learning roadmap.',
      icon: Target,
      accentBg: 'bg-primary/10 text-primary',
      hoverBorder: 'hover:border-primary/40',
      path: '/placement-test',
    },
    {
      title: isVi ? 'Luyện tập 4 kỹ năng TOEIC' : 'Practice 4 TOEIC Skills',
      description: isVi
        ? 'Rèn phản xạ Nghe, Đọc, Nói và Viết với hệ thống bài tập phân theo từng Part.'
        : 'Sharpen Listening, Reading, Speaking, and Writing with structured part drills.',
      icon: Headphones,
      accentBg: 'bg-blue-500/10 text-blue-600 dark:text-blue-400',
      hoverBorder: 'hover:border-blue-500/40',
      path: '/listening',
    },
    {
      title: isVi ? 'Học từ vựng & Ngữ pháp' : 'Vocabulary & Grammar',
      description: isVi
        ? 'Ghi nhớ từ vựng theo ngữ cảnh với SRS và củng cố các chủ điểm ngữ pháp trọng tâm.'
        : 'Master vocabulary in context with SRS and reinforce essential grammar points.',
      icon: Layers,
      accentBg: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400',
      hoverBorder: 'hover:border-indigo-500/40',
      path: '/vocabulary',
    },
  ]

  return (
    <div className="w-full space-y-5">
      <div className="relative overflow-hidden rounded-3xl border border-border/80 bg-gradient-to-br from-surface via-surface to-indigo-50/40 dark:to-indigo-950/20 p-8 sm:p-10 lg:p-12 shadow-lg shadow-primary/5">
        <div className="absolute -top-28 -left-28 w-72 h-72 rounded-full bg-primary/10 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-28 -right-28 w-72 h-72 rounded-full bg-blue-500/10 blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col items-center text-center max-w-xl mx-auto space-y-5">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-semibold">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{isVi ? 'Thư viện khóa học LingoSphere' : 'LingoSphere Course Library'}</span>
          </div>

          <div className="relative">
            <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-primary via-indigo-600 to-blue-600 text-white flex items-center justify-center shadow-xl shadow-primary/25 ring-4 ring-primary/10">
              <GraduationCap className="w-10 h-10" />
            </div>
            <div className="absolute -bottom-1.5 -right-2 w-8 h-8 rounded-xl bg-surface border border-border shadow-md flex items-center justify-center text-primary">
              <BookOpen className="w-4 h-4" />
            </div>
          </div>

          <div className="space-y-2">
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-text-primary">
              {isVi ? 'Hiện chưa có khóa học nào được mở' : 'No courses available right now'}
            </h2>
            <p className="text-xs sm:text-sm text-text-secondary leading-relaxed">
              {isVi
                ? 'Các khóa học TOEIC 2 kỹ năng và 4 kỹ năng đang được đội ngũ giảng viên cập nhật. Trong lúc chờ đợi, bạn có thể làm bài đánh giá đầu vào hoặc luyện tập 4 kỹ năng ngay hôm nay.'
                : 'Our instructors are preparing and updating new TOEIC 2-skill and 4-skill courses. Meanwhile, you can take a placement test or practice all four skills right away.'}
            </p>
          </div>

          {onNavigate && (
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <button
                onClick={() => onNavigate('/placement-test')}
                className="px-6 py-3 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs sm:text-sm font-bold transition-all cursor-pointer shadow-md shadow-primary/25 hover:shadow-lg hover:shadow-primary/35 hover:-translate-y-0.5 inline-flex items-center gap-2"
                type="button"
              >
                <ClipboardCheck className="w-4 h-4" />
                <span>{isVi ? 'Làm đề thi đầu vào' : 'Take Placement Test'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => onNavigate('/listening')}
                className="px-5 py-3 rounded-xl border border-border bg-surface hover:bg-surface-hover text-text-secondary hover:text-text-primary text-xs sm:text-sm font-semibold transition-all cursor-pointer inline-flex items-center gap-2"
                type="button"
              >
                <Headphones className="w-4 h-4 text-primary" />
                <span>{isVi ? 'Luyện tập kỹ năng ngay' : 'Practice Skills Now'}</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {onNavigate && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {quickStartCards.map((card) => {
            const Icon = card.icon
            return (
              <button
                key={card.path}
                type="button"
                onClick={() => onNavigate(card.path)}
                className={`group text-left p-5 rounded-2xl border border-border/80 bg-surface/80 hover:bg-surface ${card.hoverBorder} transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md shadow-sm cursor-pointer space-y-3`}
              >
                <div className="flex items-center justify-between">
                  <div className={`w-10 h-10 rounded-xl ${card.accentBg} flex items-center justify-center`}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <ArrowRight className="w-4 h-4 text-text-tertiary group-hover:text-primary group-hover:translate-x-0.5 transition-all" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-text-primary group-hover:text-primary transition-colors">
                    {card.title}
                  </h3>
                  <p className="text-xs text-text-secondary leading-relaxed">
                    {card.description}
                  </p>
                </div>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
