export function computeRandomOppositeEvadeAngle(
  px: number,
  py: number,
  currentAngle: number,
  nearbyDragons: ReadonlyArray<{ x: number; y: number }>
): number {
  let closest: { x: number; y: number } | null = null;
  let closestDist = Infinity;

  for (const d of nearbyDragons) {
    const dist = Math.hypot(d.x - px, d.y - py);
    if (dist < closestDist) {
      closestDist = dist;
      closest = d;
    }
  }

  // Random jitter (-0.6 to +0.6 rad) away from the direct opposite vector
  const jitter = (Math.random() - 0.5) * 1.2;
  if (closest && closestDist > 1) {
    const awayAngle = Math.atan2(py - closest.y, px - closest.x);
    return awayAngle + jitter;
  }

  // Fallback if completely alone: randomly opposite current heading
  return currentAngle + Math.PI + jitter;
}
