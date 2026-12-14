import { tUi } from '@/i18n/ui.text'
/**
 * @file toeic.constants.ts
 * @description Hằng số phân bổ thời gian và mẹo làm bài các phần thi TOEIC (Part 1 - 7)
 */

export const PART_TIMINGS: Record<number, { questions: number; timeMinutes: number; description: string }> = {
  1: { questions: 6, timeMinutes: 3, get description() { return tUi('Phần nghe mô tả tranh (Part 1)') } },
  2: { questions: 25, timeMinutes: 9, get description() { return tUi('Phần nghe câu hỏi - đáp (Part 2)') } },
  3: { questions: 39, timeMinutes: 17, get description() { return tUi('Phần nghe đoạn hội thoại (Part 3)') } },
  4: { questions: 30, timeMinutes: 14, get description() { return tUi('Phần nghe bài nói ngắn (Part 4)') } },
  5: { questions: 30, timeMinutes: 12, get description() { return tUi('Hoàn thành câu ngữ pháp & từ vựng (Part 5)') } },
  6: { questions: 16, timeMinutes: 8, get description() { return tUi('Hoàn thành đoạn văn (Part 6)') } },
  7: { questions: 54, timeMinutes: 55, get description() { return tUi('Đọc hiểu đoạn đơn & đoạn kép (Part 7)') } },
}

export const PART_TIPS: Record<number, string> = {
  get 1() { return tUi('Quan sát kỹ hành động của người, đồ vật và bối cảnh xung quanh trước khi nghe.') },
  get 2() { return tUi('Tập trung bắt từ để hỏi (Who, Where, When, Why, How) và tránh bẫy từ đồng âm.') },
  get 3() { return tUi('Đọc lướt 3 câu hỏi trước khi audio phát để định vị sẵn thông tin cần nghe.') },
  get 4() { return tUi('Xác định nhanh bối cảnh (sân bay, thông báo công ty, bản tin thời tiết).') },
  get 5() { return tUi('Xác định từ loại trước và sau chỗ trống trước khi xét đến nghĩa của từ.') },
  get 6() { return tUi('Đọc lướt cả đoạn văn để nắm mạch nội dung trước khi chọn câu điền phù hợp.') },
  get 7() { return tUi('Đọc câu hỏi trước -> Tìm từ khóa (keywords) -> Quét đoạn văn để tìm đáp án.') },
}
