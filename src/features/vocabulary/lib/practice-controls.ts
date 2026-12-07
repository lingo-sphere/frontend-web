export interface PracticeControlState {
  mode: string;
  flipped: boolean;
  feedback: boolean;
  busy: boolean;
  paused: boolean;
  optionIds: string[];
}

interface PracticeKey {
  key: string;
  repeat?: boolean;
  composing?: boolean;
  modified?: boolean;
  editing?: boolean;
  interactive?: boolean;
}

export type PracticeAction =
  | { type: "next" }
  | { type: "flip" }
  | { type: "answer"; answer: string };

export function getPracticeAction(
  event: PracticeKey,
  state: PracticeControlState,
): PracticeAction | null {
  if (
    event.repeat ||
    event.composing ||
    event.modified ||
    state.busy ||
    state.paused
  )
    return null;
  const confirm =
    event.key === "Enter" || event.key === " " || event.key === "Spacebar";
  // Buttons retain their native Enter/Space behavior (audio, save, exit, next).
  if (confirm && event.interactive) return null;
  if (state.feedback) return confirm ? { type: "next" } : null;
  // Never consume spaces, numbers or form submissions while typing an answer.
  if (event.editing) return null;
  if (state.mode === "FLASHCARD") {
    if (confirm) return { type: "flip" };
    if (/^[1-5]$/.test(event.key)) {
      return {
        type: "answer",
        answer: ["again", "hard", "good", "easy", "master"][
          Number(event.key) - 1
        ],
      };
    }
  }
  if (
    ["MULTIPLE_CHOICE", "REVERSE"].includes(state.mode) &&
    /^[1-9]$/.test(event.key)
  ) {
    const answer = state.optionIds[Number(event.key) - 1];
    if (answer) return { type: "answer", answer };
  }
  return null;
}

export function getAutoAdvanceDelay(
  mode: string,
  result: string,
  enabled: boolean,
) {
  if (!enabled) return null;
  if (mode === "FLASHCARD") return 300;
  return result === "CORRECT" ? 650 : null;
}
