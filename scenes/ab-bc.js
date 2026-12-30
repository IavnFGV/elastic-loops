// Synthetic scene for checking the diagnostics. The coordinates are written by
// hand: this is NOT a physics simulation, and nothing moves between the frames.
//
// Three pegs in a row. Red loops around A and B low down, blue around B and C
// higher up. The middle of one red side is pulled away and put back.

const peg = (id, x) => ({ id, center: [x, 0], radius: 4, bottom: 0, top: 20 })

// Point 1 is the middle of the pulled side, at (10, y).
const red = (y) => ({
  id: 'red',
  radius: 1,
  points: [[-7, -7, 6], [10, y, 6], [27, -7, 6], [27, 7, 6], [10, 7, 6], [-7, 7, 6]],
})

const blue = () => ({
  id: 'blue',
  radius: 1,
  points: [[13, -7, 12], [47, -7, 12], [47, 7, 12], [13, 7, 12]],
})

const frame = (y) => ({ bands: [red(y), blue()], pegs: [peg('A', 0), peg('B', 20), peg('C', 40)] })

// Start, pulled aside, back. Every call builds new arrays and objects.
export function abBcFrames() {
  return [frame(-7), frame(-18), frame(-7)]
}

// The same, but in the middle frame the first red corner is misplaced, so the
// closing edge (number 5) goes through peg A.
export function abBcDefectFrames() {
  const frames = abBcFrames()
  frames[1].bands[0].points[0] = [3, -12, 6]
  return frames
}
