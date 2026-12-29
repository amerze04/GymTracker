export function swipeDirection(start: { x: number; y: number }, end: { x: number; y: number }): -1 | 1 | null {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return null;
  return dx > 0 ? -1 : 1;
}
