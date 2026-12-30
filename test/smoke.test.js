import test from 'node:test'
import assert from 'node:assert/strict'
import { inspectFrames } from '../src/index.js'
import { runFreeLoop, runSmoke, variants } from '../scripts/smoke.js'

const zero = { runs: 20, missed: 0, falseAlarms: 0, uncertain: 0 }

test('20 вариантов сходятся с известными ответами, повтор даёт те же счётчики', () => {
  assert.equal(variants.length, 20)
  const result = runSmoke()
  assert.deepEqual(result, {
    counts: { 'чистая сцена': zero, 'нить в столбике': zero, 'пропал виток': zero },
    mismatches: [],
  })
  assert.deepEqual(runSmoke(), result)
})

test('слепой детектор нити: 20 пропусков, варианты названы', () => {
  const inspect = () => ({ first: null, penetrations: [], uncertain: [] })
  const { counts, mismatches } = runSmoke({ inspect })
  assert.equal(counts['нить в столбике'].missed, 20)
  assert.equal(counts['чистая сцена'].falseAlarms, 0)
  assert.match(mismatches[3], /^вариант 3, нить в столбике: не найдено 1 \/ red-/)
})

test('мнительный детектор: ложные тревоги и сомнения считаются отдельно', () => {
  const inspect = (frames, tolerance) => {
    const report = inspectFrames(frames, tolerance)
    const extra = { frame: 0, band: 'x', peg: 'y', edge: 0 }
    return { ...report, penetrations: [...report.penetrations, extra], uncertain: [extra] }
  }
  const { counts } = runSmoke({ inspect })
  assert.deepEqual(counts['чистая сцена'], { ...zero, falseAlarms: 20, uncertain: 20 })
  assert.deepEqual(counts['нить в столбике'], { ...zero, falseAlarms: 20, uncertain: 20 })
})

test('счёт витков, который всегда видит один оборот, пропускает 20 потерь', () => {
  const { counts } = runSmoke({ turns: () => 1 })
  assert.equal(counts['пропал виток'].missed, 20)
  assert.ok(counts['чистая сцена'].falseAlarms > 0)
})

test('свободное кольцо сходится, сломанный шаг замечен', () => {
  assert.ok(runFreeLoop().ok)
  assert.equal(runFreeLoop(state => state).ok, false)
  assert.equal(runFreeLoop(({ points, velocities }) =>
    ({ points: points.map(() => [NaN, NaN]), velocities })).ok, false)
})
