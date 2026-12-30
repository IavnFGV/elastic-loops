import { checkPoint } from './check.js'
import { pointGap3D } from './solid.js'

// Work is bounded by the number of pieces examined, one gap evaluation each.
// A flat contact of length L needs pieces no longer than 2 * tolerance:
// 100 mm resting on a cap at 0.01 mm takes 16383 pieces, a few milliseconds.
const MAX_PIECES = 20000
// Halving 40 times turns a 1 m segment into pieces under 1e-9 mm, far below any
// tolerance on a loom. This stops the descent around a single contact point.
const MAX_DEPTH = 40

// Does the straight centreline from a to b stay out of the solid peg?
// pointGap3D is 1-Lipschitz, so on a piece with middle m and half length h the
// gap is nowhere less than gap(m) - h.
//   'penetration'  a point with gap < -tolerance was found (proven)
//   'clear'        gap >= -tolerance is proven on every piece; touching is clear
//   'uncertain'    the depth or piece budget ran out and no violation was found
// Proofs hold up to floating point rounding, so tolerance must be well above it.
export function segmentContact3D(a, b, peg, bandRadius, tolerance) {
  checkPoint(a, 3)
  checkPoint(b, 3)
  if (!(Number.isFinite(tolerance) && tolerance > 0)) {
    throw new RangeError('Tolerance must be positive and finite')
  }
  const length = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2])
  const gapAt = t => pointGap3D(a.map((v, i) => v * (1 - t) + b[i] * t), peg, bandRadius)

  // The usual case: the peg is so far away that the whole segment is one proof.
  const middle = gapAt(0.5)
  if (middle - length / 2 >= -tolerance) return 'clear'
  if (Math.min(middle, gapAt(0), gapAt(1)) < -tolerance) return 'penetration'

  // Breadth first: the whole segment is searched coarsely before any part of it
  // is searched finely, so a hard stretch cannot hide a violation elsewhere.
  const pieces = [[0.25, 1], [0.75, 1]]
  let unresolved = false
  for (let next = 0; next < pieces.length; next++) {
    if (next >= MAX_PIECES - 1) return 'uncertain'
    const [t, depth] = pieces[next]
    const gap = gapAt(t)
    if (gap < -tolerance) return 'penetration'
    const share = 0.5 ** (depth + 1)
    if (gap - length * share >= -tolerance) continue
    if (depth === MAX_DEPTH) unresolved = true
    else pieces.push([t - share / 2, depth + 1], [t + share / 2, depth + 1])
  }
  return unresolved ? 'uncertain' : 'clear'
}
