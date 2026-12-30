import test from 'node:test'
import assert from 'node:assert/strict'
import { inspectFrames } from '../src/index.js'

const peg = { id: 'левый', center: [0, 0], radius: 5, bottom: 0, top: 20 }
const second = { ...peg, id: 'правый', center: [40, 0] }
const band = (points, id = 'красная') => ({ id, radius: 1, points })
// Квадрат вокруг столбика с центром [x, 0], нигде его не касается
const around = (x = 0) => [[x - 8, -8, 10], [x + 8, -8, 10], [x + 8, 8, 10], [x - 8, 8, 10]]
// Только замыкающее ребро 3 идёт сквозь столбик в [x, 0]
const through = (x = 0) => [[x - 10, 0, 10], [x - 10, 20, 10], [x + 10, 20, 10], [x + 10, 0, 10]]
// Ребро 0 лежит вдоль бока левого столбика: при допуске 1e-7 это не доказать
const grazing = [[6, 0, 2], [6, 0, 18], [20, 0, 10]]
const frame = (bands, pegs = [peg]) => ({ bands, pegs })
const clean = () => frame([band(around())])
const bad = () => frame([band(through())])
const hit = (frameIndex, bandId = 'красная', pegId = 'левый', edge = 3, status = 'penetration') =>
  ({ frame: frameIndex, band: bandId, peg: pegId, edge, status })
const only = (frames, ...expected) => assert.deepEqual(inspectFrames(frames, 0.01),
  { first: expected[0] ?? null, penetrations: expected, uncertain: [] })

test('чистая последовательность и пустые списки', () => {
  only([clean(), clean(), clean()])
  only([])
  only([frame([]), frame([band(through())], [])])
})

test('дефект в первом и в последнем кадре', () => {
  only([bad(), clean(), clean()], hit(0))
  only([clean(), clean(), bad()], hit(2))
})

test('замыкающее ребро от последней точки к первой проверяется', () => {
  only([bad()], hit(0))
  // та же петля с другой начальной точки: то же ребро получает номер 0
  const [a, b, c, d] = through()
  only([frame([band([d, a, b, c])])], hit(0, 'красная', 'левый', 0))
})

test('дефект у второй резинки', () => {
  only([frame([band(around()), band(through(), 'синяя')])], hit(0, 'синяя'))
})

test('дефект у второго столбика', () => {
  only([frame([band(through(40))], [peg, second])], hit(0, 'красная', 'правый'))
})

test('несколько нарушений идут в порядке кадр, резинка, ребро, столбик', () => {
  // ребро 0 идёт сквозь правый столбик, а более позднее ребро 2 — сквозь левый
  const zigzag = [[50, 0, 10], [30, 0, 10], [10, 0, 10], [-10, 0, 10], [-10, 20, 10], [50, 20, 10]]
  // ребро 0 идёт сквозь оба столбика
  const both = [[-10, 0, 10], [50, 0, 10], [50, 20, 10], [-10, 20, 10]]
  only(
    [frame([band(zigzag), band(both, 'синяя')], [peg, second]), bad()],
    hit(0, 'красная', 'правый', 0),
    hit(0, 'красная', 'левый', 2),
    hit(0, 'синяя', 'левый', 0),
    hit(0, 'синяя', 'правый', 0),
    hit(1),
  )
})

test('сомнение раньше нарушения: видны оба, first указывает на нарушение', () => {
  const result = inspectFrames([frame([band(grazing)]), bad()], 1e-7)
  assert.deepEqual(result, {
    first: hit(1),
    penetrations: [hit(1)],
    uncertain: [hit(0, 'красная', 'левый', 0, 'uncertain')],
  })
})

test('только сомнение: first равен null, uncertain не пуст', () => {
  assert.deepEqual(inspectFrames([clean(), frame([band(grazing)])], 1e-7), {
    first: null,
    penetrations: [],
    uncertain: [hit(1, 'красная', 'левый', 0, 'uncertain')],
  })
})

test('входы не меняются', () => {
  const frames = [frame([band(grazing), band(through(), 'синяя')], [peg, second])]
  const copy = structuredClone(frames)
  inspectFrames(frames, 1e-7)
  assert.deepEqual(frames, copy)
})

test('непригодные входы дают явную ошибку', () => {
  const fails = (frames, error, tolerance = 0.01) =>
    assert.throws(() => inspectFrames(frames, tolerance), error)
  for (const frames of [undefined, null, {}, 'кадры']) fails(frames, TypeError)
  for (const tolerance of [0, -1, NaN, Infinity, '0.1', null]) {
    fails([], RangeError, tolerance)
  }
  for (const item of [null, {}, { bands: [] }, { pegs: [] }]) fails([item], TypeError)
  for (const points of [undefined, [], [[0, 0, 0], [1, 1, 1]]]) {
    fails([frame([band(points)])], RangeError)
  }
  // точки, радиусы и столбики проверяются, даже когда сравнивать не с чем
  fails([frame([band([[0, 0, 0], [1, 1], [2, 2, 2]])], [])], TypeError)
  fails([frame([band(new Array(3))], [])], TypeError)
  fails([frame([{ ...band(around()), radius: -1 }], [])], RangeError)
  fails([frame([], [{ ...peg, top: 0 }])], RangeError)
  fails([frame([], [{ ...peg, center: null }])], TypeError)
  for (const id of [undefined, '', NaN, {}]) {
    fails([frame([{ ...band(around()), id }])], TypeError)
    fails([frame([], [{ ...peg, id }])], TypeError)
  }
  // ошибка в позднем кадре не теряется из-за нарушения в раннем
  fails([bad(), null], TypeError)
})

test('повтор id внутри кадра — ошибка, между кадрами и видами — нет', () => {
  const twice = [band(around()), band(around())]
  assert.throws(() => inspectFrames([frame(twice)], 0.01), RangeError)
  assert.throws(() => inspectFrames([frame([], [peg, peg])], 0.01), RangeError)
  only([clean(), clean(), frame([band(around(), 'левый')])])
})
