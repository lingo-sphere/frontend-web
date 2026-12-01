export interface SwipePoint {
  x: number;
  y: number;
  time: number;
}

export function getPracticeSwipe(start: SwipePoint, end: SwipePoint) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  // Require an intentional horizontal gesture, leaving vertical scrolling alone.
  if (
    end.time - start.time > 900 ||
    Math.abs(dx) < 64 ||
    Math.abs(dx) < Math.abs(dy) * 1.5
  )
    return null;
  return dx < 0 ? "next" : "previous";
}
