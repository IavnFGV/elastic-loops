import test from 'node:test'
import assert from 'node:assert/strict'
import { stepLoop } from '../src/index.js'

const square = side => [[0, 0], [side, 0], [side, side], [0, side]]
const still = points => ({ points, velocities: points.map(() => [0, 0]) })
const material = { restLength: 40, stiffness: 100, mass: 1, damping: 2, dt: 0.01 }
const run = (state, options, steps) => {
  for (let i = 0; i < steps; i++) state = stepLoop(state, options)
  return state
}
const centre = points => [0, 1].map(k => points.reduce((sum, p) => sum + p[k], 0) / points.length)
const near = (a, b, tolerance) => a.flat().forEach((v, i) =>
  assert.ok(Math.abs(v - b.flat()[i]) <= tolerance, `${v} и ${b.flat()[i]}`))

test('квадрат в исходной длине покоится', () => {
  const rest = still(square(10))
  assert.deepEqual(run(rest, material, 100), rest)
})

test('первый шаг растянутого квадрата сходится с ручным расчётом', () => {
  // ребро 12 при исходных 10: сила 100·2 = 200 на ось; без затухания v = 200·0,01 = 2, сдвиг 0,02
  const { points, velocities } = stepLoop(still(square(12)), { ...material, damping: 0 })
  near(velocities, [[2, 2], [-2, 2], [-2, -2], [2, -2]], 1e-12)
  near(points, [[0.02, 0.02], [11.98, 0.02], [11.98, 11.98], [0.02, 11.98]], 1e-12)
})

test('затухание: за шаг остаётся exp(−damping·dt) скорости', () => {
  const state = { points: square(10), velocities: square(10).map(() => [3, -1]) }
  const { velocities } = stepLoop(state, material)
  near(velocities, square(10).map(() => [3 * Math.exp(-0.02), -Math.exp(-0.02)]), 1e-12)
})

test('центр масс без начальной скорости стоит, 100 шагов конечны', () => {
  const start = still([[0, 0], [17, 2], [14, 15], [-3, 11], [-5, 4]])
  const end = run(start, material, 100)
  assert.ok(end.points.flat().concat(end.velocities.flat()).every(Number.isFinite))
  near(centre(end.points), centre(start.points), 1e-10)
  assert.notDeepEqual(end.points, start.points)
})

test('шаг вдвое мельче на том же времени: ответ сходится, ошибка падает примерно вдвое', () => {
  const at = steps => run(still(square(12)), { ...material, dt: 0.1 / steps }, steps).points[0][0]
  const exact = at(4000)
  const coarse = Math.abs(at(10) - exact)
  const fine = Math.abs(at(20) - exact)
  // квадрат сдвигается к центру меньше чем на 1 мм; расхождение на порядок меньше
  assert.ok(coarse < 0.1, `грубый шаг ошибся на ${coarse}`)
  assert.ok(coarse / fine > 1.7 && coarse / fine < 2.3, `отношение ошибок ${coarse / fine}`)
})

test('входные массивы не меняются, повтор даёт то же самое', () => {
  const start = still(square(12))
  const copy = structuredClone(start)
  const first = stepLoop(start, material)
  assert.deepEqual(start, copy)
  assert.deepEqual(stepLoop(start, material), first)
})

test('непригодные входы дают явную ошибку', () => {
  const start = still(square(12))
  for (const bad of [{ mass: 0 }, { dt: 0 }, { dt: NaN }, { damping: -1 }, { stiffness: 0 }]) {
    assert.throws(() => stepLoop(start, { ...material, ...bad }), RangeError)
  }
  assert.throws(() => stepLoop({ ...start, velocities: [[0, 0]] }, material), RangeError)
  assert.throws(() => stepLoop({ ...start, velocities: start.points.map(() => [0]) }, material), TypeError)
})
