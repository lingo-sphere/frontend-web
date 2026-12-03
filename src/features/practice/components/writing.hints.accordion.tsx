'use client'

import { ChevronDown, Lightbulb } from 'lucide-react'
import type { WritingExercise } from '@/features/practice/types/writing'

function getStructureHints(exerciseType: string, vi: boolean): string[] {
  switch (exerciseType) {
    case 'WRITE_EMAIL':
      return vi
        ? [
            'Mở đầu: Chào người nhận phù hợp (VD: Dear Marcus,) và xác nhận đã nắm thông tin từ email nguồn.',
            'Thân bài: Trả lời trực tiếp, đầy đủ từng yêu cầu trong đề theo từng đoạn ngắn rõ ý.',
            'Kết thư: Đề nghị hỗ trợ/trao đổi thêm nếu cần và ký tên chuyên nghiệp (VD: Best regards,).',
          ]
        : [
            'Opening: Greet the recipient appropriately (e.g., Dear Marcus,) and acknowledge the incoming email.',
            'Body: Address every required task clearly in short, focused paragraphs.',
            'Closing: Offer follow-up support if needed and end with a professional sign-off (e.g., Best regards,).',
          ]
    case 'DESCRIBE_PICTURE':
      return vi
        ? [
            'Câu 1: Giới thiệu chủ thể chính và hành động nổi bật nhất trong bức ảnh.',
            'Câu 2: Mô tả bối cảnh, ánh sáng hoặc vị trí xung quanh để làm rõ khung cảnh.',
            'Sử dụng đúng thì (thường là hiện tại đơn hoặc hiện tại tiếp diễn) và lồng ghép đủ từ khóa đề bài.',
          ]
        : [
            'Sentence 1: Identify the main subject and primary action in the picture.',
            'Sentence 2: Describe the setting, lighting, or surrounding details.',
            'Use consistent tenses (typically present simple or continuous) and include all required keywords.',
          ]
    case 'EXPRESS_OPINION':
    case 'ESSAY_WRITING':
      return vi
        ? [
            'Mở bài: Nêu bối cảnh ngắn gọn và khẳng định rõ quan điểm của bạn.',
            'Thân bài: Trình bày 2 luận điểm chính, mỗi luận điểm kèm giải thích hoặc ví dụ cụ thể.',
            'Kết bài: Tóm tắt lại quan điểm bằng cách diễn đạt mới, tránh lặp nguyên văn mở bài.',
          ]
        : [
            'Introduction: Briefly introduce the topic and state your position clearly.',
            'Body: Present 2 main reasons, each supported by an explanation or concrete example.',
            'Conclusion: Restate your thesis in fresh words without adding brand-new arguments.',
          ]
    case 'PARAGRAPH_WRITING':
      return vi
        ? [
            'Câu chủ đề: Nêu ý chính của cả đoạn văn ngay từ câu đầu tiên.',
            'Các câu triển khai: Bổ sung 2–3 ý giải thích, chi tiết hoặc ví dụ minh họa.',
            'Câu kết: Chốt lại ý chính hoặc nêu nhận xét tổng kết đoạn.',
          ]
        : [
            'Topic sentence: State the central idea of the paragraph clearly.',
            'Supporting sentences: Add 2–3 sentences with reasons, details, or examples.',
            'Concluding sentence: Wrap up the main idea cleanly.',
          ]
    case 'PARAPHRASING':
    case 'SENTENCE_REWRITING':
      return vi
        ? [
            'Đọc kỹ câu gốc để giữ nguyên ý nghĩa, thì và sắc thái câu.',
            'Thay đổi cấu trúc ngữ pháp hoặc dùng từ đồng nghĩa phù hợp ngữ cảnh.',
          ]
        : [
            'Preserve the original meaning, tense, and tone.',
            'Vary sentence structure or use context-appropriate synonyms.',
          ]
    default:
      return vi
        ? [
            'Đọc kỹ yêu cầu đề bài và đảm bảo trả lời đủ các ý chính.',
            'Kiểm tra lại chia động từ, mạo từ (a/an/the) và chính tả trước khi nộp.',
          ]
        : [
            'Read the prompt carefully and address all key requirements.',
            'Check subject-verb agreement, articles, and spelling before submitting.',
          ]
  }
}

export function WritingHintsAccordion({
  exercise,
  vi,
  className = '',
}: {
  exercise: WritingExercise
  vi: boolean
  className?: string
}) {
  const structureHints = getStructureHints(exercise.exercise_type, vi)
  const guidingQuestions = exercise.guiding_questions || []
  const aiHints = exercise.ai_hints || []

  return (
    <details
      className={`group rounded-xl border border-border bg-surface-subtle/50 text-sm ${className}`}
    >
      <summary className="flex cursor-pointer select-none items-center justify-between gap-2 rounded-xl px-4 py-3 font-semibold text-text-primary transition-colors hover:bg-surface-subtle">
        <span className="flex items-center gap-2 text-[13px]">
          <Lightbulb className="h-4 w-4 shrink-0 text-amber-500" />
          <span>
            {vi
              ? 'Gợi ý viết bài & Bố cục tham khảo'
              : 'Writing hints & suggested structure'}
          </span>
        </span>
        <ChevronDown className="h-4 w-4 shrink-0 text-text-tertiary transition-transform duration-200 group-open:rotate-180" />
      </summary>

      <div className="space-y-3 border-t border-border/60 px-4 py-3 text-[13px] leading-relaxed text-text-secondary">
        <div>
          <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-text-tertiary">
            {vi ? 'Bố cục gợi ý' : 'Suggested structure'}
          </p>
          <ul className="list-disc space-y-1 pl-4">
            {structureHints.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </div>

        {guidingQuestions.length > 0 && (
          <div>
            <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-text-tertiary">
              {vi ? 'Câu hỏi gợi ý' : 'Guiding questions'}
            </p>
            <ol className="list-decimal space-y-1.5 pl-4">
              {guidingQuestions.map((q, idx) => (
                <li key={idx}>
                  {vi && exercise.guiding_questions_vi?.[idx]
                    ? exercise.guiding_questions_vi[idx]
                    : q}
                </li>
              ))}
            </ol>
          </div>
        )}

        {aiHints.length > 0 && (
          <div>
            <p className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-text-tertiary">
              {vi ? 'Lưu ý thêm' : 'Additional hints'}
            </p>
            <ul className="list-disc space-y-1 pl-4">
              {aiHints.map((hint, idx) => (
                <li key={idx}>{hint}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </details>
  )
}
