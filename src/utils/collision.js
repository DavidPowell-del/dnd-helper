/**
 * Check if two line segments intersect.
 * Segment 1: (ax1, ay1) to (ax2, ay2)
 * Segment 2: (bx1, by1) to (bx2, by2)
 */
function segmentsIntersect(ax1, ay1, ax2, ay2, bx1, by1, bx2, by2) {
  const dx1 = ax2 - ax1;
  const dy1 = ay2 - ay1;
  const dx2 = bx2 - bx1;
  const dy2 = by2 - by1;

  const denom = dx1 * dy2 - dy1 * dx2;

  // Parallel lines
  if (Math.abs(denom) < 1e-10) return false;

  const t = ((bx1 - ax1) * dy2 - (by1 - ay1) * dx2) / denom;
  const u = ((bx1 - ax1) * dy1 - (by1 - ay1) * dx1) / denom;

  return t >= 0 && t <= 1 && u >= 0 && u <= 1;
}

/**
 * Check if moving from one grid cell to another crosses any wall.
 * Converts grid positions to pixel center positions, then checks
 * the movement line against all wall segments.
 */
export function movementCrossesWall(fromGrid, toGrid, walls, cellSize, offsetX = 0, offsetY = 0) {
  if (!walls || walls.length === 0) return false;

  // Convert grid positions to pixel centers
  const px1 = fromGrid.x * cellSize + offsetX + cellSize / 2;
  const py1 = fromGrid.y * cellSize + offsetY + cellSize / 2;
  const px2 = toGrid.x * cellSize + offsetX + cellSize / 2;
  const py2 = toGrid.y * cellSize + offsetY + cellSize / 2;

  for (const wall of walls) {
    if (segmentsIntersect(px1, py1, px2, py2, wall.x1, wall.y1, wall.x2, wall.y2)) {
      return true;
    }
  }

  return false;
}

/**
 * Find the closest wall to a point (in world pixel coords).
 * Returns the wall and distance if within threshold, else null.
 */
export function findClosestWall(px, py, walls, threshold = 10) {
  let closest = null;
  let minDist = threshold;

  for (const wall of walls) {
    const dist = pointToSegmentDistance(px, py, wall.x1, wall.y1, wall.x2, wall.y2);
    if (dist < minDist) {
      minDist = dist;
      closest = wall;
    }
  }

  return closest;
}

function pointToSegmentDistance(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;

  if (lenSq === 0) {
    // Degenerate segment (point)
    return Math.hypot(px - x1, py - y1);
  }

  let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));

  const projX = x1 + t * dx;
  const projY = y1 + t * dy;

  return Math.hypot(px - projX, py - projY);
}
