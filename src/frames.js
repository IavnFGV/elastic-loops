import { checkPoint, checkRadii } from './check.js'
import { segmentContact3D } from './contact.js'
import { pointGap3D } from './solid.js'

// Ids name bands and pegs in the report, so each must be present and unambiguous.
function checkIds(items) {
  if (!Array.isArray(items)) throw new TypeError('Expected bands and pegs arrays')
  const seen = new Set()
  for (const item of items) {
    const id = item?.id
    if (!(typeof id === 'string' && id !== '') && !Number.isFinite(id)) {
      throw new TypeError('An id must be a nonempty string or a finite number')
    }
    if (seen.has(id)) throw new RangeError(`Duplicate id in a frame: ${id}`)
    seen.add(id)
  }
}

// Everything is checked before any geometry, including bands and pegs that
// have nothing to be compared with.
function checkFrame(frame) {
  checkIds(frame?.bands)
  checkIds(frame?.pegs)
  for (const { points, radius } of frame.bands) {
    if (!Array.isArray(points) || points.length < 3) {
      throw new RangeError('A band loop needs at least three points')
    }
    for (const point of points) checkPoint(point, 3)
    checkRadii(radius)
  }
  // The gap at any point validates every field of the peg.
  for (const peg of frame.pegs) pointGap3D([0, 0, 0], peg, 0)
}

// Checks every edge of every closed band against every solid peg, frame by frame.
// Only the given frames are checked, not the motion between them.
// Records are ordered by frame, band, edge, peg; edge i runs from point i to the
// next one, and the last edge returns to point 0. 'first' is the first proven
// penetration; uncertain edges are listed separately and never stand in for it.
export function inspectFrames(frames, tolerance) {
  if (!Array.isArray(frames)) throw new TypeError('Expected an array of frames')
  if (!(Number.isFinite(tolerance) && tolerance > 0)) {
    throw new RangeError('Tolerance must be positive and finite')
  }
  for (const frame of frames) checkFrame(frame)

  const penetrations = []
  const uncertain = []
  frames.forEach(({ bands, pegs }, frame) => {
    for (const { id: band, radius, points } of bands) {
      for (let edge = 0; edge < points.length; edge++) {
        const next = points[(edge + 1) % points.length]
        for (const peg of pegs) {
          const status = segmentContact3D(points[edge], next, peg, radius, tolerance)
          if (status === 'clear') continue
          const list = status === 'penetration' ? penetrations : uncertain
          list.push({ frame, band, peg: peg.id, edge, status })
        }
      }
    }
  })
  return { first: penetrations[0] ?? null, penetrations, uncertain }
}
