import type { WritingExercise } from "@/features/practice/types/writing";

function normalizeBlock(text?: string | null): string {
  return (text || "").trim().replace(/\s+/g, " ").toLowerCase();
}

function stripVietnameseEmailBlock(text: string): string {
  // Nếu source_text lỡ nhúng sẵn phần "--- EMAIL ĐẾN ---" tiếng Việt thì cắt bỏ
  return text.replace(/\n*-{2,}\s*\n*---\s*EMAIL ĐẾN\s*---[\s\S]*$/i, "").replace(/\n*---\s*EMAIL ĐẾN\s*---[\s\S]*$/i, "").trim();
}

export function resolveWritingPromptBlocks(exercise: Pick<
  WritingExercise,
  "exercise_type" | "source_text" | "source_text_vi" | "prompt_en" | "prompt_vi" | "prompt"
>) {
  const isEmail = exercise.exercise_type === "WRITE_EMAIL";
  const rawSourceText = (exercise.source_text || "").trim();
  const sourceText = isEmail ? stripVietnameseEmailBlock(rawSourceText) : rawSourceText;
  const rawPromptEn = (exercise.prompt_en || exercise.prompt || "").trim();

  const normSource = normalizeBlock(sourceText);
  const normPrompt = normalizeBlock(rawPromptEn);

  // Nếu prompt_en mở đầu bằng nguyên văn source_text nhưng phía sau còn phần [DIRECTIONS / REQUIREMENTS],
  // chỉ giữ lại phần directions phía sau; nếu trùng hoàn toàn thì bỏ qua để không lặp.
  let promptEn = rawPromptEn;
  if (normSource && normPrompt) {
    if (normPrompt === normSource || normSource.includes(normPrompt)) {
      promptEn = "";
    } else if (normPrompt.startsWith(normSource)) {
      const stripped = rawPromptEn
        .slice(sourceText.length)
        .replace(/^\s*-{3,}\s*/g, "")
        .trim();
      promptEn = stripped;
    }
  }

  // Với bài viết Email: bỏ bản dịch tiếng Việt của email nguồn
  const rawSourceTextVi = (exercise.source_text_vi || "").trim();
  const sourceTextVi = isEmail ? "" : rawSourceTextVi;

  let promptVi = (exercise.prompt_vi || "").trim();
  if (isEmail && promptVi) {
    // Nếu prompt_vi có phần "--- EMAIL ĐẾN ---" hoặc trùng source_text_vi ở đầu, chỉ giữ phần hướng dẫn/đề bài phía sau
    const normPromptVi = normalizeBlock(promptVi);
    const normSourceVi = normalizeBlock(rawSourceTextVi);
    if (normSourceVi && normPromptVi === normSourceVi) {
      promptVi = "";
    } else if (normSourceVi && normPromptVi.startsWith(normSourceVi)) {
      promptVi = promptVi
        .slice(rawSourceTextVi.length)
        .replace(/^\s*-{3,}\s*/g, "")
        .trim();
    } else if (/---\s*EMAIL ĐẾN\s*---/i.test(promptVi)) {
      const match = promptVi.match(/\[(?:DIRECTIONS|HƯỚNG DẪN|YÊU CẦU)[^\]]*\][\s\S]*$/i);
      promptVi = match ? match[0].trim() : "";
    }
  }
  if (!promptEn || normalizeBlock(promptVi) === normalizeBlock(promptEn)) {
    promptVi = "";
  }

  return {
    isEmail,
    sourceText,
    sourceTextVi,
    promptEn,
    promptVi,
  };
}
