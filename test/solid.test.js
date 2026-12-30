import test from 'node:test'
import assert from 'node:assert/strict'
import { pointGap3D, sideGap } from '../src/index.js'

const peg = { center: [2, 1], radius: 5, bottom: 0, top: 20 }
const gap = (x, y, z, bandRadius = 1) => pointGap3D([x, y, z], peg, bandRadius)

test('сбоку считается расстояние до боковой поверхности', () => {
  // до оси 3-4-5 и 6-8-10
  assert.equal(gap(8, 9, 10), 4)
  assert.equal(gap(-4, -7, 10), 4)
})

test('на оси ближайшей оказывается боковая поверхность или торец', () => {
  assert.equal(gap(2, 1, 10), -6)
  assert.equal(gap(2, 1, 2), -3)
})

test('под основанием и над крышкой считается расстояние до торца', () => {
  for (const x of [2, 4, 7]) {
    assert.equal(gap(x, 1, -3), 2)
    assert.equal(gap(x, 1, 24), 3)
  }
})

test('внутри у боковой поверхности знак отрицательный', () => {
  assert.equal(gap(6, 1, 10), -2)
})

test('внутри у торца знак отрицательный', () => {
  assert.equal(gap(2, 1, 19), -2)
  assert.equal(gap(2, 1, 1), -2)
})

test('снаружи у кромки расстояние берётся по диагонали', () => {
  // 3 по радиусу и 4 по высоте
  assert.equal(gap(10, 1, 24), 4)
  assert.equal(gap(10, 1, -4), 4)
  // 4 по радиусу и 3 по высоте, в плане тоже по диагонали
  assert.equal(pointGap3D([5.4, 8.2, 23], { ...peg, center: [0, 1] }, 1), 4)
})

test('касание даёт ноль: бок, торцы и кромка', () => {
  assert.equal(gap(8, 1, 10), 0)
  assert.equal(gap(2, 1, 21), 0)
  assert.equal(gap(2, 1, -1), 0)
  assert.equal(gap(10, 1, 24, 5), 0)
  assert.equal(gap(7, 1, 20, 0), 0)
})

test('вдали от торцов снаружи совпадает с sideGap вырожденного отрезка', () => {
  for (const point of [[8, 9], [7, 1], [2, -11], [14, 6]]) {
    assert.equal(gap(...point, 10), sideGap(point, point, peg, 1))
  }
})

test('непригодные точка, столбик и радиусы дают явную ошибку', () => {
  for (const point of [[1, 2], [1, 2, 3, 4], [1, NaN, 3], [1, 2, '3'], null]) {
    assert.throws(() => pointGap3D(point, peg, 1), TypeError)
  }
  for (const bad of [{ center: [1] }, { radius: '5' }, { bottom: undefined }, { top: Infinity }]) {
    assert.throws(() => pointGap3D([0, 0, 0], { ...peg, ...bad }, 1), TypeError)
  }
  assert.throws(() => pointGap3D([0, 0, 0], peg, NaN), TypeError)
  assert.throws(() => pointGap3D([0, 0, 0], peg, -1), RangeError)
  for (const bad of [{ radius: -1 }, { top: 0 }, { top: -1 }]) {
    assert.throws(() => pointGap3D([0, 0, 0], { ...peg, ...bad }, 1), RangeError)
  }
})
