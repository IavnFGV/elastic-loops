// Signed gap to the side of a circular peg in a single horizontal slice.
// All distances use the same units. The segment represents the band centreline.
export function sideGap(a, b, peg, bandRadius) {
  checkPoint(a)
  checkPoint(b)
  checkPoint(peg.center)
  if (![peg.radius, bandRadius].every(r => Number.isFinite(r) && r >= 0)) {
    throw new RangeError('Radii must be finite and nonnegative')
  }

  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  const x = peg.center[0] - a[0]
  const y = peg.center[1] - a[1]
  const lengthSquared = dx * dx + dy * dy
  const projection = lengthSquared === 0 ? 0 : (x * dx + y * dy) / lengthSquared
  const t = Math.max(0, Math.min(1, projection))
  return Math.hypot(x - t * dx, y - t * dy) - (peg.radius + bandRadius)
}

function checkPoint(point) {
  if (!Array.isArray(point) || point.length !== 2
      || !Number.isFinite(point[0]) || !Number.isFinite(point[1])) {
    throw new TypeError('Expected two finite coordinates')
  }
}

// Equal rest lengths, tension only. Each edge acts on both its endpoints.
export function loopForces(points, restLength, stiffness) {
  if (!Array.isArray(points) || points.length < 3) {
    throw new RangeError('A loop needs at least three points')
  }
  if (![restLength, stiffness].every(v => Number.isFinite(v) && v > 0)) {
    throw new RangeError('Rest length and stiffness must be positive')
  }
  for (const point of points) checkPoint(point)
  const forces = points.map(() => [0, 0])
  const restEdge = restLength / points.length
  for (let i = 0; i < points.length; i++) {
    const j = (i + 1) % points.length
    const dx = points[j][0] - points[i][0]
    const dy = points[j][1] - points[i][1]
    const length = Math.hypot(dx, dy)
    if (length <= restEdge) continue
    const scale = stiffness * (length - restEdge) / length
    forces[i][0] += dx * scale
    forces[i][1] += dy * scale
    forces[j][0] -= dx * scale
    forces[j][1] -= dy * scale
  }
  return forces
}
