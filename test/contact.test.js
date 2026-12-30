import test from 'node:test'
import assert from 'node:assert/strict'
import { pointGap3D, segmentContact3D } from '../src/index.js'

const peg = { center: [0, 0], radius: 5, bottom: 0, top: 20 }
// Ответ не должен зависеть от того, какой конец отрезка назван первым
const contact = (a, b, tolerance = 0.01) => {
  const result = segmentContact3D(a, b, peg, 1, tolerance)
  assert.equal(segmentContact3D(b, a, peg, 1, tolerance), result, 'после перестановки концов')
  return result
}

test('наклонный в 3D отрезок сквозь столбик, оба конца снаружи', () => {
  const a = [-12, -9, 2]
  const b = [11, 8, 17]
  assert.ok(pointGap3D(a, peg, 1) > 0 && pointGap3D(b, peg, 1) > 0)
  assert.equal(contact(a, b), 'penetration')
})

test('оба конца снаружи и отрезок в стороне', () => {
  assert.equal(contact([-12, 9, 2], [11, 8, 17]), 'clear')
  assert.equal(contact([900, 900, 900], [950, 940, 930]), 'clear')
})

test('касание бока и крышки считается свободным', () => {
  assert.equal(contact([-10, 6, 10], [10, 6, 10]), 'clear')
  assert.equal(contact([-10, 6, 3], [10, 6, 17]), 'clear')
  assert.equal(contact([-10, 0, 21], [10, 0, 21]), 'clear')
})

test('длинная протяжка вплотную по крышке укладывается в бюджет', () => {
  const wide = { ...peg, radius: 60 }
  assert.equal(segmentContact3D([-50, 0, 21], [50, 0, 21], wide, 1, 0.01), 'clear')
})

test('свободный перенос над верхом', () => {
  assert.equal(contact([-10, 0, 22], [10, 0, 22]), 'clear')
  assert.equal(contact([-10, -3, 21.5], [10, 4, 25]), 'clear')
})

test('прокол у кромки виден, а проход мимо неё свободен', () => {
  // прямые x + z = 26 и x + z = 27 идут в 0,71 и 1,41 от кромки
  assert.equal(contact([3, 0, 23], [7, 0, 19]), 'penetration')
  assert.equal(contact([3, 0, 24], [8, 0, 19]), 'clear')
})

test('отрезок нулевой длины снаружи, на поверхности и внутри', () => {
  assert.equal(contact([8, 0, 10], [8, 0, 10]), 'clear')
  assert.equal(contact([6, 0, 10], [6, 0, 10]), 'clear')
  assert.equal(contact([1, 0, 10], [1, 0, 10]), 'penetration')
})

test('проникновение у одного конца обнаруживается', () => {
  assert.equal(contact([30, 0, 10], [5.9, 0, 10]), 'penetration')
})

test('глубина больше допуска обнаруживается, меньше допуска проходит', () => {
  const at = depth => contact([-10, 6 - depth, 10], [13, 6 - depth, 10], 0.01)
  assert.equal(at(0.5), 'penetration')
  assert.equal(at(0.011), 'penetration')
  assert.equal(at(0.009), 'clear')
})

test('узкое место на очень длинном отрезке находится', () => {
  assert.equal(contact([-7000, 5.9, 10], [13000, 5.9, 10]), 'penetration')
})

test('зазор ровно на границе допуска не доказать: uncertain', () => {
  // весь отрезок на глубине ровно 0,5: нарушения нет, но нижняя граница всегда ниже
  assert.equal(pointGap3D([5.5, 0, 10], peg, 1), -0.5)
  assert.equal(contact([5.5, 0, 2], [5.5, 0, 18], 0.5), 'uncertain')
})

test('долгое касание с очень малым допуском исчерпывает бюджет', () => {
  assert.equal(contact([6, 0, 2], [6, 0, 18], 1e-7), 'uncertain')
  assert.equal(contact([6, 0, 10], [6, 0, 10.001], 1e-7), 'clear')
})

test('непригодные входы дают явную ошибку', () => {
  const a = [8, 0, 1]
  for (const tolerance of [0, -1, NaN, Infinity, '0.1', undefined]) {
    assert.throws(() => segmentContact3D(a, a, peg, 1, tolerance), RangeError)
  }
  for (const bad of [[1, 2], [1, NaN, 3], [1, 2, '3'], null]) {
    assert.throws(() => segmentContact3D(bad, a, peg, 1, 0.1), TypeError)
    assert.throws(() => segmentContact3D(a, bad, peg, 1, 0.1), TypeError)
  }
  assert.throws(() => segmentContact3D(a, a, { ...peg, center: null }, 1, 0.1), TypeError)
  assert.throws(() => segmentContact3D(a, a, { ...peg, top: 0 }, 1, 0.1), RangeError)
  assert.throws(() => segmentContact3D(a, a, peg, -1, 0.1), RangeError)
})

test('сверка с плотным перебором: нет ложных clear и penetration', () => {
  // Линейный конгруэнтный генератор: отрезки при каждом запуске одни и те же
  let seed = 1
  const random = (from, to) => {
    seed = (seed * 48271) % 2147483647
    return from + (to - from) * seed / 2147483647
  }
  const anywhere = () => [random(-12, 12), random(-12, 12), random(-6, 26)]
  const steps = 20000
  const tolerance = 0.01
  const seen = { clear: 0, penetration: 0, uncertain: 0 }
  for (let n = 0; n < 200; n++) {
    let a = anywhere()
    let b = anywhere()
    // половина отрезков проходит рядом с касанием бока или крышки
    if (n % 4 === 1) {
      const y = 6 + random(-0.03, 0.03)
      a = [random(-12, -1), y, random(1, 19)]
      b = [random(1, 12), y, random(1, 19)]
    } else if (n % 4 === 3) {
      const z = 21 + random(-0.03, 0.03)
      a = [random(-12, -1), random(-4, 4), z]
      b = [random(1, 12), random(-4, 4), z]
    }
    let lowest = Infinity
    for (let i = 0; i <= steps; i++) {
      const point = a.map((v, k) => v + (b[k] - v) * i / steps)
      lowest = Math.min(lowest, pointGap3D(point, peg, 1))
    }
    // между соседними пробами зазор может быть ниже не более чем на это
    const slack = Math.hypot(...a.map((v, k) => b[k] - v)) / steps / 2
    const result = contact(a, b, tolerance)
    seen[result]++
    const note = `отрезок ${n}: ${result}, минимум ${lowest}`
    // не доказать только то, что лежит почти ровно на границе допуска
    if (result === 'uncertain') assert.ok(Math.abs(lowest + tolerance) < 0.001, note)
    if (result === 'clear') assert.ok(lowest >= -tolerance, note)
    if (result === 'penetration') assert.ok(lowest - slack < -tolerance, note)
  }
  assert.ok(seen.clear >= 40 && seen.penetration >= 40, JSON.stringify(seen))
})
