import { checkPoint } from './check.js'
import { loopForces } from './index.js'

// One step of a free elastic loop in the plane. No pegs, no contacts.
// Units: millimetres, seconds, grams. Stiffness is then in g/s² (1 g/s² = 1e-3
// N/m) and damping in 1/s: a free point keeps exp(-damping * dt) of its speed.
//
// Order (semi-implicit Euler): forces at the old points, then the kick of the
// velocities, then damping, then the points move with the NEW velocities.
// The scheme is first order and explicit: it is stable only for small steps,
// roughly dt < sqrt(mass / stiffness), where mass is that of one point.
// Inputs are left untouched; new arrays are returned.
export function stepLoop({ points, velocities }, { restLength, stiffness, mass, damping, dt }) {
  const forces = loopForces(points, restLength, stiffness)
  if (!Array.isArray(velocities) || velocities.length !== points.length) {
    throw new RangeError('Every point needs a velocity')
  }
  for (const velocity of velocities) checkPoint(velocity)
  if (![mass, dt].every(v => Number.isFinite(v) && v > 0)) {
    throw new RangeError('Mass and time step must be positive')
  }
  if (!(Number.isFinite(damping) && damping >= 0)) {
    throw new RangeError('Damping must be finite and nonnegative')
  }
  const keep = Math.exp(-damping * dt)
  const next = velocities.map((v, i) => v.map((s, k) => (s + forces[i][k] / mass * dt) * keep))
  return {
    points: points.map((p, i) => p.map((c, k) => c + next[i][k] * dt)),
    velocities: next,
  }
}
