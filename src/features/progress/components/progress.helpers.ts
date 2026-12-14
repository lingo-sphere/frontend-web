import { tUi } from '@/i18n/ui.text'
// Hàm tiện ích định dạng tên kỹ năng, xu hướng và chiều năng lực hỗ trợ đa ngôn ngữ.

export const SKILL_VN_MAP: Record<string, string> = {
  reading: "Đọc hiểu",
  listening: "Nghe hiểu",
  grammar: "Ngữ pháp",
  writing: "Kỹ năng Viết",
  speaking: "Kỹ năng Nói",
  vocabulary: "Từ vựng",
  pronunciation: "Ngữ âm (IPA)",
};

export const SKILL_EN_MAP: Record<string, string> = {
  reading: "Reading Comprehension",
  listening: "Listening Comprehension",
  grammar: "Grammar",
  writing: "Writing Skills",
  speaking: "Speaking Skills",
  vocabulary: "Vocabulary",
  pronunciation: "Pronunciation (IPA)",
};

export const TREND_VN_MAP: Record<string, string> = {
  improving: "Tiến bộ ↗",
  declining: "Cần chú ý ↘",
  stable: "Ổn định →",
  insufficient_data: "Chưa đủ dữ liệu",
  accelerating: "Bứt phá ⚡",
};

export const TREND_EN_MAP: Record<string, string> = {
  improving: "Improving ↗",
  declining: "Needs Attention ↘",
  stable: "Stable →",
  insufficient_data: "Insufficient Data",
  accelerating: "Accelerating ⚡",
};

export const EXERCISE_AND_DIMENSION_MAP: Record<string, string> = {
  // Reading
  main_idea: "Đọc hiểu ý chính",
  purpose: "Mục đích đoạn văn",
  detail: "Thông tin chi tiết",
  detail_information: "Thông tin chi tiết",
  specific_information: "Thông tin cụ thể",
  specific_detail: "Chi tiết cụ thể",
  summary: "Tóm tắt bài đọc",
  title_selection: "Chọn tiêu đề bài đọc",
  inference: "Suy luận ngữ cảnh",
  implied_information: "Thông tin hàm ẩn",
  reference: "Đại từ quy chiếu",
  vocabulary: "Từ vựng trong ngữ cảnh",
  vocabulary_in_context: "Từ vựng trong ngữ cảnh",
  paraphrase: "Diễn đạt lại (Paraphrase)",
  author_attitude: "Thái độ của tác giả",
  cause_and_effect: "Nguyên nhân & Kết quả",
  sentence_insertion: "Chèn câu vào đoạn văn",
  sentence_completion: "Hoàn thành câu",
  sentence_ordering: "Sắp xếp câu",
  paragraph_ordering: "Sắp xếp đoạn văn",
  text_completion: "Điền từ hoàn thành đoạn (Part 6)",
  single_passage: "Đoạn văn đơn (Part 7)",
  double_passage: "Đoạn văn kép (Part 7)",
  triple_passage: "Đoạn văn ba (Part 7)",
  incomplete_sentences: "Điền câu chưa hoàn chỉnh (Part 5)",
  reading_comprehension: "Đọc hiểu văn bản",
  part5: "Điền câu (Part 5)",
  part_5: "Điền câu (Part 5)",
  part6: "Điền từ đoạn văn (Part 6)",
  part_6: "Điền từ đoạn văn (Part 6)",
  part7: "Đọc hiểu văn bản (Part 7)",
  part_7: "Đọc hiểu văn bản (Part 7)",
  real_world_task: "Nhiệm vụ tình huống thực tế",
  info_matching: "Ghép nối thông tin logic",
  paragraph_matching: "Ghép nối thông tin logic",
  matching_information: "Nối thông tin",
  matching_headings: "Nối tiêu đề",
  matching_people: "Nối nhân vật",
  true_false_not_given: "Đúng / Sai / Không đề cập",
  verb_tense: "Thì của động từ (Verb Tense)",
  parts_of_speech: "Từ loại (Parts of Speech)",
  task_constraints: "Yêu cầu nhiệm vụ",

  // Listening
  part1: "Mô tả tranh (Part 1)",
  part_1: "Mô tả tranh (Part 1)",
  picture_description: "Mô tả tranh (Part 1)",
  part2: "Hỏi & Đáp (Part 2)",
  part_2: "Hỏi & Đáp (Part 2)",
  question_response: "Hỏi & Đáp (Part 2)",
  part3: "Hội thoại ngắn (Part 3)",
  part_3: "Hội thoại ngắn (Part 3)",
  short_conversation: "Hội thoại ngắn (Part 3)",
  conversation: "Hội thoại ngắn (Part 3)",
  conversations: "Hội thoại ngắn (Part 3)",
  part4: "Bài nói ngắn (Part 4)",
  part_4: "Bài nói ngắn (Part 4)",
  short_talk: "Bài nói ngắn (Part 4)",
  talks: "Bài nói ngắn (Part 4)",
  listening_part_1: "Mô tả tranh (Part 1)",
  listening_part_2: "Hỏi & Đáp (Part 2)",
  listening_part_3: "Hội thoại ngắn (Part 3)",
  listening_part_4: "Bài nói ngắn (Part 4)",
  dictation: "Chép chính tả",
  dictation_blank: "Điền từ bài nghe",
  dictation_blanks: "Điền từ bài nghe",
  dictation_sentence: "Chép chính tả cả câu",
  listening_dictation: "Chép chính tả",
  listening_comprehension: "Nghe hiểu hội thoại",
  "ô_chép_chính_tả": "Chép chính tả",

  // Speaking
  read_aloud: "Đọc to đoạn văn",
  repeat_after_audio: "Nghe & Lặp lại",
  shadow_speaking: "Nói đuổi (Shadowing)",
  describe_picture: "Mô tả tranh",
  answer_question: "Trả lời câu hỏi",
  personal_response: "Phản hồi cá nhân",
  role_play: "Đóng vai tình huống",
  situation_response: "Xử lý tình huống",
  story_retelling: "Kể lại câu chuyện",
  opinion_response: "Trình bày quan điểm",
  discussion: "Thảo luận chủ đề",

  // Writing
  word_reordering: "Sắp xếp từ thành câu",
  sentence_rewriting: "Viết lại câu",
  sentence_transformation: "Biến đổi cấu trúc câu",
  paragraph_completion: "Hoàn thành đoạn văn",
  paragraph_writing: "Viết đoạn văn",
  write_message: "Viết tin nhắn ngắn",
  write_email: "Viết email công việc",
  write_review: "Viết nhận xét / đánh giá",
  summarize_text: "Tóm tắt văn bản",
  express_opinion: "Viết bài luận quan điểm",
  guided_writing: "Viết có hướng dẫn",

  // AI Rubric Criteria (Writing & Speaking Radar)
  pronunciation: "Phát âm",
  fluency: "Độ lưu loát",
  grammatical_accuracy: "Ngữ pháp",
  lexical_resource: "Từ vựng",
  task_achievement: "Hoàn thành NV",
  naturalness: "Độ tự nhiên",
  coherence: "Mạch lạc",
  register: "Văn phong",

  // Chung & Trắc nghiệm
  general: "Luyện tập tổng hợp",
  multiple_choice: "Trắc nghiệm chọn đáp án",
  true_false: "Đúng / Sai",
  fill_blank: "Điền vào chỗ trống",
  fill_in_blank: "Điền vào chỗ trống",
  fill_in_blanks: "Điền vào chỗ trống",
  matching: "Nối cặp tương ứng",
  ordering: "Sắp xếp thứ tự",
  short_answer: "Trả lời ngắn",
  sentence_building: "Xây dựng câu hoàn chỉnh",

  // Grammar topics
  tenses: "Các thì trong tiếng Anh",
  verb_tenses: "Các thì của động từ",
  present_simple: "Hiện tại đơn",
  past_simple: "Quá khứ đơn",
  present_perfect: "Hiện tại hoàn thành",
  articles: "Mạo từ (a, an, the)",
  prepositions: "Giới từ (in, on, at,...)",
  relative_clauses: "Mệnh đề quan hệ",
  conditionals: "Câu điều kiện",
  passive_voice: "Câu bị động",
  subject_verb_agreement: "Hòa hợp chủ vị",
  modal_verbs: "Động từ khiếm khuyết",
  gerund_and_infinitive: "Danh động từ & Động từ nguyên mẫu",
  conjunctions: "Liên từ liên kết",
  comparisons: "Cấu trúc so sánh",
  pronouns: "Đại từ",
  adjectives_and_adverbs: "Tính từ & Trạng từ",
  word_order: "Trật tự từ trong câu",
};

export const EXERCISE_AND_DIMENSION_EN_MAP: Record<string, string> = {
  // Reading
  main_idea: "Main Idea",
  purpose: "Passage Purpose",
  detail: "Detail Information",
  detail_information: "Detail Information",
  specific_information: "Specific Information",
  specific_detail: "Specific Detail",
  summary: "Passage Summary",
  title_selection: "Title Selection",
  inference: "Contextual Inference",
  implied_information: "Implied Information",
  reference: "Pronoun Reference",
  vocabulary: "Vocabulary in Context",
  vocabulary_in_context: "Vocabulary in Context",
  paraphrase: "Paraphrase",
  author_attitude: "Author's Attitude",
  cause_and_effect: "Cause & Effect",
  sentence_insertion: "Sentence Insertion",
  sentence_completion: "Sentence Completion",
  sentence_ordering: "Sentence Ordering",
  paragraph_ordering: "Paragraph Ordering",
  text_completion: "Text Completion (Part 6)",
  single_passage: "Single Passage (Part 7)",
  double_passage: "Double Passage (Part 7)",
  triple_passage: "Triple Passage (Part 7)",
  incomplete_sentences: "Incomplete Sentences (Part 5)",
  reading_comprehension: "Reading Comprehension",
  part5: "Part 5 — Incomplete Sentences",
  part_5: "Part 5 — Incomplete Sentences",
  part6: "Part 6 — Text Completion",
  part_6: "Part 6 — Text Completion",
  part7: "Part 7 — Reading Comprehension",
  part_7: "Part 7 — Reading Comprehension",
  real_world_task: "Real-World Task",
  info_matching: "Information Matching",
  paragraph_matching: "Information Matching",
  matching_information: "Matching Information",
  matching_headings: "Matching Headings",
  matching_people: "Matching People",
  true_false_not_given: "True / False / Not Given",
  verb_tense: "Verb Tense",
  parts_of_speech: "Parts of Speech",
  task_constraints: "Task Constraints",

  // Listening
  part1: "Part 1 — Picture Description",
  part_1: "Part 1 — Picture Description",
  picture_description: "Part 1 — Picture Description",
  part2: "Part 2 — Question & Response",
  part_2: "Part 2 — Question & Response",
  question_response: "Part 2 — Question & Response",
  part3: "Part 3 — Short Conversations",
  part_3: "Part 3 — Short Conversations",
  short_conversation: "Part 3 — Short Conversations",
  conversation: "Part 3 — Short Conversations",
  conversations: "Part 3 — Short Conversations",
  part4: "Part 4 — Short Talks",
  part_4: "Part 4 — Short Talks",
  short_talk: "Part 4 — Short Talks",
  talks: "Part 4 — Short Talks",
  listening_part_1: "Part 1 — Picture Description",
  listening_part_2: "Part 2 — Question & Response",
  listening_part_3: "Part 3 — Short Conversations",
  listening_part_4: "Part 4 — Short Talks",
  dictation: "Dictation",
  dictation_blank: "Fill-in-the-Blank Dictation",
  dictation_blanks: "Fill-in-the-Blank Dictation",
  dictation_sentence: "Sentence Dictation",
  listening_dictation: "Dictation",
  listening_comprehension: "Listening Comprehension",
  "ô_chép_chính_tả": "Dictation",

  // AI Rubric Criteria (Writing & Speaking Radar)
  pronunciation: "Pronunciation",
  fluency: "Fluency",
  grammatical_accuracy: "Grammar",
  lexical_resource: "Vocabulary",
  task_achievement: "Task Achievement",
  naturalness: "Naturalness",
  coherence: "Coherence",
  register: "Register",

  // General
  general: "General Practice",
};

const INTERNAL_KEY_REGEX =
  /^(?:[0-9a-fA-F]{24}|[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}|\d+|(?:gk|ctx|item)_.*|(?:listening_)?part[\s_-]?\d+|dictation(?:[_\s-].*)?|general|unknown|unclassified|[a-z0-9]+(?:_[a-z0-9]+)+)$/i;

export function formatSkillName(skill?: string, isVi: boolean = true): string {
  if (!skill) return isVi ? "Kỹ năng" : "Skill";
  const clean = skill.trim().toLowerCase();
  if (!isVi) {
    return SKILL_EN_MAP[clean] || skill;
  }
  return SKILL_VN_MAP[clean] || skill;
}

export function formatTrendName(trend?: string, isVi: boolean = true): string {
  if (!trend) return isVi ? "Chưa đủ dữ liệu" : "Insufficient Data";
  const clean = trend.trim().toLowerCase();
  if (!isVi) {
    return TREND_EN_MAP[clean] || "Insufficient Data";
  }
  return TREND_VN_MAP[clean] || tUi('Chưa đủ dữ liệu');
}

export function isInternalDimensionCode(raw?: string | null): boolean {
  if (!raw) return true;
  const clean = raw.trim();
  if (!clean) return true;
  if (INTERNAL_KEY_REGEX.test(clean)) return true;
  const normalized = clean.toLowerCase().replace(/[\s-]+/g, "_");
  return (
    Object.hasOwn(EXERCISE_AND_DIMENSION_MAP, normalized) ||
    Object.hasOwn(EXERCISE_AND_DIMENSION_EN_MAP, normalized)
  );
}

export function formatDimensionName(key?: string, isVi: boolean = true): string {
  if (!key) return isVi ? "Luyện tập trọng tâm" : "Target Practice";
  const clean = key.trim();
  if (
    !clean ||
    /^[0-9a-fA-F]{24}$/.test(clean) ||
    /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(clean) ||
    /^\d+$/.test(clean) ||
    clean.startsWith("gk_") ||
    clean.startsWith("ctx_") ||
    clean.startsWith("item_")
  ) {
    return isVi ? "Luyện tập trọng tâm" : "Target Practice";
  }
  const cleanKey = clean.toLowerCase().replace(/[\s-]+/g, "_");

  if (!isVi) {
    if (EXERCISE_AND_DIMENSION_EN_MAP[cleanKey]) {
      return EXERCISE_AND_DIMENSION_EN_MAP[cleanKey];
    }
    const partMatch = /^(?:listening_)?part_?(\d+)$/.exec(cleanKey);
    if (partMatch) {
      return `Part ${partMatch[1]}`;
    }
    if (clean.includes("_") || /^[A-Z0-9]+$/.test(clean)) {
      return cleanKey
        .split("_")
        .filter(Boolean)
        .map((w) => {
          const inlinePart = /^part(\d+)$/.exec(w);
          if (inlinePart) return `Part ${inlinePart[1]}`;
          return w.charAt(0).toUpperCase() + w.slice(1);
        })
        .join(" ");
    }
    return clean.replace(/\bPart(\d+)\b/g, "Part $1");
  }

  if (EXERCISE_AND_DIMENSION_MAP[cleanKey]) {
    return EXERCISE_AND_DIMENSION_MAP[cleanKey];
  }
  const partMatch = /^(?:listening_)?part_?(\d+)$/.exec(cleanKey);
  if (partMatch) {
    return `Part ${partMatch[1]}`;
  }
  return clean.replace(/_/g, " ").replace(/\bPart(\d+)\b/g, "Part $1");
}

export function resolveDimensionLabel(
  rawName?: string | null,
  fallbackKey?: string | null,
  isVi: boolean = true
): string {
  const trimmedName = rawName?.trim();
  if (trimmedName && !isInternalDimensionCode(trimmedName)) {
    return trimmedName.replace(/\bPart(\d+)\b/g, "Part $1");
  }
  // A relation key is only a display label when it names a known exercise type.
  // Arbitrary IDs must stay available for navigation without becoming a title.
  for (const candidate of [trimmedName, fallbackKey?.trim()]) {
    if (!candidate) continue;
    const normalized = candidate.toLowerCase().replace(/[\s-]+/g, "_");
    if (
      Object.hasOwn(EXERCISE_AND_DIMENSION_MAP, normalized) ||
      Object.hasOwn(EXERCISE_AND_DIMENSION_EN_MAP, normalized) ||
      /^(?:listening_)?part_?\d+$/.test(normalized)
    ) {
      return formatDimensionName(candidate, isVi);
    }
  }
  return formatDimensionName(undefined, isVi);
}

export function getListeningPracticeHref(dimensionId?: string | null): string {
  if (!dimensionId) return "/listening";
  const normalized = dimensionId.trim().toUpperCase().replace(/[\s-]+/g, "_");
  if (normalized.includes("DICTATION")) {
    return "/listening?tab=DICTATION";
  }
  const partMatch = /^(?:LISTENING_)?PART_?([1-4])$/.exec(normalized);
  if (partMatch) {
    return `/listening?tab=PART_${partMatch[1]}`;
  }
  const aliasMap: Record<string, string> = {
    PICTURE_DESCRIPTION: "PART_1",
    QUESTION_RESPONSE: "PART_2",
    SHORT_CONVERSATION: "PART_3",
    CONVERSATION: "PART_3",
    CONVERSATIONS: "PART_3",
    SHORT_TALK: "PART_4",
    TALKS: "PART_4",
  };
  if (aliasMap[normalized]) {
    return `/listening?tab=${aliasMap[normalized]}`;
  }
  return "/listening";
}

export function formatPeriodLabel(period?: string, isVi: boolean = true): string {
  switch (period) {
    case "today":
      return isVi ? "Hôm nay" : "Today";
    case "7d":
      return isVi ? "7 ngày qua" : "Last 7 days";
    case "30d":
      return isVi ? "30 ngày qua" : "Last 30 days";
    case "90d":
      return isVi ? "90 ngày qua" : "Last 90 days";
    case "all":
      return isVi ? "Tất cả thời gian" : "All time";
    default:
      return isVi ? "Khoảng thời gian đã chọn" : "Selected period";
  }
}

export function formatPeriodPhrase(period?: string, isVi: boolean = true): string {
  switch (period) {
    case "today":
      return isVi ? "trong hôm nay" : "today";
    case "7d":
      return isVi ? "trong 7 ngày qua" : "in the last 7 days";
    case "30d":
      return isVi ? "trong 30 ngày qua" : "in the last 30 days";
    case "90d":
      return isVi ? "trong 90 ngày qua" : "in the last 90 days";
    case "all":
      return isVi ? "trong toàn bộ lịch sử luyện tập" : "across your practice history";
    default:
      return isVi ? "trong khoảng thời gian đã chọn" : "in the selected period";
  }
}

export function formatConfidenceLevel(
  confidence?: string | null,
  isVi: boolean = true
): string {
  const norm = String(confidence || "").trim().toUpperCase();
  if (norm === "HIGH") return isVi ? "Cao" : "High";
  if (norm === "MEDIUM") return isVi ? "Trung bình" : "Medium";
  if (norm === "LOW") return isVi ? "Thấp" : "Low";
  return confidence || "--";
}

export function formatVietnamDateTime(
  dateInput?: string | Date | null,
  isVi: boolean = true
): string {
  if (!dateInput) return isVi ? "Vừa xong" : "Just now";
  const parsed = dateInput instanceof Date ? dateInput : new Date(dateInput);
  if (Number.isNaN(parsed.getTime())) return isVi ? "Vừa xong" : "Just now";
  return parsed.toLocaleString(isVi ? "vi-VN" : "en-US", {
    timeZone: "Asia/Ho_Chi_Minh",
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
  });
}

