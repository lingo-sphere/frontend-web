// Tab hiển thị gói thành viên Premium VIP, quyền lợi nổi bật và nút nâng cấp hoặc gia hạn.
'use client'

import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Crown,
  Mic,
  Sparkles,
} from 'lucide-react'

interface SettingsVipTabProps {
  isPremium: boolean
  remainingSubText: string
  onOpenUpgrade: () => void
  isVi: boolean
}

export function SettingsVipTab({
  isPremium,
  remainingSubText,
  onOpenUpgrade,
  isVi,
}: SettingsVipTabProps) {
  const benefits = [
    {
      title: isVi ? 'Không giới hạn bài học' : 'Unlimited Lessons',
      desc: isVi
        ? 'Mở khóa toàn bộ bài giảng video, bộ từ vựng SRS và đề thi TOEIC độc quyền.'
        : 'Full access to all video lessons, SRS decks, and TOEIC exams.',
      icon: BookOpen,
      cardClass:
        'border-indigo-200/80 bg-gradient-to-br from-indigo-50/75 via-card to-card hover:border-indigo-300 dark:border-indigo-800/50 dark:from-indigo-950/35',
      iconBoxClass:
        'bg-gradient-to-br from-[#232DC4] to-[#4f46e5] text-white shadow-sm shadow-indigo-600/20',
    },
    {
      title: isVi ? 'AI Whisper chấm nói & viết' : 'Whisper AI Speech & Writing',
      desc: isVi
        ? 'Chấm điểm phát âm theo từng âm vị IPA và gợi ý sửa ngữ pháp bài viết chi tiết.'
        : 'Phoneme-level IPA pronunciation scoring and detailed essay feedback.',
      icon: Mic,
      cardClass:
        'border-violet-200/80 bg-gradient-to-br from-violet-50/75 via-card to-card hover:border-violet-300 dark:border-violet-800/50 dark:from-violet-950/35',
      iconBoxClass:
        'bg-gradient-to-br from-violet-500 to-purple-600 text-white shadow-sm shadow-violet-500/20',
    },
    {
      title: isVi ? 'Chứng chỉ hoàn thành' : 'Verified Certificates',
      desc: isVi
        ? 'Nhận chứng chỉ tốt nghiệp và báo cáo năng lực chuẩn hóa sau mỗi lộ trình khóa học.'
        : 'Earn completion certificates and standardized skill reports per course.',
      icon: Award,
      cardClass:
        'border-emerald-200/80 bg-gradient-to-br from-emerald-50/75 via-card to-card hover:border-emerald-300 dark:border-emerald-800/50 dark:from-emerald-950/35',
      iconBoxClass:
        'bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm shadow-emerald-600/20',
    },
  ]

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-[28px] bg-gradient-to-br from-[#1e1b4b] via-[#312e81] to-[#b45309] p-6 text-white shadow-xl sm:p-8">
        <div className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-amber-400/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 left-1/4 h-44 w-56 rounded-full bg-indigo-400/25 blur-3xl" />

        <div className="relative z-10 flex flex-col justify-between gap-6 xl:flex-row xl:items-center">
          <div className="max-w-xl space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-300/40 bg-amber-400/20 px-3 py-1 text-[11px] font-black uppercase tracking-wider text-amber-200 backdrop-blur-md">
                <Crown size={13} className="fill-amber-300 text-amber-300" />
                <span>
                  {isPremium
                    ? isVi
                      ? 'Thành viên VIP đang hoạt động'
                      : 'Active VIP Member'
                    : isVi
                      ? 'Gói đặc quyền cao cấp'
                      : 'Premium Access'}
                </span>
              </span>

              {isPremium && remainingSubText && (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-300/35 bg-emerald-400/20 px-2.5 py-1 text-[11px] font-bold text-emerald-100">
                  <CheckCircle2 size={12} />
                  <span>{remainingSubText}</span>
                </span>
              )}
            </div>

            <h2 className="text-2xl font-black tracking-tight sm:text-3xl">
              LingoSphere Premium VIP
            </h2>

            <p className="text-xs leading-relaxed text-white/85 sm:text-sm">
              {isPremium
                ? isVi
                  ? `Tài khoản của bạn đang được mở khóa toàn bộ quyền lợi VIP cao cấp nhất (${remainingSubText}).`
                  : `Your account currently enjoys full VIP benefits (${remainingSubText}).`
                : isVi
                  ? 'Mở khóa không giới hạn toàn bộ khóa học, đề thi TOEIC độc quyền và trợ lý AI Whisper chấm nói & viết tức thì.'
                  : 'Unlock all courses, exclusive TOEIC mock exams, and instant Whisper AI speaking and writing scoring.'}
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenUpgrade}
            className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-300 to-orange-400 px-6 text-xs font-black text-slate-950 shadow-lg shadow-amber-500/25 transition hover:scale-[1.02] hover:brightness-105 sm:text-sm cursor-pointer"
          >
            <Sparkles size={16} />
            <span>
              {isPremium
                ? isVi
                  ? 'Gia hạn gói VIP'
                  : 'Renew VIP'
                : isVi
                  ? 'Nâng cấp VIP ngay'
                  : 'Upgrade to VIP'}
            </span>
            <ArrowRight size={15} />
          </button>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {benefits.map((feat) => {
          const FeatIcon = feat.icon
          return (
            <div
              key={feat.title}
              className={`group flex flex-col justify-between gap-3.5 rounded-2xl border p-5 shadow-2xs transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${feat.cardClass}`}
            >
              <div
                className={`flex h-11 w-11 items-center justify-center rounded-2xl transition-transform duration-200 group-hover:scale-105 ${feat.iconBoxClass}`}
              >
                <FeatIcon size={20} />
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-extrabold text-text-primary">
                  {feat.title}
                </h4>
                <p className="text-xs leading-relaxed text-text-secondary">
                  {feat.desc}
                </p>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
