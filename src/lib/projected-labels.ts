export type LabelRect = { left: number; top: number; width: number; height: number };
const collides = (a: LabelRect, b: LabelRect) => a.left < b.left + b.width + 8 && a.left + a.width + 8 > b.left && a.top < b.top + b.height + 8 && a.top + a.height + 8 > b.top;

/** Closest free rectangle, with both horizontal and vertical alternatives on narrow screens. */
export function placeProjectedLabel(anchor: { x: number; y: number }, width: number, height: number, viewport: { width: number; height: number }, occupied: LabelRect[]): LabelRect {
  const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
  const target = { left: clamp(anchor.x - width / 2, 8, viewport.width - width - 8), top: clamp(anchor.y - height, 76, viewport.height - height - 8), width, height };
  const candidates = [target];
  for (let y = 76; y <= viewport.height - height - 8; y += height + 10) {
    for (let x = 8; x <= viewport.width - width - 8; x += width + 10) candidates.push({ left: x, top: y, width, height });
    candidates.push({ left: viewport.width - width - 8, top: y, width, height });
  }
  candidates.sort((a, b) => (a.left-target.left)**2 + (a.top-target.top)**2 - (b.left-target.left)**2 - (b.top-target.top)**2);
  return candidates.find(candidate => occupied.every(rect => !collides(candidate, rect))) ?? target;
}
