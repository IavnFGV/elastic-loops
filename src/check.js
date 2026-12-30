export function checkPoint(point, size = 2) {
  if (!Array.isArray(point) || point.length !== size
      || !point.every(Number.isFinite)) {
    throw new TypeError(`Expected ${size} finite coordinates`)
  }
}

export function checkRadii(...radii) {
  if (!radii.every(r => Number.isFinite(r) && r >= 0)) {
    throw new RangeError('Radii must be finite and nonnegative')
  }
}
