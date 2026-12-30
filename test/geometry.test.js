import test from 'node:test'
import assert from 'node:assert/strict'
import { sideGap, loopForces } from '../src/index.js'

const peg = { center: [2, 1], radius: 1 }

test('концы снаружи, середина проходит через ось столбика', () => {
  assert.equal(sideGap([0, 1], [4, 1], peg, 0.25), -1.25)
})

test('толщина резинки отличает касание от зазора и проникновения', () => {
  for (const [y, gap] of [[2.25, 0], [2.5, 0.25], [2, -0.25]]) {
    assert.equal(sideGap([0, y], [4, y], peg, 0.25), gap)
  }
})

test('ближайшая точка ограничена концами отрезка', () => {
  for (const [x, end] of [[4, 5], [5, 4], [4, 4]]) {
    assert.equal(sideGap([x, 1], [end, 1], peg, 0.25), 0.75)
  }
})

test('квадрат с растянутыми сторонами стягивается со всех четырёх сторон', () => {
  const square = [[0, 0], [2, 0], [2, 2], [0, 2]]
  assert.deepEqual(loopForces(square, 4, 3), [[3, 3], [-3, 3], [-3, -3], [3, -3]])
})

test('слабина и совпадающие точки не создают толчка', () => {
  assert.deepEqual(loopForces([[0, 0], [0, 0], [1, 0]], 3, 2), [[0, 0], [0, 0], [0, 0]])
})

test('непригодные данные дают явную ошибку', () => {
  assert.throws(() => sideGap([NaN, 1], [2, 1], peg, 1), TypeError)
  assert.throws(() => sideGap([0, 1], [2, 1], peg, -1), RangeError)
  assert.throws(() => loopForces([[1, 1], [2, 2]], 2, 1), RangeError)
  assert.throws(() => loopForces([[1, 1], [2, 2], [3, 3]], 0, 1), RangeError)
})
