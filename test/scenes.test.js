import test from 'node:test'
import assert from 'node:assert/strict'
import { inspectFrames } from '../src/index.js'
import { abBcFrames, abBcDefectFrames } from '../scenes/ab-bc.js'

const scenes = [abBcFrames, abBcDefectFrames]

test('чистая сцена: ни нарушений, ни сомнений', () => {
  assert.deepEqual(inspectFrames(abBcFrames(), 0.01),
    { first: null, penetrations: [], uncertain: [] })
})

test('испорченная сцена: ровно одно место в промежуточном кадре', () => {
  const hit = { frame: 1, band: 'red', peg: 'A', edge: 5, status: 'penetration' }
  assert.deepEqual(inspectFrames(abBcDefectFrames(), 0.01),
    { first: hit, penetrations: [hit], uncertain: [] })
})

test('последние кадры совпадают: по концу дефект не виден', () => {
  assert.deepEqual(abBcDefectFrames().at(-1), abBcFrames().at(-1))
})

test('резинки на разной высоте и не пересекаются', () => {
  for (const scene of scenes) {
    for (const { bands: [low, high] } of scene()) {
      const top = Math.max(...low.points.map((point) => point[2]))
      const bottom = Math.min(...high.points.map((point) => point[2]))
      assert.ok(bottom - top > low.radius + high.radius)
    }
  }
})

test('нить первой резинки отведена в сторону и вернулась', () => {
  for (const scene of scenes) {
    const [start, pulled, back] = scene().map((frame) => frame.bands[0].points[1])
    assert.ok(start[1] - pulled[1] > 5)
    assert.deepEqual(back, start)
  }
})

test('каждый вызов даёт новые массивы', () => {
  for (const scene of scenes) {
    const first = scene()
    const expected = structuredClone(first)
    for (const { bands, pegs } of first) {
      for (const { points } of bands) {
        for (const point of points) point.fill(0)
        points.length = 0
      }
      for (const peg of pegs) peg.center.fill(99)
      bands.length = pegs.length = 0
    }
    assert.deepEqual(scene(), expected)
  }
})
