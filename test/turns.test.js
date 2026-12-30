import test from 'node:test'
import assert from 'node:assert/strict'
import { inspectFrames, turnsAround } from '../src/index.js'
import { abBcFrames } from '../scenes/ab-bc.js'

const square = [[-1, -1], [1, -1], [1, 1], [-1, 1]]
const flat = band => band.points.map(([x, y]) => [x, y])
// На каких столбиках сколько оборотов: { red: [A, B, C], blue: [A, B, C] }
const held = ({ bands, pegs }) => Object.fromEntries(bands.map(band =>
  [band.id, pegs.map(peg => turnsAround(flat(band), peg.center))]))

test('против часовой стрелки плюс, по часовой минус', () => {
  assert.equal(turnsAround(square, [0, 0]), 1)
  assert.equal(turnsAround(square.toReversed(), [0, 0]), -1)
})

test('два оборота и петля восьмёркой', () => {
  const twice = [...square, [-2, -2], [2, -2], [2, 2], [-2, 2]]
  assert.equal(turnsAround(twice, [0, 0]), 2)
  assert.equal(turnsAround(twice.toReversed(), [0, 0]), -2)
  const eight = [[-4, -2], [4, 2], [4, -2], [-4, 2]]
  assert.deepEqual([[-3, 0], [3, 0]].map(c => turnsAround(eight, c)), [1, -1])
})

test('столбик снаружи: витка нет, даже на высоте вершин и рёбер', () => {
  for (const c of [[5, 0], [-5, 0], [0, 5], [-5, 1], [-5, -1], [5, 1]]) {
    assert.equal(turnsAround(square, c), 0)
  }
})

test('вершина точно напротив центра считается один раз', () => {
  const diamond = [[2, 0], [0, 2], [-2, 0], [0, -2]]
  assert.equal(turnsAround(diamond, [0, 0]), 1)
  assert.equal(turnsAround(diamond.toReversed(), [0, 0]), -1)
})

test('смещение и циклическая перестановка точек ответ не меняют', () => {
  for (let k = 0; k < 4; k++) {
    const turned = [...square.slice(k), ...square.slice(0, k)]
    assert.equal(turnsAround(turned, [0.5, 0.5]), 1)
    assert.equal(turnsAround(turned.map(([x, y]) => [x + 700, y - 90]), [700, -90]), 1)
  }
})

test('центр на ребре, в вершине или в пределах margin: ответа нет', () => {
  assert.equal(turnsAround(square, [1, 0]), null)
  assert.equal(turnsAround(square, [-1, -1]), null)
  assert.equal(turnsAround(square, [0.95, 0], 0.1), null)
  assert.equal(turnsAround(square, [0.85, 0], 0.1), 1)
})

test('в сцене красная держит A и B, синяя B и C', () => {
  const frames = abBcFrames()
  for (const frame of [frames[0], frames.at(-1)]) {
    assert.deepEqual(held(frame), { red: [1, 1, 0], blue: [0, 1, 1] })
  }
})

test('пропажа витка в конце видна, хотя зазоры чистые', () => {
  const frames = abBcFrames()
  const red = frames.at(-1).bands[0]
  red.points = red.points.map(([x, y, z]) => [Math.min(x, 10), y, z])
  assert.deepEqual(inspectFrames(frames, 0.01), { first: null, penetrations: [], uncertain: [] })
  assert.deepEqual(held(frames.at(-1)), { red: [1, 0, 0], blue: [0, 1, 1] })
})

test('непригодные входы дают явную ошибку', () => {
  assert.throws(() => turnsAround([[0, 0], [1, 1]], [0, 0]), RangeError)
  assert.throws(() => turnsAround([[0, 0, 1], [1, 1, 1], [2, 0, 1]], [0, 0]), TypeError)
  assert.throws(() => turnsAround(square, [0, NaN]), TypeError)
  for (const margin of [-1, NaN, Infinity]) {
    assert.throws(() => turnsAround(square, [0, 0], margin), RangeError)
  }
})
