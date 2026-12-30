import { checkPoint, checkRadii } from './check.js'

// Signed distance to a solid vertical cylinder with flat caps and a sharp rim,
// minus the band radius. The point lies on the band centreline.
export function pointGap3D(point, peg, bandRadius) {
  checkPoint(point, 3)
  checkPoint(peg.center)
  const { radius, bottom, top } = peg
  if (![radius, bottom, top, bandRadius].every(Number.isFinite)) {
    throw new TypeError('Expected finite numbers')
  }
  checkRadii(radius, bandRadius)
  if (top <= bottom) throw new RangeError('Peg top must be above its bottom')

  const side = Math.hypot(point[0] - peg.center[0], point[1] - peg.center[1]) - radius
  const cap = Math.max(bottom - point[2], point[2] - top)
  const distance = side <= 0 && cap <= 0
    ? Math.max(side, cap)
    : Math.hypot(Math.max(side, 0), Math.max(cap, 0))
  return distance - bandRadius
}
