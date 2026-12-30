import { checkPoint } from './check.js'
import { sideGap } from './index.js'

// Signed number of full turns of a closed flat polyline around a peg centre:
// counterclockwise is positive, 0 means the peg is not enclosed.
// Points are [x,y] without a repeat of the first one. The count is a sum of
// integer ray crossings, so it has no rounding of its own. When the centre lies
// within margin of an edge the answer is not defined and null is returned.
export function turnsAround(points, center, margin = 1e-9) {
  if (!Array.isArray(points) || points.length < 3) {
    throw new RangeError('A loop needs at least three points')
  }
  for (const point of points) checkPoint(point)
  checkPoint(center)
  if (!(Number.isFinite(margin) && margin >= 0)) {
    throw new RangeError('Margin must be finite and nonnegative')
  }
  const [x, y] = center
  let turns = 0
  for (let i = 0; i < points.length; i++) {
    const a = points[i]
    const b = points[(i + 1) % points.length]
    if (sideGap(a, b, { center, radius: 0 }, margin) <= 0) return null
    // Does the edge cross the ray going from the centre towards +x?
    const up = a[1] <= y && b[1] > y
    const down = a[1] > y && b[1] <= y
    if (!up && !down) continue
    const side = (b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])
    if (up && side > 0) turns++
    if (down && side < 0) turns--
  }
  return turns
}
