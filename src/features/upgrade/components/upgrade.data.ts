// Định nghĩa dữ liệu các gói thành viên VIP và danh sách quyền lợi nâng cấp tài khoản.
import {
  BookOpen,
  Bot,
  GraduationCap,
  Mic,
  PenTool,
  Sparkle,
} from 'lucide-react'

export interface Plan {
  id: string
  cycle: 'MONTHLY' | 'QUARTERLY' | 'YEARLY' | 'LIFETIME'
  duration: { en: string; vi: string }
  price: number
  originalPrice?: number
  perMonth: { en: string; vi: string }
  discount?: string
  recommended?: boolean
}

export const getPlans = (): Plan[] => [
  {
    id: '1-month',
    cycle: 'MONTHLY',
    duration: { en: '1 Month', vi: '1 tháng' },
    price: 79000,
    perMonth: { en: '79,000/mo', vi: '79.000đ/tháng' },
  },
  {
    id: '3-month',
    cycle: 'QUARTERLY',
    duration: { en: '3 Months', vi: '3 tháng' },
    price: 169000,
    originalPrice: 237000,
    perMonth: { en: '~56,333/mo', vi: '~56.333đ/tháng' },
    discount: '-29%',
  },
  {
    id: '12-month',
    cycle: 'YEARLY',
    duration: { en: '1 Year', vi: '1 năm' },
    price: 499000,
    originalPrice: 948000,
    perMonth: { en: '~41,583/mo', vi: '~41.583đ/tháng' },
    discount: '-47%',
    recommended: true,
  },
  {
    id: 'lifetime',
    cycle: 'LIFETIME',
    duration: { en: 'Lifetime', vi: 'Vĩnh viễn' },
    price: 1849000,
    originalPrice: 2641429,
    perMonth: { en: 'Lifetime', vi: 'Trọn đời' },
    discount: '-30%',
  },
]

export const getBenefits = (isVietnamese: boolean) => [
  {
    icon: BookOpen,
    color: 'from-indigo-500 to-blue-500 text-white shadow-indigo-500/30',
    title: isVietnamese ? 'Mở khóa toàn bộ khóa học' : 'All Courses Unlocked',
    desc: isVietnamese
      ? 'Học không giới hạn mọi bài giảng video & tài liệu độc quyền'
      : 'Unlimited access to all video lessons & study materials',
  },
  {
    icon: PenTool,
    color: 'from-violet-500 to-purple-600 text-white shadow-violet-500/30',
    title: isVietnamese ? 'AI chấm chữa Writing chi tiết' : 'AI Writing Evaluation',
    desc: isVietnamese
      ? 'Phân tích ngữ pháp, nâng cấp từ vựng và gợi ý điểm số'
      : 'Deep grammar, lexical upgrade & instant band scoring',
  },
  {
    icon: Mic,
    color: 'from-sky-500 to-cyan-500 text-white shadow-sky-500/30',
    title: isVietnamese ? 'AI chấm điểm Speaking IPA' : 'AI Speaking Scoring',
    desc: isVietnamese
      ? 'Đánh giá phát âm từng âm vị chuẩn xác cùng Whisper AI'
      : 'Phoneme-level pronunciation feedback powered by Whisper AI',
  },
  {
    icon: Bot,
    color: 'from-amber-400 to-orange-500 text-slate-950 shadow-amber-500/30',
    title: isVietnamese ? 'Gia sư AI đồng hành 24/7' : '24/7 AI Tutor',
    desc: isVietnamese
      ? 'Giải đáp ngữ pháp, giải thích câu sai chuyên sâu tức thì'
      : 'Instant explanations and interactive tutoring anytime',
  },
  {
    icon: GraduationCap,
    color: 'from-emerald-500 to-teal-600 text-white shadow-emerald-500/30',
    title: isVietnamese ? 'Thi thử TOEIC Full & Mini' : 'Unlimited TOEIC Mock Tests',
    desc: isVietnamese
      ? 'Không giới hạn lượt luyện đề chuẩn cấu trúc ETS mới nhất'
      : 'Unlimited ETS-format simulations with detailed analytics',
  },
  {
    icon: Sparkle,
    color: 'from-rose-500 to-pink-600 text-white shadow-rose-500/30',
    title: isVietnamese ? 'Trải nghiệm học tập thuần khiết' : 'Ad-free Priority Experience',
    desc: isVietnamese
      ? 'Không quảng cáo, tốc độ phản hồi AI ưu tiên tối đa'
      : 'Zero interruptions with priority AI response speed',
  },
]
