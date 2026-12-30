import test from 'node:test'
import assert from 'node:assert/strict'
import { sideGap } from '../src/index.js'

// Отрезки лежат в горизонтальном срезе, а в плане идут по диагонали (наклон 3:4)
const peg = { center: [-3, 4], radius: 9 }
const bandRadius = 1
const far = [[-2, -14], [14, -2]]
const touching = [[-5, -10], [11, 2]]
const hit = [[-8, -6], [8, 6]]

const gap = ([a, b]) => sideGap(a, b, peg, bandRadius)
const reversed = ([a, b]) => [b, a]
const firstBad = frames => frames.findIndex(frame => gap(frame) < 0)

test('протяжка находит первый кадр, где середина задевает столбик, и глубину', () => {
  const path = [far, touching, hit, far]
  assert.ok(gap(path[0]) > 0 && gap(path.at(-1)) > 0)
  for (const end of hit) assert.ok(gap([end, end]) > 0)

  for (const frames of [path, path.map(reversed)]) {
    const bad = firstBad(frames)
    assert.equal(bad, 2)
    // до оси |4·4 − 3·(−3)| / 5 = 5, зазор 5 − (9 + 1) = −5
    assert.equal(gap(frames[bad]), -5)
  }
})

test('путь, который только касается поверхности, проходит', () => {
  const path = [far, touching, far]
  for (const frames of [path, path.map(reversed)]) {
    assert.deepEqual(frames.map(gap), [5, 0, 5])
    assert.equal(firstBad(frames), -1)
  }
})
