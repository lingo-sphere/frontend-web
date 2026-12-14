import { Clock, Loader2 } from 'lucide-react'
import {
  courseTeacherGradingMessage,
  isCourseAiGrading,
  isCourseTeacherGrading,
} from '../lib/grading-status'
import type { SpeakingSubmissionResponse } from '../services/course.service'
import { tUi } from '@/i18n/ui.text'

export function CourseGradingPendingStatus({ submissions }: { submissions: SpeakingSubmissionResponse[] }) {
  const teacherSubmissions = submissions.filter(isCourseTeacherGrading)
  const aiGrading = submissions.some(isCourseAiGrading)
  const teacherOnly = teacherSubmissions.length > 0 && !aiGrading

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-bold text-text-primary">
          {teacherOnly ? tUi('Đã nộp bài — đang chờ giáo viên chấm') : tUi('Đã nộp bài — đang chờ kết quả chấm')}
        </p>
        <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-bold ${
          teacherOnly
            ? 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300'
            : 'border-indigo-500/30 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300'
        }`}>
          {aiGrading ? <Loader2 size={12} className="animate-spin" /> : <Clock size={12} />}
          {teacherOnly ? tUi('Cần giáo viên chấm') : aiGrading ? tUi('AI đang chấm bài') : tUi('Chờ cập nhật kết quả')}
        </span>
      </div>
      <p className="text-xs leading-relaxed text-text-secondary">
        {teacherOnly
          ? tUi('Các phần chưa có điểm đã chuyển sang giáo viên. AI không tiếp tục chấm tự động các phần này. Điểm tổng sẽ được cập nhật sau khi giáo viên chấm xong; bạn có thể rời trang để học tiếp.')
          : tUi('AI chấm Speaking và Writing trước để tổng hợp kết quả và cập nhật tiến độ khóa học. Hệ thống sẽ tự thử lại nếu dịch vụ gián đoạn. Bạn có thể rời trang để học tiếp; giáo viên có thể xem lại và điều chỉnh điểm sau.')}
      </p>
      {teacherSubmissions.map((submission) => (
        <p key={submission._id} className="text-xs leading-relaxed text-amber-700 dark:text-amber-300">
          <strong>{submission.skill === 'SPEAKING' ? 'Speaking' : 'Writing'}: </strong>
          {courseTeacherGradingMessage(submission)}
        </p>
      ))}
    </div>
  )
}
